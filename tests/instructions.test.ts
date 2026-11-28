// 共享服务器 instructions：装配拦截、active 投递、表层日志去重与压缩补注入。
import type {
  AssembleContext,
  AssembledSection,
  PromptPresentation,
} from '@deepseek-ai/dsh-system-prompt';
import { describe, expect, it } from 'vitest';
import {
  applyInstructionEvent,
  InstructionRuntime,
  instructionHash,
  instructionProjection,
  parseInstructionState,
} from '../src/instructions.ts';
import type { Agent } from '../src/types.ts';
import { makeAgent, makeCtx } from './helpers.ts';

const FIGMA_TEXT = '### MCP server: figma\n\nFigma instructions';
const FIGMA_CHANGED = '### MCP server: figma\n\nChanged instructions';

/** 构造只含指定 sections 的完整提示展示。 */
function presentation(sections: AssembledSection[]): PromptPresentation {
  return { sections, contexts: [], variables: {} };
}

/** 构造宿主 rc.5 的 MCP instructions section。 */
function instructions(name: string, text: string): AssembledSection {
  return {
    name: `mcp:${name}`,
    text,
    interpolate: false,
  };
}

/** 创建可切换 active 状态的 instructions 运行时。 */
function setup(shared: string[] = ['figma'], internal: string[] = []) {
  const ctx = makeCtx();
  const rawAgent = makeAgent('agent-a', '/tmp/project');
  const agent = rawAgent as unknown as Agent;
  const active = new Set<string>(shared);
  const runtime = new InstructionRuntime(ctx, {
    sharedServerNames: () => shared,
    internalNames: () => internal,
    isActive: (_agent, serverName) => active.has(serverName),
  });
  const assemble = (sections: AssembledSection[]) =>
    runtime.assemble(presentation([]), {} as AssembleContext, async () => presentation(sections));
  return { ctx, agent, rawAgent, runtime, active, assemble };
}

/** 读取消息正文。 */
function messageText(message: { content: readonly unknown[] }): string {
  return message.content
    .map((block) => (block as { text?: unknown }).text)
    .filter((text): text is string => typeof text === 'string')
    .join('');
}

describe('InstructionRuntime 装配拦截', () => {
  it('移除共享服务器 section，保留外部与工作区 section', async () => {
    const { runtime, assemble } = setup(['figma'], ['bm_serena_0123456789abcdef']);
    await runtime.start();

    const result = await assemble([
      instructions('figma', FIGMA_TEXT),
      instructions('external', '### MCP server: external\n\nexternal'),
      instructions(
        'bm_serena_0123456789abcdef',
        '### MCP server: bm_serena_0123456789abcdef\n\nserena',
      ),
    ]);

    expect(result.sections.map((section) => section.name)).toEqual([
      'mcp:external',
      'mcp:bm_serena_0123456789abcdef',
    ]);
  });

  it('空 instructions 不捕获也不投递', async () => {
    const { runtime, agent, rawAgent, assemble } = setup();
    await runtime.start();
    await assemble([instructions('figma', '')]);

    expect(runtime.messagesFor(agent)).toEqual([]);
  });
});

describe('InstructionRuntime pre-step 投递', () => {
  it('未激活时不投递，激活后投递一次', async () => {
    const { runtime, agent, rawAgent, active, assemble } = setup();
    await runtime.start();
    await assemble([instructions('figma', FIGMA_TEXT)]);

    active.delete('figma');
    expect(runtime.messagesFor(agent)).toEqual([]);

    active.add('figma');
    const messages = runtime.messagesFor(agent);
    expect(messages).toHaveLength(1);
    expect(messageText(messages[0] as { content: readonly unknown[] })).toContain(FIGMA_TEXT);
    expect(messages[0]?.source).toMatchObject({
      kind: 'better-mcp-instruction',
      form: 'instruction',
      serverName: 'figma',
      hash: instructionHash(FIGMA_TEXT),
    });
  });

  it('表层日志已有相同 instructions 时跳过', async () => {
    const { runtime, agent, rawAgent, assemble } = setup();
    await runtime.start();
    await assemble([instructions('figma', FIGMA_TEXT)]);

    const [message] = runtime.messagesFor(agent);
    expect(message).toBeDefined();
    rawAgent._commit(message as never);

    expect(runtime.messagesFor(agent)).toEqual([]);
  });

  it('压缩移出可见区后补注入', async () => {
    const { runtime, agent, rawAgent, assemble } = setup();
    await runtime.start();
    await assemble([instructions('figma', FIGMA_TEXT)]);

    const [message] = runtime.messagesFor(agent);
    rawAgent._commit(message as never);
    expect(runtime.messagesFor(agent)).toEqual([]);

    rawAgent._compact();
    expect(runtime.messagesFor(agent)).toHaveLength(1);
  });

  it('instructions 文本变化后重新投递', async () => {
    const { runtime, agent, rawAgent, assemble } = setup();
    await runtime.start();
    await assemble([instructions('figma', FIGMA_TEXT)]);

    const [message] = runtime.messagesFor(agent);
    rawAgent._commit(message as never);

    await assemble([instructions('figma', FIGMA_CHANGED)]);
    expect(runtime.messagesFor(agent)).toHaveLength(1);
  });

  it('下一步队列已有同摘要消息时跳过', async () => {
    const { runtime, agent, rawAgent, assemble } = setup();
    await runtime.start();
    await assemble([instructions('figma', FIGMA_TEXT)]);

    agent.inject({
      source: {
        kind: 'better-mcp-instruction',
        form: 'instruction',
        serverName: 'figma',
        hash: instructionHash(FIGMA_TEXT),
      },
      content: [],
    });

    expect(runtime.messagesFor(agent)).toEqual([]);
  });
});

describe('instructionProjection', () => {
  it('折叠并校验 instructions 消息', () => {
    const state = applyInstructionEvent(instructionProjection.init(), {
      seq: 7,
      type: 'user/message',
      data: {
        source: {
          kind: 'better-mcp-instruction',
          form: 'instruction',
          serverName: 'figma',
          hash: 'abc',
        },
      },
    });
    expect(state).toEqual({ messages: { figma: { seq: 7, hash: 'abc' } } });
    expect(parseInstructionState(state)).toEqual(state);
    expect(() => parseInstructionState({ messages: { figma: { seq: -1, hash: 'a' } } })).toThrow();
  });
});
