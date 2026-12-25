# Research: 同步模板仓库 v0.0.5 更新

## Repository Findings

- 上游模板仓库 `dsh-plugin-template` 在 `v0.0.4` 至 `v0.0.5` 期间合并了两个变更 PR（`63a545e` 与 `d2e96d6`）及发版归档提交（`c92912b`、`58c9c98`），共涉及 13 个非模板发版/历史 spec 文件：
  - 直接执行脚本与权限修复：`.dsh/skills/real-device-test/SKILL.md`、`references/pitfalls.md`、`scripts/browser-test.mjs`、`scripts/gui-down.sh`、`scripts/gui-up.sh`、`scripts/setup-env.sh`，以及 `.dsh/skills/release/scripts/wait-ci-run.sh`、`wait-npm-version.sh` 和 `.specify/scripts/sync-baseline.sh`、`wait-pr-checks.sh`、`wait-pr-merge.sh` 补齐 `100755` 可执行位。
  - 实机测试脚本加固与 CLI 简化：`setup-env.sh`、`gui-up.sh`、`gui-down.sh` 统一采用 `#!/usr/bin/env bash` 并支持 `--help`；`setup-env.sh` 仓库路径默认取当前目录并支持 `--profile`；`gui-up.sh` 与 `gui-down.sh` 缺省 profile 取 `RDT_PROFILE`；`gui-down.sh` 新增 `--clean` 参数，校验隔离不变量后清理 `RDT_RUN_ROOT`；同步更新 `.dsh/skills/real-device-test/SKILL.md` 与 `references/pitfalls.md`。
  - 工作流与轮询脚本加固：`.specify/scripts/create-worktree.sh` 在推送远程占号分支前校验目标 worktree 目录是否存在；`.specify/scripts/finish-worktree.sh` 校验目标为已注册关联 worktree、启用 `core.longpaths=true`、为 `fs.rmSync` 增加重试并在 `--merged` 模式下先清理本地再删远程分支（远程失败记录 `WARNINGS` 并以退出码 `5` 结束）；`.specify/scripts/wait-pr-merge.sh`、`.specify/scripts/wait-pr-checks.sh` 与 `.dsh/skills/release/scripts/wait-ci-run.sh` 将每轮轮询合并为单次 Node 解析；`wait-pr-merge.sh` 记录初始 `reviewDecision` 并过滤 bot 评论。
- 本仓库与 `dsh-plugin-template@v0.0.4` 逐文件比对结果：
  - 10 个文件与模板 `v0.0.4` 完全一致，可直接同步模板 `v0.0.5` 内容与可执行权限：`.dsh/skills/real-device-test/references/pitfalls.md`、`scripts/gui-down.sh`、`scripts/gui-up.sh`、`.dsh/skills/release/scripts/wait-ci-run.sh`、`wait-npm-version.sh`、`.specify/scripts/create-worktree.sh`、`finish-worktree.sh`、`sync-baseline.sh`、`wait-pr-checks.sh`、`wait-pr-merge.sh`。
  - 3 个文件包含 `dsh-plugin-better-mcp` 专有定制，需在合并 `v0.0.5` 变更时完整保留：
    - `.dsh/skills/real-device-test/SKILL.md`：保留本插件的用例 A1/B1–B3 与 C1–C5 表格及断言描述，仅更新阶段 1/3/4 的命令块与 `--clean` 说明。
    - `.dsh/skills/real-device-test/scripts/browser-test.mjs`：保留本插件的侧栏直达配置页、MCP 增删与对话链路浏览器用例，仅更新 `RDT_GUI_URL` 缺失报错提示中的 `gui-up.sh` 调用路径。
    - `.dsh/skills/real-device-test/scripts/setup-env.sh`：保留本插件定制（`cordis.patch.yml` 不写入 `config.prefix`，且复制 `test-mcp-server.mjs` 至测试 profile 目录），合入 `v0.0.5` 参数解析、`package.json` 校验与直接调用输出提示。
- 本仓库 `.dsh/skills/release/SKILL.md` 与 `docs/development.md` 已在 `specs/039-release-skill-paths` 中对齐，无残留 `bash` 前缀或失效路径。
- 本仓库 `package.json`、`changelogs/` 与历史 `specs/` 属于本插件独立发布与归档资产，保持原样；待发布变更记录在 `CHANGELOG.md` 的 `## Unreleased`。
- 约束核对（`.specify/constitution.md`）：
  - 原则 II：禁止测试仓库或工作流 shell 脚本与静态文案；保留全部现有插件单测、依赖校验与打包测试，并通过脚本 `--help`、`bash -n` 及隔离模拟测试验证脚本行为。
  - 原则 III：特性分支推送与合并前在 `CHANGELOG.md` 的 `## Unreleased` 记录变更。
  - 原则 IV：交付门禁为 `pnpm format && pnpm run full-check`。
  - 原则 V：全部跟踪文件仅使用仓库内相对路径或公开引用，禁止出现本机绝对路径。
  - 原则 VII：轮询脚本单次 Node 解析保持原有克制输出契约。

## Technical Decisions

### Decision 1: 同步范围与定制保留策略

- **Decision**: 将 `dsh-plugin-template` 在 `v0.0.4` 至 `v0.0.5` 之间的 10 个无定制文件（含 6 个脚本的 `100755` 权限位）全量同步，对 `.dsh/skills/real-device-test/SKILL.md`、`scripts/browser-test.mjs` 与 `scripts/setup-env.sh` 实施定点合并以保留 `dsh-plugin-better-mcp` 专有定制，排除模板发版元数据（`package.json` 版本号、`changelogs/CHANGE.0.0.5.md` 与 `specs/`）。
- **Rationale**: 逐文件比对证明上述 10 个文件与 `v0.0.4` 基线完全一致，直接同步零冲突；3 个定制文件的专有逻辑与 `v0.0.5` 变更区块正交，三向合并可无损保留全部插件定制。
- **Alternatives considered**:
  - 整体覆盖 `.dsh/skills/real-device-test/`：会丢失本插件的 MCP 实机测试用例与 `test-mcp-server.mjs` 环境准备定制。
  - 同步改写本仓库历史 `specs/*/quickstart.md` 中的 `bash` 前缀：历史 spec 为已归档过程记录，沿用 `specs/037` 与 `specs/039` 的做法保持原样。

### Decision 2: 实机测试与工作流脚本验证方式

- **Decision**: 遵循宪章原则 II（禁止在 `tests/` 中新增仓库或工作流 shell 脚本测试），通过 `bash -n` 静态语法检查、`git ls-files --stage` 权限位检查、直接以仓库根相对路径执行 `--help`、以及在临时目录使用 mock 环境验证 `gui-down.sh --clean` / `wait-pr-merge.sh` / `create-worktree.sh` 行为边界，最后执行 `pnpm format && pnpm run full-check`。
- **Rationale**: 既满足原则 II 对测试范围的硬约束，又能实测验证本次同步的 CLI 参数、权限位、单次 Node 解析与防误删守卫。
- **Alternatives considered**:
  - 在 `tests/` 新增 vitest 脚本单测：违反宪章原则 II 对禁止测试仓库与工作流 shell 脚本的规定。
