// 实机测试浏览器驱动：用 Playwright 驱动无头 Chrome 打开隔离 GUI，验证插件页、侧栏直达 bundle 配置页、MCP 服务器增删、对话链路与控制台零报错。
// 用法：在插件仓库运行 node .dsh/skills/real-device-test/scripts/browser-test.mjs
// env：DSH_HOME、RDT_REPO、RDT_WORKSPACE、RDT_PROFILE_DIR、RDT_GUI_URL 必填（由 setup-env.sh 与 gui-up.sh 导出）。
// 结果写入 browser-results.json，全部通过时退出码为 0。

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = process.env.RDT_PROFILE_DIR ?? dirname(fileURLToPath(import.meta.url));
const url = process.env.RDT_GUI_URL;
if (!url)
  throw new Error(
    'RDT_GUI_URL 必填：先 eval "$(.dsh/skills/real-device-test/scripts/gui-up.sh <profile名>)"',
  );
const REPO = process.env.RDT_REPO;
if (!REPO) throw new Error('RDT_REPO 必填：插件仓库绝对路径');
const WORKSPACE = process.env.RDT_WORKSPACE;
if (!WORKSPACE) throw new Error('RDT_WORKSPACE 必填：独立测试工作区路径（禁止指向插件仓库）');
const DSH_HOME = process.env.DSH_HOME;
if (!DSH_HOME) throw new Error('DSH_HOME 必填：隔离 DSH_HOME 路径');

/** 规范化路径用于重叠比较。 */
function normalizePath(target) {
  const normalized = resolve(target).replace(/\\+/g, '/').replace(/\/+$/, '');
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

/** 判断两个目录是否存在包含或相等关系。 */
function overlaps(a, b) {
  return a === b || a.startsWith(`${b}/`) || b.startsWith(`${a}/`);
}

if (overlaps(normalizePath(DSH_HOME), normalizePath(join(homedir(), '.dsh')))) {
  throw new Error(`隔离校验失败：DSH_HOME (${DSH_HOME}) 不得与用户 ~/.dsh 重叠`);
}
if (overlaps(normalizePath(WORKSPACE), normalizePath(REPO))) {
  throw new Error(`隔离校验失败：RDT_WORKSPACE (${WORKSPACE}) 严禁与插件仓库 (${REPO}) 重叠`);
}

const PLUGIN = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')).name;
const shots = process.env.RDT_SHOTS ?? join(root, 'shots');
mkdirSync(shots, { recursive: true });

/** GUI 的中英文标签，按顺序尝试，取第一个存在的。 */
const LABELS = {
  welcome: ['继续', 'Continue'],
  workspace: ['选择工作区', 'Choose workspace'],
  send: ['发送消息', 'Send message'],
  newSession: ['新建会话', 'New session'],
  turn: /已完成|Completed/,
  toolGroup: ['已调用工具', 'Called tools'],
  addMcp: ['新增 MCP', 'Add MCP'],
  save: ['保存', 'Save'],
  deleteMcp: ['删除', 'Delete'],
  confirmDelete: ['删除', 'Delete'],
};

const results = [];
const consoleErrors = [];
const pageErrors = [];

/** 运行一条用例并记录结果。 */
async function check(label, fn) {
  try {
    const detail = await fn();
    results.push({ label, status: 'PASS', detail });
    console.log('PASS', label, JSON.stringify(detail ?? {}));
  } catch (e) {
    results.push({ label, status: 'FAIL', error: e?.stack ?? String(e) });
    console.error('FAIL', label, e?.stack ?? e);
  }
}

/** 关闭可能出现的欢迎弹窗。 */
async function dismissWelcome(page) {
  for (const name of LABELS.welcome) {
    const btn = page.getByRole('button', { name, exact: true });
    if (await btn.count()) {
      await btn.first().click();
      await page.waitForTimeout(1200);
      return true;
    }
  }
  return false;
}

/** 输入框。 */
const composer = (page) => page.locator('textarea, [contenteditable="true"]').first();

/** 按中英文标签依次尝试点击容器内的按钮。 */
async function clickLabel(scope, names, exact = true) {
  for (const name of names) {
    const btn = scope.getByRole('button', { name, exact });
    if (await btn.count()) {
      await btn.first().click();
      return true;
    }
  }
  return false;
}

const browser = await chromium.launch({
  channel: 'chrome',
  headless: process.env.RDT_HEADLESS !== '0',
});
const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
const page = await context.newPage();
page.setDefaultTimeout(20000);
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => {
  pageErrors.push(err?.stack ?? String(err));
});

try {
  const resp = await page.goto(url, { waitUntil: 'domcontentloaded' });
  if (resp?.status() !== 200) throw new Error(`打开 GUI 失败：HTTP ${resp?.status()}`);
  await page.waitForTimeout(5000);
  const dismissed = await dismissWelcome(page);
  console.log('GUI 已加载', JSON.stringify({ welcome: dismissed }));

  await check('C1 侧栏入口直达组合包配置页（plugins.bundle.config + openBundle）', async () => {
    const sidebarBtn = page.locator('.better-mcp-sidebar-action').first();
    await sidebarBtn.waitFor({ state: 'visible', timeout: 30000 });
    await sidebarBtn.click();

    const detail = page.locator(`[data-plugin-detail="${PLUGIN}"]`);
    await detail.waitFor({ state: 'visible', timeout: 30000 });
    const panel = detail.locator('[data-plugin-config] [data-testid="better-mcp-panel"]');
    await panel.waitFor({ state: 'visible', timeout: 30000 });

    const toggle = detail.getByRole('switch').first();
    const enabled = (await toggle.getAttribute('aria-checked')) === 'true';
    if (!enabled) throw new Error(`${PLUGIN} 的启用开关为关闭状态`);

    await page.screenshot({ path: join(shots, 'c1-bundle-config.png'), fullPage: true });
    return { plugin: PLUGIN, directBundleConfig: true, enabled };
  });

  await check('C2 组合包配置页新增、保存并持久化 MCP 服务器到 cordis.patch.yml', async () => {
    const detail = page.locator(`[data-plugin-detail="${PLUGIN}"]`);
    const panel = detail.locator('[data-plugin-config] [data-testid="better-mcp-panel"]');
    if (!(await clickLabel(panel, LABELS.addMcp))) {
      throw new Error('找不到新增 MCP 按钮');
    }
    const modal = page.locator('[data-testid="better-mcp-form-modal"]');
    await modal.waitFor({ state: 'visible', timeout: 15000 });

    const mcpScript = join(root, 'test-mcp-server.mjs').replace(/\\/g, '/');
    await modal.locator('#better-mcp-name').fill('gui_demo');
    await modal.locator('#better-mcp-description').fill('GUI RDT stdio server');
    await modal.locator('#better-mcp-command').fill(process.execPath);
    await modal.locator('#better-mcp-argsText').fill(mcpScript);

    if (!(await clickLabel(modal, LABELS.save))) {
      throw new Error('找不到保存按钮');
    }

    let patch = '';
    for (let waited = 0; waited < 15000; waited += 500) {
      await page.waitForTimeout(500);
      patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8');
      if (patch.includes('gui_demo:')) break;
    }
    if (!patch.includes('gui_demo:')) throw new Error('cordis.patch.yml 未写入 gui_demo');
    await panel.getByText('gui_demo', { exact: true }).first().waitFor({ timeout: 20000 });
    await page.screenshot({ path: join(shots, 'c2-server-added.png'), fullPage: true });
    return { server: 'gui_demo', persisted: true };
  });

  await check('C3 对话链路：隔离工作区调用 mcp_manage 与 gui_demo 工具并渲染卡片', async () => {
    if (!(await clickLabel(page, LABELS.newSession))) throw new Error('找不到新建会话入口');
    await page.waitForTimeout(1500);

    const placeholder = await composer(page).getAttribute('placeholder');
    if (placeholder && /选择.*工作区|Choose a workspace/.test(placeholder)) {
      await clickLabel(page, LABELS.workspace, false);
      await page.waitForTimeout(1500);
      await page.getByRole('treeitem').first().click();
      await page.waitForTimeout(2000);
    }

    const box = composer(page);
    await box.waitFor({ state: 'visible' });
    await box.click();
    await box.fill('MCP_CASE:gui_demo:browser');
    await clickLabel(page, LABELS.send, false);
    await page
      .getByText('mock：MCP 返回 pong:browser', { exact: false })
      .first()
      .waitFor({ timeout: 60000 });
    await page.screenshot({ path: join(shots, 'c3-chat-reply.png'), fullPage: true });

    const turn = page.getByText(LABELS.turn).last();
    if (await turn.count()) {
      await turn.click();
      await page.waitForTimeout(1000);
    }
    for (const name of LABELS.toolGroup) {
      const btn = page.getByRole('button', { name });
      if (await btn.count()) {
        await btn.first().click();
        await page.waitForTimeout(1000);
        break;
      }
    }
    const bodyText = await page.locator('body').innerText();
    if (!/mcp_manage/.test(bodyText)) throw new Error('对话中缺少 mcp_manage 工具卡片');
    await page.screenshot({ path: join(shots, 'c3-toolcards.png'), fullPage: true });
    return { reply: 'pong:browser', toolCard: 'mcp_manage' };
  });

  await check('C4 组合包配置页删除服务器并同步清理 cordis.patch.yml', async () => {
    const sidebarBtn = page.locator('.better-mcp-sidebar-action').first();
    await sidebarBtn.click();
    const detail = page.locator(`[data-plugin-detail="${PLUGIN}"]`);
    const panel = detail.locator('[data-plugin-config] [data-testid="better-mcp-panel"]');
    await panel.getByText('gui_demo', { exact: true }).first().waitFor({ timeout: 20000 });
    if (!(await clickLabel(panel, LABELS.deleteMcp))) {
      throw new Error('找不到删除按钮');
    }
    const dialog = page.locator('[data-testid="better-mcp-delete-modal"]');
    await dialog.waitFor({ state: 'visible', timeout: 10000 });
    if (!(await clickLabel(dialog, LABELS.confirmDelete))) {
      throw new Error('找不到确认删除按钮');
    }

    let patch = '';
    for (let waited = 0; waited < 15000; waited += 500) {
      await page.waitForTimeout(500);
      patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8');
      if (!patch.includes('gui_demo:')) break;
    }
    if (patch.includes('gui_demo:')) throw new Error('cordis.patch.yml 未清理 gui_demo');
    await page.screenshot({ path: join(shots, 'c4-server-deleted.png'), fullPage: true });
    return { deleted: 'gui_demo' };
  });

  await check('C5 控制台与页面零报错', async () => {
    if (consoleErrors.length || pageErrors.length) {
      throw new Error(
        `console=${JSON.stringify(consoleErrors)} page=${JSON.stringify(pageErrors)}`,
      );
    }
    return { consoleErrors: 0, pageErrors: 0 };
  });
} finally {
  writeFileSync(
    join(root, 'browser-results.json'),
    JSON.stringify({ results, consoleErrors, pageErrors }, null, 2),
  );
  await browser.close();
}

const fail = results.filter((r) => r.status === 'FAIL').length;
console.log('RDT_BROWSER_DONE', JSON.stringify({ pass: results.length - fail, fail }));
if (fail > 0) process.exit(1);
