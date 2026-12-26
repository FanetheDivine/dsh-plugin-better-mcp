# Changelog

## [0.1.13] - 2026-12-26

## Unreleased

### Changed

- 升级宿主与 vendored 依赖至 DSH `0.4.0-alpha.2`（`cordis` `~4.2.2-alpha.4`、`cordis-plugin-loader` `~1.2.2-alpha.4`、`schemastery` `~3.20.2-alpha.4`），同步更新 `pnpm-workspace.yaml`、`pnpm-lock.yaml` 与 `docs/known-risks.md`。
- 同步 `dsh-plugin-template` `v0.0.4` 至 `v0.0.5` 更新，并保留本插件定制：
  - 统一直接执行 `.dsh/skills/` 与 `.specify/scripts/` 下全部 `.sh` 脚本，补齐 Git 可执行权限并移除实机文档与脚本中的 `bash` 前缀；
  - 简化实机脚本 CLI：`setup-env.sh`、`gui-up.sh`、`gui-down.sh` 统一使用 `#!/usr/bin/env bash` 并支持 `--help`；`setup-env.sh` 仓库路径默认取当前目录并支持 `--profile`（保留无 `prefix: rdt` 与复制 `test-mcp-server.mjs` 定制）；`gui-up.sh` 与 `gui-down.sh` 缺省 profile 取 `RDT_PROFILE`；`gui-down.sh` 新增 `--clean` 校验隔离不变量后删除 `RDT_RUN_ROOT`；同步更新 `.dsh/skills/real-device-test/SKILL.md`（保留本插件用例表）、`references/pitfalls.md` 与 `scripts/browser-test.mjs`；
  - 合并 `.specify/scripts/wait-pr-merge.sh`、`wait-pr-checks.sh` 与 `.dsh/skills/release/scripts/wait-ci-run.sh` 每轮轮询为单次 Node 解析。
- `release` skill 统一使用仓库根目录相对路径 `.dsh/skills/release/scripts/` 调用 `wait-ci-run.sh` 与 `wait-npm-version.sh`（同步自 `dsh-plugin-template` 提交 `e3f9322`）。

### Fixed

- 修复进程内 `fork` 子代理继承父会话当前轮次目录后工作区 MCP 状态失步的问题：仅对持有 `WorkspacePool` 激活引用的 Agent 判定工作区服务器为 `active`，并在激活工作区服务器时强制执行代理工具同步。
- 同步 `dsh-plugin-template` `v0.0.5` 工作流与轮询脚本修复：
  - `.specify/scripts/finish-worktree.sh` 校验已注册关联 worktree、启用 `core.longpaths=true`、为回退 `fs.rmSync` 增加重试，并将 `--merged` 调整为先本地清理后删远程分支；
  - `.specify/scripts/create-worktree.sh` 在推送远程占号前检查目标 worktree 目录是否存在，避免产生远程孤儿占号分支；
  - `.specify/scripts/wait-pr-merge.sh` 基线记录初始 `reviewDecision` 并过滤 bot 评论，保留人工评论触发 `FEEDBACK`。
