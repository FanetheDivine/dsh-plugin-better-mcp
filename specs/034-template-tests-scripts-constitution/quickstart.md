# Quickstart: 迁移模板测试优化、隔离实机脚本、轮询脚本与宪章 v3.0.0

## 1. 全量质量门禁

```sh
pnpm install
pnpm format && pnpm run full-check
```

预期：退出码 `0`；不合规测试文件与段落均已清除，`test:dist` 从单一事实源校验全量产物（含 `icon.svg`）与进出包边界。

## 2. 轮询脚本非 TTY 输出验证

```sh
WORKTREE_GH="<mock-gh>" bash .specify/scripts/wait-pr-checks.sh --interval 1 123 | cat
WORKTREE_GH="<mock-gh>" bash .specify/scripts/wait-pr-merge.sh --initial-interval 1 123 | cat
WORKTREE_GH="<mock-gh>" bash .specify/scripts/wait-ci-run.sh --interval 1 999 | cat
```

预期：无 `Refreshing` 刷屏，重复未变轮询期输出 0 行，启动/状态变化/终态各输出 1 行可读信息，退出码准确。

## 3. 四重隔离实机端到端验证

```sh
eval "$(bash .dsh/skills/real-device-test/scripts/setup-env.sh --export "$(pwd)" "rdt-$(date +%Y%m%d-%H%M%S)")"
(cd "$RDT_PROFILE_DIR" && node mcp-cases.mjs)
eval "$(bash .dsh/skills/real-device-test/scripts/gui-up.sh "$RDT_PROFILE")"
node .dsh/skills/real-device-test/scripts/mcp-browser-cases.mjs
bash .dsh/skills/real-device-test/scripts/gui-down.sh "$RDT_PROFILE"
rm -rf "$RDT_RUN_ROOT"
```

预期：`mcp-cases.mjs`（`A1` + `M1`–`M6`）与 `mcp-browser-cases.mjs`（`B0`–`B4` + 浏览器零报错）全部 PASS；本机 `~/.dsh` 与仓库无改动；`gui-down.sh` 精确清理测试 GUI 进程。
