// MCP 插件浏览器用例：四重隔离校验、侧栏入口、面板、增删服务器写回配置、插件页配置页与控制台零报错。
// 用法：在插件仓库运行 node .dsh/skills/real-device-test/scripts/mcp-browser-cases.mjs
// env：DSH_HOME、RDT_REPO、RDT_WORKSPACE、RDT_PROFILE_DIR、RDT_GUI_URL 必填（由 setup-env.sh 与 gui-up.sh 导出）。
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = process.env.RDT_PROFILE_DIR ?? dirname(fileURLToPath(import.meta.url));
const url = process.env.RDT_GUI_URL;
if (!url) throw new Error('RDT_GUI_URL 必填：先 eval "$(bash gui-up.sh <profile名>)"');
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
const TITLE = process.env.RDT_PLUGIN_TITLE ?? 'MCP 增强';
const shots = process.env.RDT_SHOTS ?? join(root, 'shots');
mkdirSync(shots, { recursive: true });

const results = [];
const consoleErrors = [];
const pageErrors = [];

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

const browser = await chromium.launch({
  channel: 'chrome',
  headless: process.env.RDT_HEADLESS !== '0',
});
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
page.setDefaultTimeout(20000);
page.on('pageerror', (err) => pageErrors.push(err?.stack ?? String(err)));
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('dialog', (dialog) => dialog.accept());

const click = async (names) => {
  for (const name of names) {
    const button = page.getByRole('button', { name, exact: true });
    if (await button.count()) {
      await button.first().click();
      return true;
    }
  }
  return false;
};

try {
  const resp = await page.goto(url, { waitUntil: 'domcontentloaded' });
  if (resp?.status() !== 200) throw new Error(`打开 GUI 失败：HTTP ${resp?.status()}`);

  await check('B0 页面加载', async () => {
    await page.waitForTimeout(3000);
    await click(['继续', 'Continue']);
    await page.waitForTimeout(800);
    return { title: await page.title() };
  });

  await check('B1 侧栏入口与面板', async () => {
    const button = page.getByRole('button', { name: /MCP/ }).first();
    await button.waitFor({ timeout: 20000 });
    await button.click();
    const panel = page.getByTestId('better-mcp-panel');
    await panel.waitFor({ timeout: 10000 });
    const text = await panel.innerText();
    if (!text.includes('MCP')) throw new Error(`unexpected panel text: ${text.slice(0, 120)}`);
    await page.screenshot({ path: join(shots, 'b1-panel.png'), fullPage: true });
    return { hasAdd: text.includes('新增 MCP') || text.includes('Add MCP') };
  });

  await check('B2 新增服务器写入配置', async () => {
    await click(['新增 MCP', 'Add MCP']);
    const form = page.getByTestId('better-mcp-form');
    await form.waitFor({ timeout: 5000 });
    await form.locator('input[name="name"]').fill('ui-smoke');
    await form.locator('textarea[name="description"]').fill('UI smoke server');
    await form.locator('select[name="transport"]').selectOption('streamable-http');
    await form.locator('input[name="url"]').fill('https://example.invalid/mcp');
    await click(['保存', 'Save']);
    await page.getByTestId('better-mcp-server-ui-smoke').waitFor({ timeout: 10000 });
    if (!readFileSync(join(root, 'cordis.patch.yml'), 'utf8').includes('ui-smoke')) {
      throw new Error('profile patch was not updated');
    }
    await page.screenshot({ path: join(shots, 'b2-added.png'), fullPage: true });
    return { added: 'ui-smoke' };
  });

  await check('B3 删除服务器', async () => {
    const row = page.getByTestId('better-mcp-server-ui-smoke');
    await row.getByRole('button', { name: /删除|Delete/ }).click();
    const modal = page.getByTestId('better-mcp-delete-modal');
    await modal.waitFor({ timeout: 5000 });
    await modal.getByRole('button', { name: /^(删除|Delete)$/ }).click();
    await row.waitFor({ state: 'detached', timeout: 10000 });
    if (readFileSync(join(root, 'cordis.patch.yml'), 'utf8').includes('ui-smoke')) {
      throw new Error('profile patch still contains ui-smoke');
    }
    await page.screenshot({ path: join(shots, 'b3-deleted.png'), fullPage: true });
    return { removed: 'ui-smoke' };
  });

  await check('B4 插件页配置入口', async () => {
    await click(['插件', 'Plugins']);
    await page.waitForTimeout(1000);
    await page.getByText(TITLE, { exact: true }).first().click();
    await page.waitForTimeout(1000);
    const configure = page.getByRole('button', { name: new RegExp(`^配置 ${TITLE}$|^Configure `) });
    await configure.waitFor({ timeout: 15000 });
    await configure.click();
    const panel = page.getByTestId('better-mcp-panel');
    await panel.waitFor({ timeout: 15000 });
    if (!(await panel.innerText()).includes('MCP')) throw new Error('unexpected config page');
    await page.screenshot({ path: join(shots, `${PLUGIN}-panel.png`), fullPage: false });
    return { configPage: true };
  });

  await check('B5 浏览器控制台与页面零报错', async () => {
    if (consoleErrors.length > 0 || pageErrors.length > 0) {
      throw new Error(
        `控制台报错 ${consoleErrors.length} 条，pageerror ${pageErrors.length} 条：${[
          ...consoleErrors,
          ...pageErrors,
        ].join(' | ')}`,
      );
    }
    return { consoleErrors: 0, pageErrors: 0 };
  });
} catch (error) {
  console.error(error);
  results.push({ label: 'FATAL', status: 'FAIL', error: error?.stack ?? String(error) });
} finally {
  writeFileSync(join(root, 'mcp-browser-results.json'), JSON.stringify({ results }, null, 2));
  await context.close();
  await browser.close();
}

const fail = results.filter((result) => result.status === 'FAIL').length;
console.log('RDT_BROWSER_DONE', JSON.stringify({ pass: results.length - fail, fail }));
process.exit(fail ? 1 : 0);
