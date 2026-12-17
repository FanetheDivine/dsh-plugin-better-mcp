// 前端入口接线测试：服务声明、中英字典、槽位注册参数、表单辅助函数与静态渲染。

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type {} from '@deepseek-ai/dsh-client-locale/client';
import type {} from '@deepseek-ai/dsh-client-ui-plugin-manager/client';
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client';
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { PanelSnapshot } from '../src/client/api.ts';
import * as clientEntry from '../src/client/index.tsx';
import {
  apply,
  hasPendingAuthorization,
  openPluginConfig,
  PACKAGE_NAME,
  ROW_ID,
  ROW_KEY,
  SidebarButton,
} from '../src/client/index.tsx';
import { en, NS, zh } from '../src/client/locales.ts';
import {
  filterWorkspaceInstances,
  groupWorkspaceInstances,
  McpPanel,
  ServerItem,
  startStatusPolling,
  statusParts,
} from '../src/client/panel.tsx';
import {
  definitionFromValues,
  emptyForm,
  fieldForError,
  parseArgs,
  parseHeaders,
  ServerForm,
  type ServerFormValues,
  validateValues,
  valuesFromDefinition,
} from '../src/client/server-form.tsx';
import { CLIENT_STYLES } from '../src/client/ui.tsx';
import { type ClientServiceName, makeClientCtx, translate } from './helpers.ts';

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

/** 应用入口后取出配置页注册的组件。 */
function configComponent(): (props: { view: 'summary' | 'page'; t: unknown }) => unknown {
  const ctx = makeClientCtx();
  apply(ctx);
  const registration = ctx._slotRegistrations.find(
    (entry) => entry.options.name === 'plugins.row.config',
  );
  if (registration === undefined) throw new Error('缺少 plugins.row.config 槽位注册');
  return registration.component as (props: { view: 'summary' | 'page'; t: unknown }) => unknown;
}

/** 静态渲染配置页的指定视图。 */
function renderConfigPage(view: 'summary' | 'page', dict: Record<string, string>): string {
  return renderToStaticMarkup(
    createElement(configComponent() as never, { view, t: translate(dict) } as never),
  );
}

const ALL_SERVICES: ClientServiceName[] = ['slots', 'locale', 'pluginNavigation'];

describe('前端入口', () => {
  it('不声明必需服务，按功能分三组等待各自用到的服务', () => {
    expect('inject' in clientEntry).toBe(false);
    const ctx = makeClientCtx();
    apply(ctx);
    expect(ctx._injectGroups).toEqual([
      ['locale'],
      ['slots', 'locale', 'pluginNavigation'],
      ['slots', 'locale'],
    ]);
    expect(PACKAGE_NAME).toBe('dsh-plugin-better-mcp');
    expect(ROW_ID).toBe('better-mcp');
    expect(ROW_KEY).toBe('dsh-plugin-better-mcp#better-mcp');
  });

  it('注册中英字典、侧栏动作与配置页', () => {
    const ctx = makeClientCtx();
    apply(ctx);

    expect(ctx._localeRegistrations).toHaveLength(1);
    const dictionary = ctx._localeRegistrations[0];
    expect(dictionary?.ns).toBe(NS);
    expect(Object.keys(dictionary?.dicts ?? {}).sort()).toEqual(['en', 'zh']);
    expect(dictionary?.dicts.zh).toBe(zh);
    expect(dictionary?.dicts.en).toBe(en);

    expect(ctx._slotInjections).toEqual(['sidebar.footer.action', 'plugins.row.config']);

    expect(ctx._slotRegistrations[0]?.options).toEqual({
      name: 'sidebar.footer.action',
      id: 'better-mcp',
      order: 52,
      locale: NS,
    });
    expect(ctx._slotRegistrations[1]?.options).toEqual({
      name: 'plugins.row.config',
      key: ROW_KEY,
      locale: NS,
    });

    const sidebar = ctx._slotRegistrations[0]?.component;
    const html = renderToStaticMarkup(
      createElement(sidebar as never, { t: translate(zh), wide: true } as never),
    );
    expect(html).toContain('title="MCP 服务器"');
    expect(html).toContain('aria-label="MCP 服务器"');
    expect(html).toContain('viewBox="0 0 16 16"');
    expect(html).toContain('data-dsh-part="entry"');
    expect(html).not.toContain('data-rail="rail"');
    expect(html).not.toContain('<span>MCP 服务器</span>');
    const narrow = renderToStaticMarkup(
      createElement(sidebar as never, { t: translate(zh), wide: false } as never),
    );
    expect(narrow).toContain('data-rail="rail"');
  });

  it('通过宿主导航打开本插件的行配置页', () => {
    const openBundle = vi.fn();
    const setView = vi.fn();
    const ctx = {
      pluginNavigation: { openBundle },
      slots: {
        entries: () => [
          {
            options: { key: 'plugins' },
            store: { create: () => ({ actions: { setView } }) },
          },
        ],
      },
    };
    openPluginConfig(ctx as never);
    expect(openBundle).toHaveBeenCalledWith(PACKAGE_NAME);
    expect(setView).toHaveBeenCalledWith({ kind: 'row', name: PACKAGE_NAME, rowId: ROW_ID });
  });
  it('有待鉴权 OAuth 时侧边栏高亮，全部已鉴权或无 OAuth 时恢复', () => {
    const snapshot = (servers: PanelSnapshot['servers']): PanelSnapshot => ({ servers });
    const row = (overrides: Partial<PanelSnapshot['servers'][number]>) => ({
      name: 'server',
      lazy: true,
      authorized: false,
      mounted: false,
      state: 'idle',
      ...overrides,
    });
    expect(
      hasPendingAuthorization(
        snapshot([
          row({ name: 'oauth', auth: 'oauth', authorized: false }),
          row({ name: 'plain', auth: 'none', authorized: false }),
        ]),
      ),
    ).toBe(true);
    expect(
      hasPendingAuthorization(snapshot([row({ name: 'oauth', auth: 'oauth', authorized: true })])),
    ).toBe(false);
    expect(hasPendingAuthorization(snapshot([row({ name: 'plain', auth: 'none' })]))).toBe(false);

    const render = (needsAuth: boolean) =>
      renderToStaticMarkup(
        createElement(
          SidebarButton as never,
          {
            t: translate(zh),
            wide: true,
            needsAuth,
            onOpen: () => undefined,
          } as never,
        ),
      );
    expect(render(true)).toContain('data-attention="true"');
    expect(render(true)).toContain('title="MCP 服务器：存在待鉴权 MCP"');
    expect(render(true)).toContain('aria-label="MCP 服务器：存在待鉴权 MCP"');
    expect(render(false)).not.toContain('data-attention="true"');
  });
});

/** 某组服务可用时应注册的内容。 */
function expectedRegistrations(services: ClientServiceName[]) {
  const has = (...names: ClientServiceName[]) => names.every((name) => services.includes(name));
  return {
    dictionary: has('locale'),
    sidebar: has('slots', 'locale', 'pluginNavigation'),
    configPage: has('slots', 'locale'),
  };
}

/** 读取当前生效的注册内容。 */
function activeRegistrations(ctx: ReturnType<typeof makeClientCtx>) {
  const slotNames = [...ctx._activeSlots].map((entry) => entry.options.name);
  return {
    dictionary: ctx._activeLocales.size === 1,
    sidebar: slotNames.includes('sidebar.footer.action'),
    configPage: slotNames.includes('plugins.row.config'),
  };
}

/** 三个服务各有或无的全部 8 种组合。 */
const COMBINATIONS: ClientServiceName[][] = Array.from({ length: 8 }, (_, mask) =>
  ALL_SERVICES.filter((_name, index) => (mask >> index) & 1),
);

describe('前端服务可选', () => {
  it.each(COMBINATIONS.map((services) => [services]))(
    '服务 %j 可用时启用成功，注册内容与可用性一一对应',
    (services) => {
      const ctx = makeClientCtx({ services });
      expect(() => apply(ctx)).not.toThrow();
      expect(activeRegistrations(ctx)).toEqual(expectedRegistrations(services));
    },
  );

  it('pluginNavigation 晚就绪后侧栏动作自动注册', () => {
    const ctx = makeClientCtx({ services: ['slots', 'locale'] });
    apply(ctx);
    expect(activeRegistrations(ctx)).toEqual({
      dictionary: true,
      sidebar: false,
      configPage: true,
    });

    ctx._grant('pluginNavigation');
    expect(activeRegistrations(ctx)).toEqual({
      dictionary: true,
      sidebar: true,
      configPage: true,
    });
    expect(ctx._activeSlots.size).toBe(2);
    expect(ctx._activeLocales.size).toBe(1);
  });

  it('服务撤掉后只清理依赖它的功能，重新就绪后重新注册且不重复', () => {
    const ctx = makeClientCtx();
    apply(ctx);
    expect(activeRegistrations(ctx)).toEqual({
      dictionary: true,
      sidebar: true,
      configPage: true,
    });

    ctx._revoke('pluginNavigation');
    expect(activeRegistrations(ctx)).toEqual({
      dictionary: true,
      sidebar: false,
      configPage: true,
    });
    expect(ctx._activeSlots.size).toBe(1);

    ctx._grant('pluginNavigation');
    expect(activeRegistrations(ctx)).toEqual({
      dictionary: true,
      sidebar: true,
      configPage: true,
    });
    expect(ctx._activeSlots.size).toBe(2);
    expect(ctx._activeLocales.size).toBe(1);
  });

  it('locale 撤掉后三项功能都被清理，恢复后重新注册', () => {
    const ctx = makeClientCtx();
    apply(ctx);
    ctx._revoke('locale');
    expect(activeRegistrations(ctx)).toEqual({
      dictionary: false,
      sidebar: false,
      configPage: false,
    });
    expect(ctx._activeSlots.size).toBe(0);
    expect(ctx._activeLocales.size).toBe(0);

    ctx._grant('locale');
    expect(activeRegistrations(ctx)).toEqual({
      dictionary: true,
      sidebar: true,
      configPage: true,
    });
    expect(ctx._activeSlots.size).toBe(2);
    expect(ctx._activeLocales.size).toBe(1);
  });
});

describe('字典', () => {
  it('中英文键集一致且覆盖面板与表单文案', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort());
    expect(Object.keys(zh)).toEqual(
      expect.arrayContaining(['title', 'panelTitle', 'add', 'delete', 'save']),
    );
  });

  it('每个键都被前端源码引用', () => {
    const dir = path.join(import.meta.dirname, '..', 'src', 'client');
    const source = readdirSync(dir)
      .filter((file) => file.endsWith('.tsx'))
      .map((file) => readFileSync(path.join(dir, file), 'utf8'))
      .join('\n');
    for (const key of Object.keys(zh)) expect(source, key).toContain(`'${key}'`);
  });

  it('英文徽标与开关使用 sentence case', () => {
    for (const key of ['lazy', 'needsAuth'] as const) {
      expect(en[key].charAt(0)).toBe(en[key].charAt(0).toUpperCase());
    }
  });
});

describe('工作区连接情况', () => {
  const instances = [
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
  ];

  it('按成功与失败分组，并按名称或路径过滤', () => {
    expect(groupWorkspaceInstances(instances).connected.map((item) => item.workspace)).toEqual([
      '/tmp/alpha',
    ]);
    expect(groupWorkspaceInstances(instances).failed.map((item) => item.workspace)).toEqual([
      '/tmp/beta',
    ]);
    expect(filterWorkspaceInstances(instances, 'BETA').map((item) => item.workspace)).toEqual([
      '/tmp/beta',
    ]);
    expect(filterWorkspaceInstances(instances, '/tmp/')).toHaveLength(2);
  });

  it('工作区主行隐藏已连接标签，提供分组、搜索、全部与单实例重连', () => {
    const html = renderToStaticMarkup(
      createElement(
        ServerItem as never,
        {
          t: translate(zh),
          row: {
            name: 'serena',
            lazy: true,
            workspace: true,
            authorized: true,
            mounted: true,
            state: 'connected',
            instances,
          },
          busy: undefined,
          onLazy: () => undefined,
          onRestart: () => undefined,
          onSignOut: () => undefined,
          onEdit: () => undefined,
          onDelete: () => undefined,
        } as never,
      ),
    );
    expect(html).toContain('全部重连');
    expect(html).toContain('连接情况');
    expect(html).toContain('搜索工作区');
    expect(html).toContain('成功');
    expect(html).toContain('失败');
    expect(html).toContain('重连工作区 /tmp/alpha');
    expect(html).not.toContain('data-state="connected"');
    expect(html).not.toContain('懒加载');
  });
});

describe('服务器表单辅助函数', () => {
  it('解析合法的请求头文本', () => {
    expect(parseHeaders('Authorization: Bearer token\nX-Test: 1\n')).toEqual({
      Authorization: 'Bearer token',
      'X-Test': '1',
    });
  });

  it('拒绝缺少冒号的行', () => {
    expect(parseHeaders('Authorization: Bearer token\nnot-a-header')).toBeUndefined();
  });

  it('解析参数文本并丢弃空行', () => {
    expect(parseArgs(' -y \n\n server \n')).toEqual(['-y', 'server']);
  });

  it('校验非法名称', () => {
    expect(validateValues(values({ name: 'bad name' }))).toBe('nameInvalid');
  });

  it('校验非法地址', () => {
    expect(validateValues(values({ url: 'not-a-url' }))).toBe('urlInvalid');
  });

  it('要求 stdio 命令', () => {
    expect(validateValues(values({ transport: 'stdio', command: '   ' }))).toBe('commandRequired');
    expect(validateValues(values({ description: '  ' }))).toBe('descriptionRequired');
  });

  it('新增表单默认 stdio，且 stdio 位于传输方式首位', () => {
    expect(emptyForm().transport).toBe('stdio');
    const html = renderToStaticMarkup(
      createElement(
        ServerForm as never,
        {
          t: translate(zh),
          initial: emptyForm(),
          isEdit: false,
          busy: false,
          onSubmit: () => undefined,
        } as never,
      ),
    );
    expect(html.indexOf('value="stdio"')).toBeLessThan(html.indexOf('value="streamable-http"'));
    expect(html).toContain('name="command"');
    expect(html).not.toContain('name="url"');
  });

  it('工作区级 stdio 强制懒加载并隐藏 lazy，HTTP 不显示工作区开关', () => {
    const definition = definitionFromValues(
      values({ transport: 'stdio', command: 'node', workspace: true, lazy: false }),
    );
    expect(definition).toMatchObject({ workspace: true, lazy: true });
    expect(valuesFromDefinition('serena', definition).workspace).toBe(true);

    const render = (initial: ServerFormValues) =>
      renderToStaticMarkup(
        createElement(
          ServerForm as never,
          {
            t: translate(zh),
            initial,
            isEdit: false,
            busy: false,
            onSubmit: () => undefined,
          } as never,
        ),
      );
    const workspace = render(values({ transport: 'stdio', command: 'node', workspace: true }));
    expect(workspace).toContain('name="workspace"');
    expect(workspace).toContain('工作区级实例说明');
    expect(workspace).not.toContain('name="lazy"');
    const shared = render(values({ transport: 'stdio', command: 'node' }));
    expect(shared.indexOf('name="lazy"')).toBeLessThan(shared.indexOf('name="workspace"'));
    expect(render(values())).not.toContain('name="workspace"');
  });

  it('接受合法的 http 配置', () => {
    expect(validateValues(values())).toBeUndefined();
  });

  it('http + OAuth 定义保留客户端标识与 scopes，不携带客户端密钥', () => {
    const definition = definitionFromValues(
      values({
        url: ' https://example.com/mcp ',
        clientId: 'client-1',
        clientSecret: 'secret-1',
        scopesText: 'read write',
      }),
    );
    expect(definition.url).toBe('https://example.com/mcp');
    expect(definition.auth).toBe('oauth');
    expect(definition).not.toHaveProperty('clientSecret');
    const oauth = definition.oauth as Record<string, unknown>;
    expect(oauth.clientId).toBe('client-1');
    expect(oauth.scopes).toEqual(['read', 'write']);
    expect(oauth).not.toHaveProperty('clientSecret');
  });

  it('动态注册默认使用 Codex，可切换 DSH，固定客户端标识原样保存', () => {
    const codex = definitionFromValues(values({ clientId: '', clientIdentity: 'codex' }));
    expect(codex.oauth).toEqual({ clientName: 'Codex' });
    const dsh = definitionFromValues(values({ clientId: '', clientIdentity: 'dsh' }));
    expect(dsh.oauth).toEqual({ clientName: 'DeepSeek Harness (better-mcp)' });
    const custom = definitionFromValues(values({ clientId: 'custom-client', scopesText: '' }));
    expect(custom.oauth).toEqual({ clientId: 'custom-client' });
  });

  it('stdio 定义固定 auth 为 none 并收集命令与参数', () => {
    const definition = definitionFromValues(
      values({
        transport: 'stdio',
        command: ' npx ',
        argsText: ' -y\n\n server \n',
      }),
    );
    expect(definition.auth).toBe('none');
    expect(definition.command).toBe('npx');
    expect(definition.args).toEqual(['-y', 'server']);
    expect(definition.description).toBe('Alpha tools');
  });

  it('HTTP 编辑保存固定 OAuth，保留 scopes 并丢弃回调地址输入状态', () => {
    const formValues = valuesFromDefinition('figma', {
      description: 'Figma',
      transport: 'streamable-http',
      auth: 'none',
      url: 'https://mcp.figma.com/mcp',
      oauth: {
        scopes: ['mcp:connect'],
        redirectUri: 'http://127.0.0.1:19876/callback',
      },
    });
    expect(formValues.scopesText).toBe('mcp:connect');
    expect(formValues).not.toHaveProperty('auth');
    expect(formValues).not.toHaveProperty('redirectUri');
    const definition = definitionFromValues(formValues);
    expect(definition.auth).toBe('oauth');
    expect(definition.oauth).toEqual({ scopes: ['mcp:connect'], clientName: 'Codex' });
  });
});

describe('表单错误定位', () => {
  it('把校验错误映射到对应字段', () => {
    expect(fieldForError('nameInvalid')).toBe('name');
    expect(fieldForError('descriptionRequired')).toBe('description');
    expect(fieldForError('urlInvalid')).toBe('url');
    expect(fieldForError('headersInvalid')).toBe('headersText');
    expect(fieldForError('commandRequired')).toBe('command');
  });
});

describe('ServerForm', () => {
  it('静态渲染稳定字段关联与密钥自动完成语义', () => {
    const html = renderToStaticMarkup(
      createElement(
        ServerForm as never,
        {
          t: translate(zh),
          initial: values(),
          isEdit: false,
          busy: false,
          onSubmit: () => undefined,
        } as never,
      ),
    );
    expect(html).toContain('data-testid="better-mcp-form"');
    expect(html).toContain('for="better-mcp-name"');
    expect(html).toContain('id="better-mcp-name"');
    expect(html).toContain('aria-describedby="better-mcp-name-hint"');
    expect(html).toContain(zh.nameHint);
    expect(html).toContain('<fieldset');
    expect(html).toContain('required=""');
    expect(html).toContain('name="clientSecret"');
    expect(html).toContain('autoComplete="new-password"');
    expect(html).toContain('name="scopesText"');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-controls="better-mcp-client-id-options"');
    expect(html).toContain('value="Codex"');
    expect(html).toContain('readOnly=""');
    expect(html).toContain('>DSH</span>');
    expect(html).toContain(zh.oauthClientCodexDetail);
    expect(html).not.toContain('app_EMoamEEZ73f0CkXaXp7hrann');
    expect(html).toContain('class="better-mcp-help"');
    expect(html).toContain('role="tooltip"');
    expect(html).not.toContain('data-open="true"');
    expect(html).not.toContain('name="auth"');
    expect(html).not.toContain('name="redirectUri"');
    expect(html).toContain('aria-busy="false"');
  });

  it('DSH 保留帮助圆圈，浮窗由选择或点击触发', () => {
    const html = renderToStaticMarkup(
      createElement(
        ServerForm as never,
        {
          t: translate(zh),
          initial: values({ clientIdentity: 'dsh' }),
          isEdit: false,
          busy: false,
          onSubmit: () => undefined,
        } as never,
      ),
    );
    expect(html).toContain('value="DSH"');
    expect(html).toContain('class="better-mcp-help"');
    expect(html).not.toContain('data-open="true"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('role="tooltip"');
  });

  it('保存期间禁用全部字段', () => {
    const html = renderToStaticMarkup(
      createElement(
        ServerForm as never,
        {
          t: translate(zh),
          initial: emptyForm(),
          isEdit: false,
          busy: true,
          onSubmit: () => undefined,
        } as never,
      ),
    );
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('<fieldset');
    expect(html).toContain('disabled=""');
  });
});

describe('状态轮询', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('立即读取，慢请求结束后才安排下一秒刷新', async () => {
    vi.useFakeTimers();
    const first = Promise.withResolvers<void>();
    const refresh = vi.fn(() => first.promise);
    const stop = startStatusPolling(refresh);

    expect(refresh).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(5000);
    expect(refresh).toHaveBeenCalledTimes(1);

    first.resolve();
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(999);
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

    await vi.advanceTimersByTimeAsync(1000);
    expect(refresh).toHaveBeenCalledTimes(2);
    stop();
    await vi.advanceTimersByTimeAsync(5000);
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('停止后在途请求不再安排刷新', async () => {
    vi.useFakeTimers();
    const pending = Promise.withResolvers<void>();
    const refresh = vi.fn(() => pending.promise);
    const stop = startStatusPolling(refresh);

    stop();
    pending.resolve();
    await vi.advanceTimersByTimeAsync(5000);
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});

describe('McpPanel', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('静态渲染显示加载文案', () => {
    const snapshot: PanelSnapshot = {
      servers: [
        {
          name: 'alpha',
          transport: 'streamable-http',
          url: 'https://example.com/mcp',
          auth: 'oauth',
          lazy: true,
          authorized: false,
          mounted: false,
          state: 'connected',
          toolCount: 2,
        },
      ],
    };
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify(snapshot), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const html = renderToStaticMarkup(
      createElement(McpPanel as never, { t: translate(en), variant: 'page' } as never),
    );
    expect(html).toContain('data-testid="better-mcp-panel"');
    expect(html).toContain('Loading…');
    expect(html).toContain('role="status"');
    expect(html).toContain(en.panelTitle);
    expect(html).toContain(en.add);
    expect(html).not.toContain('>Refresh<');
    // 静态渲染不执行 useEffect，因此不会发起状态请求。
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

/** 渲染一行服务器。 */
function renderRow(row: Record<string, unknown>, dict: Record<string, string> = zh): string {
  const noop = () => undefined;
  return renderToStaticMarkup(
    createElement(
      ServerItem as never,
      {
        t: translate(dict),
        row: {
          name: 'alpha',
          lazy: true,
          authorized: false,
          mounted: true,
          state: 'idle',
          ...row,
        },
        busy: undefined,
        onLazy: noop,
        onRestart: noop,
        onSignOut: noop,
        onEdit: noop,
        onDelete: noop,
      } as never,
    ),
  );
}

describe('服务器行', () => {
  it('状态按字典格式化', () => {
    expect(
      statusParts(translate(zh), {
        name: 'a',
        lazy: true,
        authorized: false,
        mounted: true,
        state: 'connected',
        toolCount: 3,
      }),
    ).toEqual(['已连接', '3 个工具']);
    expect(
      statusParts(translate(en), {
        name: 'a',
        lazy: true,
        authorized: false,
        mounted: true,
        state: 'reconnecting',
        attempt: 2,
        maxAttempts: 5,
        error: 'HTTP 502',
      }),
    ).toEqual(['Reconnecting', 'Reconnect 2 of 5']);
  });

  it('本插件服务器使用管理列表语义与带名称的懒加载开关', () => {
    const html = renderRow({ description: 'Alpha tools' });
    expect(html).toContain('<li');
    expect(html).toContain('Alpha tools');
    expect(html).toContain(zh.restart);
    expect(html).toContain(zh.edit);
    expect(html).toContain('role="switch"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('aria-label="为 alpha 启用懒加载"');
    expect(html).not.toContain('aria-describedby="better-mcp-lazy-note"');
  });

  it('连接与鉴权合并为一个状态标签，懒加载紧随其后', () => {
    const pending = renderRow({ auth: 'oauth', authorized: false, state: 'failed' });
    expect(pending).toContain('>待鉴权</span>');
    expect(pending).toContain('data-state="pending"');
    expect(pending).not.toContain('better-mcp-server-side');
    expect(pending).not.toContain('better-mcp-state-dot');
    expect(pending.indexOf('data-state="pending"')).toBeLessThan(
      pending.indexOf('class="better-mcp-lazy"'),
    );
    expect(renderRow({ auth: 'oauth', authorized: true, state: 'connecting' })).toContain(
      '>连接中</span>',
    );
    expect(renderRow({ auth: 'oauth', authorized: true, state: 'failed' })).toContain(
      '>连接失败</span>',
    );
    const connected = renderRow({ auth: 'oauth', authorized: true, state: 'connected' });
    expect(connected).toContain('>已连接</span>');
    expect(connected).not.toContain('已授权');
  });

  it('鉴权入口是操作按钮行下方的完整地址链接', () => {
    const url = 'http://127.0.0.1:3210/better-mcp/oauth/start?server=alpha%20beta';
    const pending = renderRow({
      name: 'alpha beta',
      auth: 'oauth',
      authorized: false,
      authorizeUrl: url,
    });
    expect(pending).toContain('<p class="better-mcp-auth-line">');
    expect(pending).toContain(zh.authHint);
    expect(pending).toContain(`href="${url}"`);
    expect(pending).toContain('target="_blank"');
    expect(pending).toContain('rel="noreferrer"');
    expect(pending).toContain('aria-label="鉴权 alpha beta"');
    expect(pending).toContain(`>${url}</a>`);
    expect(pending.indexOf('better-mcp-actions')).toBeLessThan(
      pending.indexOf('better-mcp-auth-line'),
    );
    expect(pending).not.toContain('better-mcp-button-primary');

    const authorized = renderRow({ auth: 'oauth', authorized: true, authorizeUrl: url });
    expect(authorized).not.toContain('better-mcp-auth-line');
    expect(authorized).not.toContain(zh.authHint);

    expect(renderRow({ auth: 'oauth', authorized: false })).not.toContain('better-mcp-auth-line');

    const source = readFileSync(
      path.join(import.meta.dirname, '..', 'src', 'client', 'panel.tsx'),
      'utf8',
    );
    expect(source).not.toContain('window.open');
    expect(source).not.toContain('oauthStartUrl');
  });

  it('鉴权行沿用简介字号与警告色', () => {
    expect(CLIENT_STYLES).toMatch(
      /\.better-mcp-auth-line\s*\{[^}]*font-size:\s*13px;[^}]*line-height:\s*20px;/,
    );
    expect(CLIENT_STYLES).toMatch(
      /\.better-mcp-auth-line\s*\{[^}]*color:\s*var\(--dsw-alias-state-warn-primary\)/,
    );
  });

  it('连接诊断使用可展开区域', () => {
    const html = renderRow({ error: 'HTTP 502' });
    expect(html).toContain('<details class="better-mcp-diagnostics"');
    expect(html).toContain(zh.errorDetails);
    expect(html).toContain('HTTP 502');
  });

  it('名称区域不显示行图标与来源标签', () => {
    const html = renderRow({});
    expect(html).not.toContain('better-mcp-server-icon');
    expect(html).not.toContain('本插件');
    expect(html).not.toContain('其他来源');
    expect(html).toContain(zh.edit);
    expect(html).toContain(zh.delete);
  });
});

describe('主题样式', () => {
  it('使用宿主主题变量描述表面、文本、状态与主按钮', () => {
    for (const token of [
      '--dsw-alias-bg-layer-2',
      '--dsw-alias-label-primary',
      '--dsw-alias-state-error-primary',
      '--dsw-alias-button-primary-fill',
    ]) {
      expect(CLIENT_STYLES).toContain(token);
    }
    expect(CLIENT_STYLES).not.toMatch(/#[\da-f]{3,8}\b/i);
    expect(CLIENT_STYLES).toMatch(/\.better-mcp-dialog-title\s*\{[^}]*flex:\s*1;/);
    expect(CLIENT_STYLES).toMatch(
      /\.better-mcp-autocomplete-options\s*\{[^}]*bottom:\s*calc\(100% \+ 4px\)/,
    );
    expect(CLIENT_STYLES).toMatch(
      /\.better-mcp-section-title\s*\{[^}]*font-size:\s*18px;[^}]*font-weight:\s*600;/,
    );
    expect(CLIENT_STYLES).toMatch(
      /\.better-mcp-server-name\s*\{[^}]*font-size:\s*16px;[^}]*font-weight:\s*600;/,
    );
  });

  it('待授权 SVG 图标使用警告色投影呼吸，并在减少动效时停用', () => {
    expect(CLIENT_STYLES).toMatch(
      /\.better-mcp-sidebar-action\[data-attention='true'\]\s*\{[^}]*var\(--dsw-alias-state-warn-primary\)/,
    );
    expect(CLIENT_STYLES).toMatch(
      /\.better-mcp-sidebar-action\[data-attention='true'\] svg\s*\{[^}]*animation:\s*better-mcp-auth-breath/,
    );
    const breath = CLIENT_STYLES.slice(
      CLIENT_STYLES.indexOf('@keyframes better-mcp-auth-breath'),
      CLIENT_STYLES.indexOf('[data-sidebar-collapsed]'),
    );
    expect(breath).toContain('drop-shadow');
    expect(breath).toContain('color: var(--dsw-alias-label-primary)');
    expect(breath).toContain('color: var(--dsw-alias-state-warn-primary)');
    expect(breath).not.toContain('box-shadow');
    expect(CLIENT_STYLES).toMatch(
      /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*\.better-mcp-sidebar-action\[data-attention='true'\] svg\s*\{[^}]*animation:\s*none;/,
    );
  });
});

describe('配置页', () => {
  it('summary 视图渲染一行描述', () => {
    expect(renderConfigPage('summary', zh)).toContain(zh.summary);
    expect(renderConfigPage('summary', en)).toContain(en.summary);
  });

  it('page 视图渲染共享面板', () => {
    const html = renderConfigPage('page', zh);
    expect(html).toContain('better-mcp-panel');
    expect(html).toContain('data-testid="better-mcp-panel"');
    expect(html).toContain(zh.loading);
  });
});
