# Quickstart: 验证 DSH 0.3.0-rc.1 升级

## 前置条件

- Node.js 24.x（CI 使用 Node 24；DSH `0.3.0-rc.1` 声明要求 `^24.22.3 || >=26.13.1`）
- pnpm 11.7.0
- 当前位于工作树 `worktrees/030-upgrade-dsh-deps`（分支 `chore/030-upgrade-dsh-deps`）

## 本地验证步骤

1. 安装更新后的依赖并确认锁定文件更新无异常：
   ```sh
   pnpm install
   ```
2. 执行格式化与全套质量门禁（类型检查、biome 检查、源码测试、构建与产物测试）：
   ```sh
   pnpm format && pnpm run full-check
   ```
   预期结果：全部命令退出码为 `0`，`dist/` 产物与 `npm pack --dry-run` 测试通过。

## 实机测试步骤（基于 DSH 0.3.0-rc.1）

1. 按 `real-device-test` 搭建隔离 profile（脚本自动安装 `@deepseek-ai/dsh@0.3.0-rc.1` 至 `~/.dsh-local/dsh-0.3.0-rc.1`）：
   ```sh
   bash .dsh/skills/real-device-test/scripts/setup-env.sh "$(pwd)"
   ```
2. 运行后端用例（含 `mcp-cases.mjs` 与 `run-test.mjs`）：
   - 验证插件在 `0.3.0-rc.1` 激活、`mcp_manage` 出现在 `ctx.tools.getAll()`、客户端模块加载、volatile 热更新不重挂实例。
3. 启动 GUI 并运行浏览器用例 `mcp-browser-cases.mjs`：
   - 验证 React 19 客户端运行时下侧栏 MCP 入口、面板弹窗、新增/删除服务器写回配置、插件详情页内联面板均正常渲染与交互，控制台无 React 错误。
4. 将实机验证记录写入 `specs/030-upgrade-dsh-deps/real-device-report.md`，然后关闭 GUI 并清理临时 profile。
