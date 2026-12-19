// 插件入口接线：导出契约、启动挂载、热更新对账、路由、卸载清理。
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import { Config } from '../src/config.ts';
import { apply, inject, name } from '../src/index.ts';
import {
  asNumber,
  asString,
  escapeHtml,
  grantId,
  isLoopbackHttpUrl,
  isPositiveInteger,
  isRecord,
  isValidServerName,
} from '../src/utils.ts';
import { normalizeWorkspaceKey, workspaceInternalName } from '../src/workspace-names.ts';
import { makeAgent, makeCtx, volatile } from './helpers.ts';

/** 等待一轮微任务。 */
async function flush(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

/** 标准配置引用。 */
function refs(servers: Record<string, unknown> = {}) {
  return { servers: volatile(servers) };
}

describe('工具函数边界', () => {
  it('isRecord / asString / asNumber / isPositiveInteger 区分合法值与边界输入', () => {
    expect(isRecord({})).toBe(true);
    expect(isRecord({ a: 1 })).toBe(true);
    expect(isRecord(null)).toBe(false);
    expect(isRecord(undefined)).toBe(false);
    expect(isRecord([])).toBe(false);
    expect(isRecord('text')).toBe(false);

    expect(asString('')).toBe('');
    expect(asString('abc')).toBe('abc');
    expect(asString(123)).toBeUndefined();
    expect(asString(null)).toBeUndefined();

    expect(asNumber(0)).toBe(0);
    expect(asNumber(-3.5)).toBe(-3.5);
    expect(asNumber(Number.NaN)).toBeUndefined();
    expect(asNumber(Number.POSITIVE_INFINITY)).toBeUndefined();
    expect(asNumber('1')).toBeUndefined();

    expect(isPositiveInteger(1)).toBe(true);
    expect(isPositiveInteger(0)).toBe(false);
    expect(isPositiveInteger(-1)).toBe(false);
    expect(isPositiveInteger(1.5)).toBe(false);
    expect(isPositiveInteger(Number.NaN)).toBe(false);
  });

  it('isValidServerName / isLoopbackHttpUrl / grantId / escapeHtml 处理正常与极端输入', () => {
    expect(isValidServerName('alpha_1-beta')).toBe(true);
    expect(isValidServerName('a'.repeat(32))).toBe(true);
    expect(isValidServerName('')).toBe(false);
    expect(isValidServerName('a'.repeat(33))).toBe(false);
    expect(isValidServerName('bad name')).toBe(false);

    expect(isLoopbackHttpUrl('http://127.0.0.1:8080/cb')).toBe(true);
    expect(isLoopbackHttpUrl('http://localhost/cb')).toBe(true);
    expect(isLoopbackHttpUrl('https://127.0.0.1/cb')).toBe(false);
    expect(isLoopbackHttpUrl('http://example.com/cb')).toBe(false);
    expect(isLoopbackHttpUrl('not-a-url')).toBe(false);

    expect(grantId('***')).toMatch(/^server-[0-9a-f]{8}$/);
    expect(grantId('My Server')).toBe(grantId('My Server'));
    expect(escapeHtml(`<a title="x&y">`)).toBe('&lt;a title=&quot;x&amp;y&quot;&gt;');
  });
});

describe('模块契约', () => {
  it('导出 name / inject / apply / Config', () => {
    expect(name).toBe('better-mcp');
    expect(inject).toEqual(['tools', 'mcpManager', 'credentials']);
    expect(typeof apply).toBe('function');
    expect(typeof Config).toBe('function');
  });
});

describe('资源服务缺席', () => {
  it('无 mcpResources 服务时仍注册 mcp_manage、隐藏懒加载工具并写入目录', async () => {
    const config = refs({
      lazy: {
        description: 'Lazy tools',
        transport: 'stdio',
        command: 'node',
        auth: 'none',
        lazy: true,
      },
    });
    const agent = makeAgent('no-resources', process.cwd());
    const ctx = makeCtx({ config });
    expect((ctx as Record<string, unknown>).mcpResources).toBeUndefined();
    ctx._agents.push(agent);
    ctx._registeredTools.push({
      name: 'mcp__lazy__search',
      description: '',
      parameters: {},
      output: { schema: {}, render: () => [] },
      execute: async () => 'ok',
    });
    apply(ctx, config);
    await vi.waitFor(() =>
      expect(ctx._registeredTools.some((tool) => tool.name === 'mcp_manage')).toBe(true),
    );
    expect(agent._deny()).toContain('mcp__lazy__search');

    const pending = agent._claim();
    const decision = (await ctx._waterfall(
      'agent/pre-step',
      { agent, messages: pending },
      { kind: 'enter', messages: pending },
    )) as { messages: Array<{ source: unknown }> };
    expect(
      decision.messages.some(
        (message) => (message.source as { kind?: unknown }).kind === 'better-mcp-catalog',
      ),
    ).toBe(true);
    ctx._dispose();
  });

  it('tools/pre-execute 拒绝内部名直接访问，与资源服务无关', async () => {
    const config = refs();
    const ctx = makeCtx({ config });
    apply(ctx, config);
    await vi.waitFor(() =>
      expect(ctx._registeredTools.some((tool) => tool.name === 'mcp_manage')).toBe(true),
    );
    const internalName = workspaceInternalName('serena', process.cwd());
    ctx.mcpManager.register(internalName, {});
    const decision = await ctx._waterfall(
      'tools/pre-execute',
      { name: 'read_mcp_resource', arguments: { server: internalName } },
      async () => ({ kind: 'allow' }),
    );
    expect(decision).toMatchObject({ kind: 'deny' });
    ctx._dispose();
  });
});

describe('apply 接线', () => {
  it('注册面板路由与 OAuth 回调路由', async () => {
    const config = refs();
    const ctx = makeCtx({ config });
    apply(ctx, config);
    expect(ctx._fetchRoutes.map((route) => route.path).sort()).toEqual([
      '/api/better-mcp/lazy',
      '/api/better-mcp/oauth/client',
      '/api/better-mcp/oauth/signout',
      '/api/better-mcp/oauth/start',
      '/api/better-mcp/restart',
      '/api/better-mcp/servers',
      '/api/better-mcp/servers/remove',
      '/api/better-mcp/status',
    ]);
    expect(ctx._routes.map((route) => route.path)).toEqual([
      '/better-mcp/oauth/start',
      '/better-mcp/oauth/callback',
    ]);
    await flush();
  });

  it('启动时挂载全部服务器', async () => {
    const config = refs({
      resident: {
        description: 'd',
        transport: 'stdio',
        command: 'node',
        auth: 'none',
        lazy: false,
      },
      lazy: { description: 'd', transport: 'stdio', command: 'node', auth: 'none', lazy: true },
    });
    const ctx = makeCtx({ config });
    apply(ctx, config);
    await vi.waitFor(() =>
      expect([...ctx._managerRegistered.keys()].sort()).toEqual(['lazy', 'resident']),
    );
  });

  it('volatile 更新后挂载新增、卸载移除、重建变更', async () => {
    const config = refs({
      removed: { description: 'd', transport: 'stdio', command: 'node', auth: 'none', lazy: false },
      kept: { description: 'd', transport: 'stdio', command: 'node', auth: 'none', lazy: false },
    });
    const ctx = makeCtx({ config });
    apply(ctx, config);
    await vi.waitFor(() => expect(ctx._managerRegistered.has('kept')).toBe(true));
    config.servers.set({
      kept: { description: 'd', transport: 'stdio', command: 'npx', auth: 'none', lazy: false },
      added: { description: 'd', transport: 'stdio', command: 'node', auth: 'none', lazy: false },
    });
    ctx._emit('loader/volatile-update', [['servers']]);
    await vi.waitFor(() => {
      expect(ctx._managerRegistered.has('removed')).toBe(false);
      expect(ctx._managerRegistered.get('kept')?.entry.command).toBe('npx');
      expect(ctx._managerRegistered.has('added')).toBe(true);
    });
  });

  it('既有共享配置无需 workspace 字段并保持 lazy 与全局挂载行为', async () => {
    const config = refs({
      resident: { description: 'd', transport: 'stdio', command: 'node', lazy: false },
      remote: {
        description: 'd',
        transport: 'streamable-http',
        url: 'https://example.com/mcp',
        auth: 'none',
        lazy: true,
      },
    });
    const agent = makeAgent('legacy', process.cwd());
    const ctx = makeCtx({ config });
    ctx._agents.push(agent);
    ctx._registeredTools.push(
      {
        name: 'mcp__resident__run',
        description: '',
        parameters: {},
        output: { schema: {}, render: () => [] },
        execute: async () => 'ok',
      },
      {
        name: 'mcp__remote__ping',
        description: '',
        parameters: {},
        output: { schema: {}, render: () => [] },
        execute: async () => 'ok',
      },
    );
    apply(ctx, config);
    await vi.waitFor(() => expect(ctx._managerRegistered.size).toBe(2));
    expect(ctx._managerRegistered.has('resident')).toBe(true);
    expect(ctx._managerRegistered.has('remote')).toBe(true);
    expect(agent._deny()).toEqual(['mcp__remote__ping']);
    expect(agent._registeredTools).toHaveLength(0);
    ctx._dispose();
  });

  it('工作区服务器 active 时才挂载并接入公开代理与删除提醒', async () => {
    const config = refs({
      serena: {
        description: 'project tools',
        transport: 'stdio',
        command: 'node',
        workspace: true,
        lazy: false,
      },
    });
    const agent = makeAgent('workspace-agent', process.cwd());
    const ctx = makeCtx({ config });
    ctx._agents.push(agent);
    const internalName = workspaceInternalName('serena', process.cwd());
    const internalTool = `mcp__${internalName}__read`;
    ctx._registeredTools.push({
      name: internalTool,
      description: 'read project',
      parameters: {},
      output: { schema: {}, render: () => [] },
      execute: async () => 'ok',
    });
    apply(ctx, config);
    await vi.waitFor(() =>
      expect(ctx._registeredTools.some((tool) => tool.name === 'mcp_manage')).toBe(true),
    );
    expect(ctx._managerRegistered.size).toBe(0);

    const manage = ctx._registeredTools.find((tool) => tool.name === 'mcp_manage');
    const result = await manage?.execute({ server: 'serena', command: 'active' }, {
      agent,
      signal: new AbortController().signal,
    } as never);
    expect(result).toMatchObject({ server: 'serena', active: true, state: 'connected' });
    expect(ctx._managerRegistered.get(internalName)?.entry.cwd).toBe(
      normalizeWorkspaceKey(process.cwd()),
    );
    expect(agent.ctx.tools.get('mcp__serena__read')).toBeDefined();
    expect(agent._deny()).toContain(internalTool);
    expect(JSON.stringify(agent.inbox.nextStep)).toContain('Before deleting the folder');

    await manage?.execute({ server: 'serena', command: 'inactive' }, {
      agent,
      signal: new AbortController().signal,
    } as never);
    expect(agent.ctx.tools.get('mcp__serena__read')).toBeUndefined();
    expect(ctx._managerRegistered.size).toBe(0);
  });

  it('工作区 restart 完成后立即重建公开工具代理', async () => {
    const config = refs({
      serena: {
        description: 'project tools',
        transport: 'stdio',
        command: 'node',
        workspace: true,
      },
    });
    const agent = makeAgent('workspace-agent', process.cwd());
    const ctx = makeCtx({ config });
    ctx._agents.push(agent);
    const internalName = workspaceInternalName('serena', process.cwd());
    ctx._registeredTools.push({
      name: `mcp__${internalName}__read`,
      description: 'read project',
      parameters: {},
      output: { schema: {}, render: () => [] },
      execute: async () => 'ok',
    });
    apply(ctx, config);
    await vi.waitFor(() =>
      expect(ctx._registeredTools.some((tool) => tool.name === 'mcp_manage')).toBe(true),
    );
    const manage = ctx._registeredTools.find((tool) => tool.name === 'mcp_manage');
    await manage?.execute({ server: 'serena', command: 'active' }, {
      agent,
      signal: new AbortController().signal,
    } as never);
    const before = agent._registeredTools.find((tool) => tool.name === 'mcp__serena__read');
    expect(before).toBeDefined();

    const route = ctx._fetchRoutes.find(
      (candidate) => candidate.path === '/api/better-mcp/restart',
    );
    if (route === undefined) throw new Error('restart route missing');
    const response = await (route.fetch as (request: Request) => Promise<Response>)(
      new Request('http://localhost/api/better-mcp/restart', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ server: 'serena', all: true }),
      }),
    );

    expect(response.status).toBe(200);
    const after = agent._registeredTools.find((tool) => tool.name === 'mcp__serena__read');
    expect(after).toBeDefined();
    expect(after).not.toBe(before);
    ctx._dispose();
  });

  it('mcp_manage active 等待 connected，最终失败释放该工作区并恢复 inactive', async () => {
    const config = refs({
      serena: {
        description: 'project tools',
        transport: 'stdio',
        command: 'node',
        workspace: true,
      },
    });
    const workspaceA = normalizeWorkspaceKey(process.cwd());
    const workspaceB = normalizeWorkspaceKey(join(process.cwd(), 'tests'));
    const agentA = makeAgent('wait-a', workspaceA);
    const agentB = makeAgent('wait-b', workspaceB);
    const internalA = workspaceInternalName('serena', workspaceA);
    const internalB = workspaceInternalName('serena', workspaceB);
    const ctx = makeCtx({ config });
    ctx._agents.push(agentA, agentB);
    for (const internalName of [internalA, internalB]) {
      ctx._registeredTools.push({
        name: `mcp__${internalName}__identity`,
        description: 'identity',
        parameters: {},
        output: { schema: {}, render: () => [] },
        execute: async () => internalName,
      });
    }
    const register = ctx.mcpManager.register.bind(ctx.mcpManager);
    vi.spyOn(ctx.mcpManager, 'register').mockImplementation((name, entry) => {
      const dispose = register(name, entry);
      ctx._setStatus(name, { state: 'connecting' });
      return dispose;
    });
    apply(ctx, config);
    await vi.waitFor(() =>
      expect(ctx._registeredTools.some((tool) => tool.name === 'mcp_manage')).toBe(true),
    );
    const manage = ctx._registeredTools.find((tool) => tool.name === 'mcp_manage');

    let settled = false;
    const activeA = manage
      ?.execute({ server: 'serena', command: 'active' }, {
        agent: agentA,
        signal: new AbortController().signal,
      } as never)
      .then((result) => {
        settled = true;
        return result;
      });
    await vi.waitFor(() => expect(ctx._managerWatcherCount()).toBe(1));
    expect(settled).toBe(false);
    expect(agentA.ctx.tools.get('mcp__serena__identity')).toBeUndefined();
    ctx._setStatus(internalA, { state: 'connected', toolCount: 1, connectedAt: Date.now() });
    await expect(activeA).resolves.toMatchObject({ active: true, state: 'connected' });
    expect(agentA.ctx.tools.get('mcp__serena__identity')).toBeDefined();

    const activeB = manage?.execute({ server: 'serena', command: 'active' }, {
      agent: agentB,
      signal: new AbortController().signal,
    } as never);
    await vi.waitFor(() => expect(ctx._managerWatcherCount()).toBe(1));
    ctx._setStatus(internalB, {
      state: 'failed',
      reason: 'gave-up',
      lastError: 'final connection failure',
    });
    await expect(activeB).rejects.toThrow('final connection failure');
    await vi.waitFor(() => expect(ctx._managerRegistered.has(internalB)).toBe(false));
    expect(ctx._managerRegistered.has(internalA)).toBe(true);
    expect(agentB.ctx.tools.get('mcp__serena__identity')).toBeUndefined();
    expect(agentB.inbox.nextStep).toHaveLength(0);
    ctx._dispose();
  });

  it('三个工作区并行调用保持同名代理路由与单实例故障隔离', async () => {
    const config = refs({
      serena: {
        description: 'project tools',
        transport: 'stdio',
        command: 'node',
        workspace: true,
      },
    });
    const workspaces = [
      process.cwd(),
      join(process.cwd(), 'tests'),
      join(process.cwd(), 'docs'),
    ].map(normalizeWorkspaceKey);
    const agents = workspaces.map((workspace, index) => makeAgent(`parallel-${index}`, workspace));
    const ctx = makeCtx({ config });
    ctx._agents.push(...agents);
    const calls = new Map<string, ReturnType<typeof vi.fn>>();
    for (const workspace of workspaces) {
      const internalName = workspaceInternalName('serena', workspace);
      const execute = vi.fn(async () => workspace);
      calls.set(workspace, execute);
      ctx._registeredTools.push({
        name: `mcp__${internalName}__identity`,
        description: 'workspace identity',
        parameters: {},
        output: { schema: {}, render: () => [] },
        execute,
      });
    }
    apply(ctx, config);
    await vi.waitFor(() =>
      expect(ctx._registeredTools.some((tool) => tool.name === 'mcp_manage')).toBe(true),
    );
    const manage = ctx._registeredTools.find((tool) => tool.name === 'mcp_manage');
    for (const agent of agents) {
      await manage?.execute({ server: 'serena', command: 'active' }, {
        agent,
        signal: new AbortController().signal,
      } as never);
    }
    expect(ctx._managerRegistered.size).toBe(3);

    const results = await Promise.all(
      agents.flatMap((agent) =>
        Array.from({ length: 20 }, async () =>
          agent.ctx.tools.get('mcp__serena__identity')?.execute({}, {
            agent,
            signal: new AbortController().signal,
          } as never),
        ),
      ),
    );
    for (const [index, result] of results.entries()) {
      expect(result).toBe(workspaces[Math.floor(index / 20)]);
    }
    expect(calls.get(workspaces[0] ?? '')).toHaveBeenCalledTimes(20);

    calls.get(workspaces[0] ?? '')?.mockRejectedValueOnce(new Error('workspace failed'));
    await expect(
      agents[0]?.ctx.tools.get('mcp__serena__identity')?.execute({}, {
        agent: agents[0],
        signal: new AbortController().signal,
      } as never),
    ).rejects.toThrow('workspace failed');
    await expect(
      agents[1]?.ctx.tools.get('mcp__serena__identity')?.execute({}, {
        agent: agents[1],
        signal: new AbortController().signal,
      } as never),
    ).resolves.toBe(workspaces[1]);
    ctx._dispose();
  });

  it('未知配置键让加载失败', () => {
    const config = { servers: volatile({}), expose: volatile({ enabled: true }) };
    const ctx = makeCtx({ config: config as never });
    expect(() => apply(ctx, config as never)).toThrow('unknown config key "expose"');
  });

  it('缺少 Web 服务时仍挂载服务器', async () => {
    const config = refs({
      one: { description: 'd', transport: 'stdio', command: 'node', auth: 'none', lazy: false },
    });
    const ctx = makeCtx({ config, noConnection: true, noWebServer: true });
    apply(ctx, config);
    expect(ctx._routes).toHaveLength(0);
    await vi.waitFor(() => expect(ctx._managerRegistered.has('one')).toBe(true));
  });

  it('卸载时释放路由与挂载', async () => {
    const config = refs({
      one: { description: 'd', transport: 'stdio', command: 'node', auth: 'none', lazy: false },
    });
    const ctx = makeCtx({ config });
    apply(ctx, config);
    await vi.waitFor(() => expect(ctx._managerRegistered.size).toBe(1));
    ctx._dispose();
    expect(ctx._managerRegistered.size).toBe(0);
    expect(ctx._routes).toHaveLength(0);
    expect(ctx._fetchRoutes).toHaveLength(0);
  });
});
