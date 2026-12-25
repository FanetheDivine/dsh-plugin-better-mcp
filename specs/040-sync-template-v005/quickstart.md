# Quickstart: 同步模板仓库 v0.0.5 更新

## 前置条件

- 位于特性 worktree 根目录（`chore/040-sync-template-v005`）。
- 已安装项目依赖（`pnpm install`）。

## 验证步骤

1. 检查 `.dsh/skills/` 与 `.specify/scripts/` 下全部 `.sh` 脚本的 Git 文件模式与语法：

   ```sh
   git ls-files --stage .specify/scripts .dsh/skills/real-device-test/scripts .dsh/skills/release/scripts | grep '\.sh$'
   for f in .specify/scripts/*.sh .dsh/skills/real-device-test/scripts/*.sh .dsh/skills/release/scripts/*.sh; do bash -n "$f"; done
   ```

   预期全部 `.sh` 文件均为 `100755`，且 `bash -n` 全部退出 0。

2. 在仓库根目录直接执行支持 `--help` 的脚本（不加 `bash` 前缀）：

   ```sh
   .dsh/skills/real-device-test/scripts/setup-env.sh --help
   .dsh/skills/real-device-test/scripts/gui-up.sh --help
   .dsh/skills/real-device-test/scripts/gui-down.sh --help
   .dsh/skills/release/scripts/wait-ci-run.sh --help
   .dsh/skills/release/scripts/wait-npm-version.sh --help
   ```

   预期全部命令直接执行并退出 0。

3. 核对插件定制保留情况：
   - `.dsh/skills/real-device-test/SKILL.md` 保留 `A1`/`B1`–`B3` 与 `C1`–`C5` 表格。
   - `.dsh/skills/real-device-test/scripts/browser-test.mjs` 保留侧栏直达配置页与 `gui_demo` MCP 对话链路用例，且 `RDT_GUI_URL` 报错提示不含 `bash`。
   - `.dsh/skills/real-device-test/scripts/setup-env.sh` 保留无 `prefix: rdt` 的补丁模板并复制 `test-mcp-server.mjs`。

4. 抽检加固行为与 `CHANGELOG.md`：
   - 验证 `gui-down.sh --clean` 拒绝清理未受保护路径（如当前仓库路径）并在合法隔离临时目录下完成清理。
   - 核对 `CHANGELOG.md` 的 `## Unreleased` 已记录本次同步摘要。

5. 运行全量质量门禁：

   ```sh
   pnpm format && pnpm run full-check
   ```

   预期退出码为 0。
