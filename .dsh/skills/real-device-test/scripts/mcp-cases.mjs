// MCP 插件后端实机用例：四重隔离校验、产物哈希对齐、装载、工具、浏览器模块、volatile 配置写入与挂载对账。
// 用法：在隔离 profile 目录运行 node mcp-cases.mjs；env：DSH_HOME、RDT_REPO、RDT_WORKSPACE、RDT_DSH_PKG 必填。
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = process.env.RDT_PROFILE_DIR ?? dirname(fileURLToPath(import.meta.url));
const REPO = process.env.RDT_REPO;
const WORKSPACE = process.env.RDT_WORKSPACE;
const DSH_HOME = process.env.DSH_HOME;
const dshPkg = process.env.RDT_DSH_PKG;
if (!REPO) throw new Error('RDT_REPO 必填：插件仓库绝对路径');
if (!WORKSPACE) throw new Error('RDT_WORKSPACE 必填：独立测试工作区路径（禁止指向插件仓库）');
if (!DSH_HOME) throw new Error('DSH_HOME 必填：隔离 DSH_HOME 路径（禁止使用用户 ~/.dsh）');
if (!dshPkg) throw new Error('RDT_DSH_PKG 必填：隔离宿主 package.json 路径');

/** 规范化路径用于重叠比较。 */
function normalizePath(target) {
  const normalized = resolve(target).replace(/\\+/g, '/').replace(/\/+$/, '');
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

/** 判断两个目录是否存在包含或相等关系。 */
function overlaps(a, b) {
  return a === b || a.startsWith(`${b}/`) || b.startsWith(`${a}/`);
}

const userDsh = normalizePath(join(homedir(), '.dsh'));
if (overlaps(normalizePath(DSH_HOME), userDsh)) {
  throw new Error(`隔离校验失败：DSH_HOME (${DSH_HOME}) 不得与用户目录 (${userDsh}) 重叠`);
}
if (overlaps(normalizePath(WORKSPACE), normalizePath(REPO))) {
  throw new Error(`隔离校验失败：RDT_WORKSPACE (${WORKSPACE}) 严禁与插件仓库 (${REPO}) 重叠`);
}

const repoManifest = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8'));
const PLUGIN = repoManifest.name;
const lockedDshVersions = new Set();
for (const field of ['dependencies', 'devDependencies', 'optionalDependencies']) {
  for (const [dep, ver] of Object.entries(repoManifest[field] ?? {})) {
    if (dep.startsWith('@deepseek-ai/dsh-')) lockedDshVersions.add(String(ver));
  }
}
const expectedDshVersion = [...lockedDshVersions][0];
const actualDshVersion = JSON.parse(readFileSync(dshPkg, 'utf8')).version;

for (const file of ['results.json', 'fatal.txt']) {
  rmSync(join(root, file), { recursive: true, force: true });
}

const require = createRequire(dshPkg);
const { createLaunchEnvironmentSnapshot } = await import(
  pathToFileURL(require.resolve('@deepseek-ai/dsh-launch-environment'))
);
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
const results = [];
const check = async (label, fn) => {
  try {
    const detail = await fn();
    results.push({ label, status: 'PASS', detail });
    console.log('PASS', label, JSON.stringify(detail ?? {}));
  } catch (error) {
    results.push({ label, status: 'FAIL', error: error?.stack ?? String(error) });
    console.error('FAIL', label, error);
  }
};

const entry = [...app.loader.entries()].find((candidate) => candidate.options.name === PLUGIN);
let uid;

try {
  await check('A1 隔离环境、版本对齐、插件装载与仓库 dist 一致', () => {
    assert.equal(lockedDshVersions.size, 1, 'package.json 中 @deepseek-ai/dsh-* 版本必须唯一');
    assert.equal(actualDshVersion, expectedDshVersion, '隔离宿主版本与插件锁定版本不一致');
    assert(entry, `loader 中找不到 ${PLUGIN}`);
    assert.equal(entry.fiber.state, 2, '插件未激活');
    const installed = join(root, 'node_modules', PLUGIN);
    const version = (dir) => JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).version;
    assert.equal(version(installed), version(REPO), '加载的版本与仓库不一致');
    const hash = (f) => createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 12);
    const sha = hash(join(installed, 'dist', 'index.mjs'));
    assert.equal(sha, hash(join(REPO, 'dist', 'index.mjs')), '加载产物与仓库 dist 不一致');
    uid = entry.fiber.uid;
    return { id: entry.options.id, dshVersion: actualDshVersion, version: version(installed), sha };
  });
  if (results.at(-1)?.status !== 'PASS') throw new Error('装载失败，中止后续用例');

  await check('M1 插件激活', () => {
    assert(entry, `找不到 ${PLUGIN} 行`);
    assert.equal(entry.fiber.state, 2, '插件未激活');
    return { id: entry.options.id, uid };
  });

  await check('M2 工具可见', () => {
    const names = app
      .get('tools')
      .getAll()
      .map((tool) => tool.name);
    assert(names.includes('mcp_manage'), '缺少 mcp_manage');
    for (const name of ['mcp_servers', 'mcp_call']) assert(!names.includes(name), `多余 ${name}`);
    return { count: names.length };
  });

  await check('M3 浏览器产物已登记', () => {
    const graph = JSON.stringify(app.get('clientModules').graph());
    assert(graph.includes(PLUGIN), '浏览器模块图中没有本插件');
    return { bytes: graph.length };
  });

  await check('M4 默认配置与配置服务', () => {
    assert(app.get('configEditor'), '缺少 configEditor');
    assert.deepEqual(entry.options.config?.servers ?? {}, {});
    assert.equal(entry.options.config?.expose, undefined);
    return Object.keys(entry.options.config ?? {});
  });

  await check('M5 volatile 写入不重挂', async () => {
    const editor = app.get('configEditor');
    await editor.edit(entry, (current) => ({
      ...current,
      servers: {
        smoke: {
          description: 'Smoke test server',
          transport: 'streamable-http',
          url: 'https://example.invalid/mcp',
          lazy: true,
          auth: 'none',
        },
      },
    }));
    await app.loader.await();
    assert.equal(entry.fiber.state, 2, '写配置后插件未激活');
    assert.equal(entry.fiber.uid, uid, 'volatile 写入重挂了插件');
    assert(
      readFileSync(join(root, 'cordis.patch.yml'), 'utf8').includes('smoke'),
      '补丁未写入 smoke',
    );
    assert(
      app
        .get('mcpManager')
        .list()
        .some((view) => view.name === 'smoke'),
      '懒加载服务器未挂载',
    );
  });

  await check('M6 删除定义后配置回空', async () => {
    const editor = app.get('configEditor');
    await editor.edit(entry, (current) => ({ ...current, servers: {} }));
    await app.loader.await();
    assert.equal(entry.fiber.uid, uid);
    assert.deepEqual(entry.options.config?.servers ?? {}, {});
  });

  writeFileSync(join(root, 'results.json'), JSON.stringify(results, null, 2));
  const fail = results.filter((r) => r.status === 'FAIL').length;
  console.log('RDT_DONE', JSON.stringify({ pass: results.length - fail, fail }));
  await runtime.shutdown.shutdown(fail ? 1 : 0);
} catch (error) {
  console.error(error);
  writeFileSync(join(root, 'fatal.txt'), error?.stack ?? String(error));
  writeFileSync(join(root, 'results.json'), JSON.stringify(results, null, 2));
  await runtime.shutdown.shutdown(1);
}
