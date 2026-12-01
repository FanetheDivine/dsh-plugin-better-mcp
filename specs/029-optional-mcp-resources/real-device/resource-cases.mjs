// 029 实机用例：mcp-resources 行停用/启用两种状态下的 MCP 管理与资源行为。
// 用法：在 profile 目录运行 node resource-cases.mjs；env：RDT_REPO、RDT_RESOURCES=off|on。
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { mcpToolNames, plain, toolSummary } from './mock-provider.mjs';

const root = process.env.RDT_PROFILE_DIR ?? dirname(fileURLToPath(import.meta.url));
const REPO = process.env.RDT_REPO;
if (!REPO) throw new Error('RDT_REPO 必填');
const MODE = process.env.RDT_RESOURCES ?? 'off';
const PLUGIN = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')).name;
const dshPkg =
  process.env.RDT_DSH_PKG ??
  join(execSync('npm root -g', { encoding: 'utf8' }).trim(), '@deepseek-ai', 'dsh', 'package.json');

const require = createRequire(dshPkg);
const { createLaunchEnvironmentSnapshot } = await import(
  pathToFileURL(require.resolve('@deepseek-ai/dsh-launch-environment'))
);
const { createUserMessage } = await import(pathToFileURL(require.resolve('@deepseek-ai/dsh-llm')));
const lib = join(dirname(dshPkg), 'lib');
let runProfile;
for (const file of readdirSync(lib)
  .filter((name) => /^profile-boot.*\.js$/.test(name))
  .sort((a, b) => a.length - b.length)) {
  const mod = await import(pathToFileURL(join(lib, file)));
  if (typeof mod.runProfile === 'function') {
    runProfile = mod.runProfile;
    break;
  }
}
assert(runProfile, 'runProfile not found');

process.env.DSH_PROFILE = process.env.RDT_PROFILE ?? basename(root);
process.env.DSH_PROFILE_DIR = root;
process.env.DSH_TELEMETRY_DISABLED = '1';
const runtime = await runProfile({
  profile: process.env.DSH_PROFILE,
  environment: createLaunchEnvironmentSnapshot([{ source: 'process', values: process.env }]),
  patchFiles: [],
  args: ['--no-open', '--port', '0'],
});
const app = runtime.ctx;
const adapter = app.get('rdtMock');
assert(adapter, '缺少 rdt-mock provider');

const results = [];
const handles = [];
const RUN = Date.now().toString(36);

async function check(label, fn) {
  try {
    const detail = await fn();
    results.push({ label, status: 'PASS', detail });
    console.log('PASS', label, JSON.stringify(detail ?? {}));
  } catch (error) {
    results.push({ label, status: 'FAIL', error: error?.stack ?? String(error) });
    console.error('FAIL', label, error);
  }
}

async function create(id) {
  const h = await app.agents.create({
    sessionId: `${id}-${RUN}`,
    meta: { cwd: REPO },
    agentOptions: { provider: 'mock', model: 'mock-model' },
  });
  handles.push(h);
  return h.agent;
}

async function turn(agent, text, timeout = 60000) {
  const from = adapter.calls.length;
  agent.followup(
    createUserMessage({ content: [{ type: 'text', text }], source: { kind: 'user' } }),
  );
  let timer;
  try {
    await Promise.race([
      agent.whenIdle(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`TEST_TIMEOUT ${agent.session.id}`)), timeout);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
  return adapter.calls.slice(from);
}

const events = (agent) => agent.session.snapshotEvents();
const catalogs = (agent) =>
  events(agent)
    .filter((event) => event.type === 'user/message')
    .map((event) => event.data)
    .filter((data) => data.source?.kind === 'better-mcp-catalog');
const textOf = (data) => data.content.map((block) => block.text ?? '').join('\n');
const visible = (call) => mcpToolNames(call.tools);
const reminders = (call) =>
  (call.messages ?? [])
    .filter((m) => m.role === 'user')
    .flatMap((m) => (m.content ?? []).map((b) => b.text ?? ''))
    .filter((text) => text.includes('<system-reminder>'));
const systemText = (call) =>
  (call.messages ?? [])
    .filter((m) => m.role === 'system')
    .flatMap((m) => (m.content ?? []).map((b) => b.text ?? ''))
    .join('\n');
/** 最后一次请求中的工具结果文本。 */
const toolResultText = (call) => {
  const msgs = call.messages ?? [];
  const toolMsg = msgs.findLast(
    (m) => m.role === 'tool' || (m.content ?? []).some((b) => b.type === 'tool-result'),
  );
  return toolMsg ? plain([toolMsg]) : '';
};
const globalNames = () =>
  app
    .get('tools')
    .schemas()
    .map((tool) => tool.name);
/** 与 src/workspace-names.ts 相同的工作区内部名。 */
const internalName = (server) =>
  `bm_${server.slice(0, 12)}_${createHash('sha256')
    .update(`${server}\0${REPO.replace(/\/+$/, '')}`)
    .digest('hex')
    .slice(0, 16)}`;

async function waitFixture() {
  for (let i = 0; i < 120; i += 1) {
    if (globalNames().includes('mcp__fixture__identity')) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('fixture 服务器 60 秒内没有注册工具');
}

await check(`C0 装载（resources=${MODE}）`, async () => {
  await waitFixture();
  assert(app.get('tools').get('mcp_manage'), '缺少 mcp_manage');
  const servers = app
    .get('mcpManager')
    .list()
    .map((view) => view.name);
  assert(servers.includes('fixture'), `fixture 未挂载：${servers.join(',')}`);
  return { plugin: PLUGIN, servers };
});

if (MODE === 'off') {
  await check('R1 资源服务与资源工具缺席', async () => {
    assert.equal(app.get('mcpResources'), undefined, 'mcpResources 服务仍然存在');
    const names = globalNames();
    for (const tool of ['list_mcp_resources', 'list_mcp_resource_templates', 'read_mcp_resource']) {
      assert(!names.includes(tool), `${tool} 仍然存在`);
    }
    return { service: false, resourceTools: 0 };
  });

  await check('R2 懒加载默认隐藏且目录提醒照常', async () => {
    const agent = await create('r2-lazy');
    const [call] = await turn(agent, 'MCP_TOOLS');
    assert(toolSummary(call.tools).includes('manage=true'), '模型看不到 mcp_manage');
    assert.equal(visible(call).length, 0, `意外可见：${visible(call).join(',')}`);
    const text = reminders(call).find((t) => t.includes('<mcp_servers>'));
    assert(text, '缺少目录提醒');
    assert(text.includes('`fixture` (inactive)'), '目录未标 inactive');
    return { visible: 0, catalog: true };
  });

  await check('R3 激活后工具可见并可调用', async () => {
    const agent = await create('r3-active');
    await turn(agent, 'MCP_TOOLS');
    const calls = await turn(agent, 'MCP_ACTIVE_CALL:fixture:mcp__fixture__identity|{}');
    assert(visible(calls.at(-1)).includes('mcp__fixture__identity'), '激活后工具仍不可见');
    const result = toolResultText(calls.at(-1));
    assert(result.includes('"pid"'), `identity 调用没有返回 pid：${result.slice(0, 200)}`);
    return { tools: visible(calls.at(-1)) };
  });

  await check('R4 工作区实例公开代理可用，内部工具隐藏', async () => {
    const agent = await create('r4-workspace');
    await turn(agent, 'MCP_TOOLS');
    const calls = await turn(agent, 'MCP_ACTIVE_CALL:wsfix:mcp__wsfix__identity|{}');
    const names = visible(calls.at(-1));
    assert(names.includes('mcp__wsfix__identity'), '工作区公开代理不可见');
    assert(!names.some((name) => name.includes('bm_')), '内部工具泄漏');
    const result = toolResultText(calls.at(-1));
    assert(result.includes('"cwd"'), `工作区 identity 调用失败：${result.slice(0, 200)}`);
    return { tools: names };
  });
} else {
  await check('R1 资源服务与资源工具在场', async () => {
    assert(app.get('mcpResources'), 'mcpResources 服务缺席');
    for (let i = 0; i < 60; i += 1) {
      if (globalNames().includes('list_mcp_resources')) break;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    const names = globalNames();
    for (const tool of ['list_mcp_resources', 'list_mcp_resource_templates', 'read_mcp_resource']) {
      assert(names.includes(tool), `${tool} 缺席`);
    }
    return { service: true, resourceTools: 3 };
  });

  await check('R2 共享服务器资源由宿主提供', async () => {
    const agent = await create('r2-shared-resource');
    await turn(agent, 'MCP_TOOLS');
    const calls = await turn(agent, 'MCP_CALL:list_mcp_resources|{"server":"fixture"}');
    const result = toolResultText(calls.at(-1));
    assert(
      result.includes('fixture://workspace/'),
      `共享 fixture 资源列表读取失败：${result.slice(0, 200)}`,
    );
    return { ok: true };
  });

  await check('R3 内部名直接访问被守卫拒绝', async () => {
    const agent = await create('r3-guard');
    await turn(agent, 'MCP_TOOLS');
    const internal = internalName('wsfix');
    const calls = await turn(
      agent,
      `MCP_ACTIVE_CALL:wsfix:read_mcp_resource|{"server":"${internal}","uri":"fixture://workspace/x"}`,
    );
    const mounted = app
      .get('mcpManager')
      .list()
      .map((view) => view.name)
      .includes(internal);
    const result = toolResultText(calls.at(-1));
    assert(result.includes('workspace-internal'), `内部名访问未被拒绝：${result.slice(0, 200)}`);
    return { internal, mounted, denied: true };
  });

  await check('R4 资源提示只保留共享名，内部名不进入系统提示', async () => {
    const agent = await create('r4-prompt');
    await turn(agent, 'MCP_TOOLS');
    const calls = await turn(agent, 'MCP_MANAGE:wsfix:active');
    const sys = systemText(calls.at(-1));
    const internal = internalName('wsfix');
    assert(!sys.includes(internal), '内部名出现在系统提示');
    assert(sys.includes('## MCP resource servers'), '缺少资源服务器提示段');
    const section = sys.slice(sys.indexOf('## MCP resource servers'));
    const line = section.split('\n').find((l) => l.includes('server argument'));
    assert(line?.includes('"fixture"'), '资源提示缺少共享 fixture');
    assert(!line?.includes('wsfix'), '资源提示注入了工作区公开名');
    return { ok: true };
  });
}

for (const handle of handles) await handle.dispose?.();
console.log(JSON.stringify({ mode: MODE, results }, null, 2));
process.exit(results.every((result) => result.status === 'PASS') ? 0 : 1);
