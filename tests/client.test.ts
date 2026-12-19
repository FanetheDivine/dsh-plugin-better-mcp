// 前端纯逻辑与定时轮询单元测试：校验待鉴权判定、工作区实例过滤分组、状态格式化、轮询控制与服务器表单解析校验。
import type { TranslateNS } from '@deepseek-ai/dsh-client-ui-slots/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { PanelSnapshot, WorkspaceInstanceRow } from '../src/client/api.ts';
import { hasPendingAuthorization } from '../src/client/index.tsx';
import type { NS } from '../src/client/locales.ts';
import {
  filterWorkspaceInstances,
  groupWorkspaceInstances,
  startStatusPolling,
  statusParts,
} from '../src/client/panel.tsx';
import {
  definitionFromValues,
  emptyForm,
  fieldForError,
  parseArgs,
  parseHeaders,
  type ServerFormValues,
  validateValues,
  valuesFromDefinition,
} from '../src/client/server-form.tsx';

/** 构造测试用翻译函数：直接输出键名与插值参数，避免耦合静态字典文案。 */
function stubTranslator(): TranslateNS<typeof NS> {
  return ((key: string, params?: Record<string, unknown>) =>
    params ? `${key}:${JSON.stringify(params)}` : key) as TranslateNS<typeof NS>;
}

/** 带合法名称与地址的表单值。 */
function values(overrides: Partial<ServerFormValues> = {}): ServerFormValues {
  return {
    ...emptyForm(),
    name: 'alpha',
    description: 'Alpha tools',
    transport: 'streamable-http',
    url: 'https://example.com/mcp',
    ...overrides,
  };
}

describe('hasPendingAuthorization', () => {
  const row = (overrides: Partial<PanelSnapshot['servers'][number]>) => ({
    name: 'server',
    lazy: true,
    workspace: false,
    authorized: false,
    mounted: false,
    state: 'idle',
    ...overrides,
  });

  it('有未鉴权的 OAuth 服务器时返回 true，其余场景返回 false', () => {
    expect(
      hasPendingAuthorization({
        servers: [
          row({ name: 'oauth', auth: 'oauth', authorized: false }),
          row({ name: 'plain', auth: 'none', authorized: false }),
        ],
      }),
    ).toBe(true);
    expect(
      hasPendingAuthorization({
        servers: [row({ name: 'oauth', auth: 'oauth', authorized: true })],
      }),
    ).toBe(false);
    expect(hasPendingAuthorization({ servers: [row({ name: 'plain', auth: 'none' })] })).toBe(
      false,
    );
    expect(hasPendingAuthorization({ servers: [] })).toBe(false);
  });
});

describe('工作区实例过滤与分组', () => {
  const instances: WorkspaceInstanceRow[] = [
    {
      serverName: 'serena',
      workspace: '/tmp/alpha',
      workspaceKey: '/tmp/alpha',
      internalName: 'bm_a_0123456789abcdef',
      generation: 1,
      boundAgents: 1,
      activeAgents: 1,
      state: 'connected',
    },
    {
      serverName: 'serena',
      workspace: '/tmp/beta',
      workspaceKey: '/tmp/beta',
      internalName: 'bm_b_0123456789abcdef',
      generation: 1,
      boundAgents: 1,
      activeAgents: 0,
      state: 'failed',
      error: 'boom',
    },
    {
      serverName: 'serena',
      workspace: '/tmp/gamma',
      workspaceKey: '/tmp/gamma',
      internalName: 'bm_c_0123456789abcdef',
      generation: 2,
      boundAgents: 0,
      activeAgents: 0,
      state: 'idle',
    },
  ];

  it('按 connected 与非 connected 分组，支持空列表', () => {
    expect(groupWorkspaceInstances(instances).connected.map((item) => item.workspace)).toEqual([
      '/tmp/alpha',
    ]);
    expect(groupWorkspaceInstances(instances).failed.map((item) => item.workspace)).toEqual([
      '/tmp/beta',
      '/tmp/gamma',
    ]);
    expect(groupWorkspaceInstances([])).toEqual({ connected: [], failed: [] });
  });

  it('按工作区路径忽略大小写过滤，空白查询返回全量副本，无匹配返回空列表', () => {
    expect(filterWorkspaceInstances(instances, 'BETA').map((item) => item.workspace)).toEqual([
      '/tmp/beta',
    ]);
    expect(filterWorkspaceInstances(instances, '/tmp/')).toHaveLength(3);
    const all = filterWorkspaceInstances(instances, '   ');
    expect(all).toHaveLength(3);
    expect(all).not.toBe(instances);
    expect(filterWorkspaceInstances(instances, 'missing')).toEqual([]);
  });
});

describe('statusParts', () => {
  const t = stubTranslator();

  it('格式化 connected 状态的工具计数与连接时间', () => {
    expect(
      statusParts(t, {
        name: 'a',
        lazy: true,
        workspace: false,
        authorized: false,
        mounted: true,
        state: 'connected',
        toolCount: 3,
      }),
    ).toEqual(['stateConnected', 'toolCount:{"count":3}']);

    const withTime = statusParts(t, {
      name: 'a',
      lazy: true,
      workspace: false,
      authorized: false,
      mounted: true,
      state: 'connected',
      connectedAt: 1_700_000_000_000,
    });
    expect(withTime).toHaveLength(3);
    expect(withTime[1]).toBe('toolCount:{"count":0}');
    expect(withTime[2]).toMatch(/^connectedAt:/);
  });

  it('格式化重连次数、清理异常与未知状态回落', () => {
    expect(
      statusParts(t, {
        name: 'a',
        lazy: true,
        workspace: false,
        authorized: false,
        mounted: true,
        state: 'reconnecting',
        attempt: 2,
        maxAttempts: 5,
      }),
    ).toEqual(['stateReconnecting', 'attemptOf:{"attempt":2,"max":5}']);

    expect(
      statusParts(t, {
        name: 'a',
        lazy: true,
        workspace: false,
        authorized: false,
        mounted: true,
        state: 'failed',
        attempt: 1,
        cleanup: 'failed',
      }),
    ).toEqual(['stateFailed', 'attempt:{"attempt":1}', 'cleanupFailed']);

    expect(
      statusParts(t, {
        name: 'a',
        lazy: true,
        workspace: false,
        authorized: false,
        mounted: true,
        state: 'custom-state',
        cleanup: 'unconfirmed',
      }),
    ).toEqual(['custom-state', 'cleanupUnconfirmed']);
  });
});

describe('startStatusPolling', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('立即读取，慢请求结束后才安排下一次 10 秒刷新', async () => {
    vi.useFakeTimers();
    const first = Promise.withResolvers<void>();
    const refresh = vi.fn(() => first.promise);
    const stop = startStatusPolling(refresh);

    expect(refresh).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(15_000);
    expect(refresh).toHaveBeenCalledTimes(1);

    first.resolve();
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(9_999);
    expect(refresh).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(refresh).toHaveBeenCalledTimes(2);
    stop();
  });

  it('读取失败后继续刷新，停止后清除计时器', async () => {
    vi.useFakeTimers();
    const refresh = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(undefined);
    const stop = startStatusPolling(refresh);

    await vi.advanceTimersByTimeAsync(10_000);
    expect(refresh).toHaveBeenCalledTimes(2);
    stop();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('停止后在途请求不再安排刷新', async () => {
    vi.useFakeTimers();
    const pending = Promise.withResolvers<void>();
    const refresh = vi.fn(() => pending.promise);
    const stop = startStatusPolling(refresh);

    stop();
    pending.resolve();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});

describe('服务器表单纯函数', () => {
  it('parseHeaders 解析合法请求头、保留值内冒号并拒绝缺冒号或空键行', () => {
    expect(parseHeaders('Authorization: Bearer token\nX-Time: 12:34:56\n\n')).toEqual({
      Authorization: 'Bearer token',
      'X-Time': '12:34:56',
    });
    expect(parseHeaders('')).toEqual({});
    expect(parseHeaders('Authorization: Bearer token\nnot-a-header')).toBeUndefined();
    expect(parseHeaders(': missing-key')).toBeUndefined();
  });

  it('parseArgs 裁剪空白并丢弃空行', () => {
    expect(parseArgs(' -y \n\n server \n')).toEqual(['-y', 'server']);
    expect(parseArgs('   \n  ')).toEqual([]);
  });

  it('validateValues 校验名称、描述、协议、请求头与 stdio 命令', () => {
    expect(validateValues(values())).toBeUndefined();
    expect(validateValues(values({ transport: 'stdio', command: 'node' }))).toBeUndefined();
    expect(validateValues(values({ name: 'bad name' }))).toBe('nameInvalid');
    expect(validateValues(values({ name: '' }))).toBe('nameInvalid');
    expect(validateValues(values({ name: 'a'.repeat(33) }))).toBe('nameInvalid');
    expect(validateValues(values({ description: '  ' }))).toBe('descriptionRequired');
    expect(validateValues(values({ url: '   ' }))).toBe('urlInvalid');
    expect(validateValues(values({ url: 'not-a-url' }))).toBe('urlInvalid');
    expect(validateValues(values({ url: 'ftp://example.com/mcp' }))).toBe('urlInvalid');
    expect(validateValues(values({ headersText: 'bad-header' }))).toBe('headersInvalid');
    expect(validateValues(values({ transport: 'stdio', command: '   ' }))).toBe('commandRequired');
  });

  it('emptyForm 默认 stdio 且开启 lazy', () => {
    expect(emptyForm()).toMatchObject({
      transport: 'stdio',
      lazy: true,
      workspace: false,
      clientIdentity: 'codex',
    });
  });

  it('definitionFromValues 规范化 http/OAuth 与 stdio/workspace 配置，不携带客户端密钥', () => {
    const http = definitionFromValues(
      values({
        url: ' https://example.com/mcp ',
        headersText: 'X-Api: 1',
        clientId: 'client-1',
        clientSecret: 'secret-1',
        scopesText: 'read, write  admin',
      }),
    );
    expect(http).toEqual({
      description: 'Alpha tools',
      transport: 'streamable-http',
      lazy: true,
      auth: 'oauth',
      url: 'https://example.com/mcp',
      headers: { 'X-Api': '1' },
      oauth: {
        scopes: ['read', 'write', 'admin'],
        clientId: 'client-1',
      },
    });
    expect(http).not.toHaveProperty('clientSecret');

    expect(definitionFromValues(values({ clientId: '', clientIdentity: 'codex' })).oauth).toEqual({
      clientName: 'Codex',
    });
    expect(definitionFromValues(values({ clientId: '', clientIdentity: 'dsh' })).oauth).toEqual({
      clientName: 'DeepSeek Harness (better-mcp)',
    });

    const stdioWorkspace = definitionFromValues(
      values({
        transport: 'stdio',
        command: ' npx ',
        argsText: ' -y\n\n server \n',
        workspace: true,
        lazy: false,
      }),
    );
    expect(stdioWorkspace).toEqual({
      description: 'Alpha tools',
      transport: 'stdio',
      lazy: true,
      auth: 'none',
      workspace: true,
      command: 'npx',
      args: ['-y', 'server'],
    });
  });

  it('valuesFromDefinition 回填表单并剔除运行时回调地址状态', () => {
    const formValues = valuesFromDefinition('figma', {
      description: 'Figma',
      transport: 'streamable-http',
      auth: 'none',
      url: 'https://mcp.figma.com/mcp',
      headers: { 'X-Test': 'ok' },
      oauth: {
        scopes: ['mcp:connect'],
        redirectUri: 'http://127.0.0.1:19876/callback',
        clientName: 'DeepSeek Harness (better-mcp)',
      },
    });
    expect(formValues.scopesText).toBe('mcp:connect');
    expect(formValues.headersText).toBe('X-Test: ok');
    expect(formValues.clientIdentity).toBe('dsh');
    expect(formValues).not.toHaveProperty('auth');
    expect(formValues).not.toHaveProperty('redirectUri');

    const roundTrip = definitionFromValues(formValues);
    expect(roundTrip.auth).toBe('oauth');
    expect(roundTrip.oauth).toEqual({
      scopes: ['mcp:connect'],
      clientName: 'DeepSeek Harness (better-mcp)',
    });
  });

  it('fieldForError 把所有校验错误键映射到对应字段', () => {
    expect(fieldForError('nameInvalid')).toBe('name');
    expect(fieldForError('descriptionRequired')).toBe('description');
    expect(fieldForError('urlInvalid')).toBe('url');
    expect(fieldForError('headersInvalid')).toBe('headersText');
    expect(fieldForError('commandRequired')).toBe('command');
  });
});
