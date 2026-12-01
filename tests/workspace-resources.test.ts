// 工作区 MCP 上下文：instructions/resource 提示隔离与内部名调用守卫；不依赖宿主资源服务。
import type {
  AssembleContext,
  AssembledSection,
  PromptPresentation,
} from '@deepseek-ai/dsh-system-prompt';
import type { PreToolDecision, ToolExecution } from '@deepseek-ai/dsh-tools';
import { describe, expect, it, vi } from 'vitest';

import type { Agent } from '../src/types.ts';
import { workspaceInternalName } from '../src/workspace-names.ts';
import {
  rewriteWorkspacePresentation,
  WorkspacePresentationRuntime,
} from '../src/workspace-presentation.ts';
import type { WorkspaceProxyRoute } from '../src/workspace-proxy.ts';
import { guardWorkspaceResourceCall, workspaceResourceGuard } from '../src/workspace-resources.ts';
import { makeAgent, makeCtx } from './helpers.ts';

const WORKSPACE_A = '/tmp/project-a';
const WORKSPACE_B = '/tmp/project-b';
const INTERNAL_A = workspaceInternalName('serena', WORKSPACE_A);
const INTERNAL_B = workspaceInternalName('serena', WORKSPACE_B);
const SHARED_INTERNAL_LIKE = 'bm_shared_0123456789abcdef';
const ROUTE_A: WorkspaceProxyRoute = {
  serverName: 'serena',
  internalName: INTERNAL_A,
  workspaceKey: WORKSPACE_A,
  generation: 1,
};
const ROUTE_B: WorkspaceProxyRoute = {
  serverName: 'serena',
  internalName: INTERNAL_B,
  workspaceKey: WORKSPACE_B,
  generation: 1,
};

/** 构造只含指定 sections 的完整提示展示。 */
function presentation(sections: AssembledSection[]): PromptPresentation {
  return { sections, contexts: [], variables: {} };
}

/** 构造宿主 rc.5 的 MCP instructions section。 */
function instructions(internalName: string, text: string): AssembledSection {
  return {
    name: `mcp:${internalName}`,
    text: `### MCP server: ${internalName}\n\n${text}`,
    interpolate: false,
  };
}

/** 构造宿主 rc.5 的 resource servers section。 */
function resourceServers(names: string[]): AssembledSection {
  return {
    name: 'mcp-resource-servers',
    text:
      names.length === 0
        ? ''
        : '## MCP resource servers\n\n' +
          'Use list_mcp_resources, list_mcp_resource_templates, or read_mcp_resource with one of these names ' +
          `as the server argument: ${JSON.stringify([...names].sort())}.`,
    interpolate: false,
  };
}

/** 构造 pre-execute 调用视图。 */
function resourceExecution(name: string, server: unknown): ToolExecution {
  return { name, arguments: { server } } as unknown as ToolExecution;
}

describe('工作区 system prompt 展示', () => {
  it('在 await next 后仅保留当前工作区 active instructions，并还原公开标题', async () => {
    const agent = makeAgent('agent-a', WORKSPACE_A);
    const shared: AssembledSection = {
      name: 'mcp:shared',
      text: '### MCP server: shared\n\nshared instructions',
      interpolate: false,
    };
    const runtime = new WorkspacePresentationRuntime({
      currentWorkspaceKey: (current) =>
        current === (agent as unknown as Agent) ? WORKSPACE_A : undefined,
      activeRoutes: (current) => (current === (agent as unknown as Agent) ? [ROUTE_A] : []),
    });
    const next = vi.fn(async () =>
      presentation([
        shared,
        instructions(INTERNAL_B, 'project B'),
        instructions(INTERNAL_A, 'project A'),
      ]),
    );

    const result = await runtime.assemble(presentation([]), { agent } as AssembleContext, next);

    expect(next).toHaveBeenCalledOnce();
    expect(result.sections.map((section) => section.name)).toEqual([
      'mcp:shared',
      `mcp:${INTERNAL_A}`,
    ]);
    expect(result.sections[0]).toBe(shared);
    expect(result.sections[1]?.text).toBe('### MCP server: serena\n\nproject A');
    expect(result.sections[1]?.text).not.toContain(INTERNAL_A);
  });

  it('pool 内部名集合之外的形似共享名保留 instructions 与资源提示', async () => {
    const agent = makeAgent('agent-a', WORKSPACE_A);
    const shared = instructions(SHARED_INTERNAL_LIKE, 'shared instructions');
    const runtime = new WorkspacePresentationRuntime({
      currentWorkspaceKey: () => WORKSPACE_A,
      activeRoutes: () => [],
      internalNames: () => [INTERNAL_A],
    });
    const next = vi.fn(async () => presentation([shared, resourceServers([SHARED_INTERNAL_LIKE])]));

    const result = await runtime.assemble(presentation([]), { agent } as AssembleContext, next);

    expect(result.sections).toEqual([shared, resourceServers([SHARED_INTERNAL_LIKE])]);
  });

  it('无 Agent 或 inactive 时隐藏工作区 sections，共享 sections 保持原样', () => {
    const shared: AssembledSection = { name: 'mcp:shared', text: 'shared', interpolate: false };
    const input = presentation([
      shared,
      instructions(INTERNAL_A, 'project A'),
      resourceServers(['shared', INTERNAL_A]),
    ]);

    const withoutAgent = rewriteWorkspacePresentation(input, {
      agent: undefined,
      workspaceKey: undefined,
      activeRoutes: [],
    });
    expect(withoutAgent.sections).toEqual([shared, resourceServers(['shared'])]);

    const inactive = rewriteWorkspacePresentation(input, {
      agent: makeAgent() as unknown as Agent,
      workspaceKey: WORKSPACE_A,
      activeRoutes: [],
    });
    expect(inactive.sections).toEqual([shared, resourceServers(['shared'])]);
  });

  it('resource servers prompt 只保留共享服务器，active 工作区不注入公开名', () => {
    const input = presentation([resourceServers(['shared', 'z-shared', INTERNAL_A, INTERNAL_B])]);
    const result = rewriteWorkspacePresentation(input, {
      agent: makeAgent() as unknown as Agent,
      workspaceKey: WORKSPACE_A,
      activeRoutes: [ROUTE_A, ROUTE_B],
    });

    expect(result.sections).toEqual([resourceServers(['shared', 'z-shared'])]);
    expect(result.sections[0]?.text).not.toContain('bm_');
    expect(result.sections[0]?.text).not.toContain('serena');
  });

  it('列表只有工作区内部名时清空资源提示', () => {
    const input = presentation([resourceServers([INTERNAL_A, INTERNAL_B])]);
    const result = rewriteWorkspacePresentation(input, {
      agent: makeAgent() as unknown as Agent,
      workspaceKey: WORKSPACE_A,
      activeRoutes: [ROUTE_A],
    });

    expect(result.sections).toEqual([resourceServers([])]);
  });
});

describe('工作区资源 pre-execute 守卫', () => {
  it.each(['list_mcp_resources', 'list_mcp_resource_templates', 'read_mcp_resource'])(
    '无资源服务的 ctx 上仍拒绝 %s 直接访问本插件内部名，且不调用 next',
    async (name) => {
      const denial = guardWorkspaceResourceCall(resourceExecution(name, INTERNAL_A));
      expect(denial).toEqual({
        kind: 'deny',
        reason: expect.stringMatching(/workspace-internal/i),
      });

      const next = vi.fn(async (): Promise<PreToolDecision> => ({ kind: 'allow' }));
      const ctx = makeCtx({
        statuses: {
          [INTERNAL_A]: { state: 'closed', result: { closeConfirmed: true } },
        },
      });
      expect((ctx as Record<string, unknown>).mcpResources).toBeUndefined();
      await expect(
        workspaceResourceGuard(ctx, resourceExecution(name, INTERNAL_A), next),
      ).resolves.toEqual(denial);
      expect(next).not.toHaveBeenCalled();
    },
  );

  it('共享服务器、其他工具、非字符串 server 与不在管理器内的内部名保持原管线', async () => {
    const ctx = makeCtx();
    for (const exec of [
      resourceExecution('list_mcp_resources', 'shared'),
      resourceExecution('list_mcp_resources', SHARED_INTERNAL_LIKE),
      resourceExecution('read_mcp_resource', undefined),
      resourceExecution('mcp__shared__read', INTERNAL_A),
      resourceExecution('list_mcp_resources', INTERNAL_A),
    ]) {
      const next = vi.fn(async (): Promise<PreToolDecision> => ({ kind: 'allow' }));
      await expect(workspaceResourceGuard(ctx, exec, next)).resolves.toEqual({ kind: 'allow' });
      expect(next).toHaveBeenCalledOnce();
    }
  });
});
