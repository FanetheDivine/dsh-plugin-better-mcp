// 实机测试 mock provider：无网络，按用户消息中的标记返回脚本化响应。
// 模型：mock-model。
// 标记：
//   MCP_CASE:<server>:<文本>  若 mcp__<server>__ping_mcp 不可见且存在 mcp_manage，则先调用 mcp_manage active；
//                             工具可见时调用 mcp__<server>__ping_mcp；收到工具结果后返回文本。
//   其他消息                  回复「mock：已收到」
// 每次请求都追加到隔离 profile 目录的 requests.jsonl，供事后核对。
import { appendFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** profile 目录。脚本复制到隔离 profile 目录后运行，优先使用 RDT_PROFILE_DIR。 */
export const root = process.env.RDT_PROFILE_DIR ?? dirname(fileURLToPath(import.meta.url));
const dshPkg = process.env.RDT_DSH_PKG;
if (!dshPkg) {
  throw new Error('RDT_DSH_PKG 必填：mock-provider 禁止回退到全局 @deepseek-ai/dsh');
}
const require = createRequire(dshPkg);
const { LlmAdapter } = await import(pathToFileURL(require.resolve('@deepseek-ai/dsh-llm')));

export const name = 'rdt-mock';
export const inject = ['llm'];

/** MCP 控制工具名。 */
export const MANAGE_TOOL = 'mcp_manage';

/** 提取消息中的全部文本，包含工具结果里的文本。 */
function blockTexts(content) {
  return (content ?? []).flatMap((b) =>
    b.type === 'text' ? [b.text ?? ''] : b.type === 'tool-result' ? blockTexts(b.content) : [],
  );
}

/** 把消息列表拼成纯文本。 */
export function plain(messages) {
  return messages
    .filter(Boolean)
    .flatMap((m) => blockTexts(m.content))
    .join('\n');
}

/** 判断最后一条 tool-call 是否为指定的工具名。 */
function lastToolCallName(messages) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const m = messages[i];
    if (m?.role !== 'assistant') continue;
    const call = (m.content ?? []).findLast((b) => b.type === 'tool-call');
    if (call) return call.name;
  }
  return undefined;
}

export function apply(ctx) {
  class Mock extends LlmAdapter {
    calls = [];
    providerInfo(id) {
      return { id, name: 'Real device test mock' };
    }
    async listModels(provider) {
      return [{ provider, id: 'mock-model', name: 'mock-model', inputModalities: ['text'] }];
    }
    async resolveModel(provider, model) {
      return { provider, id: model, name: model, inputModalities: ['text'] };
    }
    async *stream(o) {
      if (o.signal?.aborted) {
        yield {
          type: 'finish',
          reason: { kind: 'aborted', failure: { message: 'aborted', code: 'ABORTED' } },
        };
        return;
      }
      this.calls.push(o);
      try {
        appendFileSync(
          join(root, 'requests.jsonl'),
          `${JSON.stringify(o, (k, v) => (k === 'signal' ? undefined : v))}\n`,
        );
      } catch {
        // 记录失败不影响响应
      }
      const usage = (out) => ({
        type: 'usage',
        usage: { inputTokens: Math.ceil(plain(o.messages).length / 4) + 1, outputTokens: out },
      });

      const last = o.messages.at(-1);
      // 找到本轮包含 MCP_CASE 的最近用户消息。
      let userText = '';
      for (let i = o.messages.length - 1; i >= 0; i -= 1) {
        const m = o.messages[i];
        if (m?.role === 'user') {
          const text = plain([m]);
          if (text.includes('MCP_CASE:')) {
            userText = text;
            break;
          }
        }
      }
      const match = /MCP_CASE:([^:\s]+):(\S+)/.exec(userText);
      const serverName = match?.[1];
      const payloadText = match?.[2];
      const mcpTool = serverName ? `mcp__${serverName}__ping_mcp` : undefined;
      const toolNames = new Set((o.tools ?? []).map((t) => t.name));

      const hasToolResult =
        last?.role === 'tool' || (last?.content ?? []).some((b) => b.type === 'tool-result');

      if (hasToolResult && match && mcpTool) {
        const lastCalled = lastToolCallName(o.messages);
        if (lastCalled === MANAGE_TOOL && toolNames.has(mcpTool)) {
          yield {
            type: 'block-end',
            index: 0,
            block: {
              type: 'tool-call',
              id: `mock-${this.calls.length}`,
              name: mcpTool,
              arguments: JSON.stringify({ text: payloadText }),
            },
          };
          yield usage(20);
          yield { type: 'finish', reason: { kind: 'tool-calls' } };
          return;
        }
        const text = `mock：MCP 返回 ${plain([last])}`;
        yield { type: 'block-end', index: 0, block: { type: 'text', text } };
        yield usage(text.length);
        yield { type: 'finish', reason: { kind: 'stop' } };
        return;
      }

      if (match && mcpTool) {
        if (toolNames.has(mcpTool)) {
          yield {
            type: 'block-end',
            index: 0,
            block: {
              type: 'tool-call',
              id: `mock-${this.calls.length}`,
              name: mcpTool,
              arguments: JSON.stringify({ text: payloadText }),
            },
          };
          yield usage(20);
          yield { type: 'finish', reason: { kind: 'tool-calls' } };
          return;
        }
        if (toolNames.has(MANAGE_TOOL)) {
          yield {
            type: 'block-end',
            index: 0,
            block: {
              type: 'tool-call',
              id: `mock-${this.calls.length}`,
              name: MANAGE_TOOL,
              arguments: JSON.stringify({ command: 'active', server: serverName }),
            },
          };
          yield usage(20);
          yield { type: 'finish', reason: { kind: 'tool-calls' } };
          return;
        }
        const text = 'mock：mcp_manage 不可用';
        yield { type: 'block-end', index: 0, block: { type: 'text', text } };
        yield usage(text.length);
        yield { type: 'finish', reason: { kind: 'stop' } };
        return;
      }

      const text = 'mock：已收到';
      yield { type: 'block-end', index: 0, block: { type: 'text', text } };
      yield usage(text.length);
      yield { type: 'finish', reason: { kind: 'stop' } };
    }
  }
  const adapter = new Mock();
  ctx.llm.registerAdapter(['mock'], adapter);
  ctx.provide('rdtMock', adapter);
}
