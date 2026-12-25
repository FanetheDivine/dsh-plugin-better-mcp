# Feature Specification: 同步模板仓库 v0.0.5 更新

**Feature Branch**: `chore/040-sync-template-v005`

**Created**: 2026-12-25

**Status**: Approved

**Input**: User description: "将 dsh-plugin-template 的 0.5 版本更新（0.0.4 → 0.0.5 的变更）同步到当前插件仓库 dsh-plugin-better-mcp（沿用之前同步模板提交 e3f9322 时的做法），保留本插件自己的定制。"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 直接执行实机测试与发布脚本并保留插件定制 (Priority: P1)

开发者与维护者在仓库根目录运行实机测试或发布流程时，无需加 `bash` 前缀即可直接执行 `.dsh/skills/` 与 `.specify/scripts/` 下的全部脚本；`setup-env.sh` 默认定位当前仓库并支持 `--profile`，`gui-up.sh` 与 `gui-down.sh` 默认读取 `RDT_PROFILE`，`gui-down.sh --clean` 校验隔离不变量后清理临时目录，同时完整保留本插件的实机测试用例与 `test-mcp-server.mjs` 环境准备定制。

**Why this priority**: 直接脚本执行与参数简化直接降低实机测试和日常开发操作成本，且必须避免覆盖 `dsh-plugin-better-mcp` 特有的 MCP 实机用例与补丁配置。

**Independent Test**: 验证 `.dsh/skills/` 与 `.specify/scripts/` 下全部 `.sh` 文件在 Git 索引中的权限为 `100755` 且通过 `bash -n` 语法检查，直接执行 `setup-env.sh --help`、`gui-up.sh --help` 与 `gui-down.sh --help` 正常退出，并核对 `SKILL.md`、`browser-test.mjs` 与 `setup-env.sh` 保留本插件定制。

**Acceptance Scenarios**:

1. **Given** 仓库根目录下的 `.dsh/skills/real-device-test/scripts/` 与 `.dsh/skills/release/scripts/` 脚本，**When** 直接以路径执行 `--help` 且检查 Git 文件模式，**Then** 全部 `.sh` 文件具备 `100755` 可执行权限，`setup-env.sh`、`gui-up.sh`、`gui-down.sh` 均使用 `#!/usr/bin/env bash` 并正常输出用法帮助。 `[Unit: N/A — 工作流脚本权限与 CLI 帮助校验]`
2. **Given** 本插件在 `.dsh/skills/real-device-test/SKILL.md`、`scripts/browser-test.mjs` 与 `scripts/setup-env.sh` 中的专有定制，**When** 完成 `v0.0.5` 同步，**Then** `SKILL.md` 保留本插件 A1/B1–B3 与 C1–C5 实机用例定义，`browser-test.mjs` 保留本插件浏览器测试流程并更新 `gui-up.sh` 提示路径，`setup-env.sh` 在 `cordis.patch.yml` 保持无 `prefix: rdt` 写入且继续复制 `test-mcp-server.mjs`。 `[Unit: N/A — 定制保留与结构比对校验]`
3. **Given** `.dsh/skills/real-device-test/references/pitfalls.md` 与 `SKILL.md` 的命令行示例，**When** 开发者按文档直接复制命令执行，**Then** `setup-env.sh --export`、`gui-up.sh` 与 `gui-down.sh --clean` 示例均采用仓库根相对路径直接调用且不带 `bash` 前缀。 `[Unit: N/A — 文档命令契约校验]`

---

### User Story 2 - 同步 worktree 与 PR 轮询脚本加固 (Priority: P1)

维护者使用 Spec Kit 工作流脚本创建 worktree、清理已合并分支或等待 PR 检查与合并时，脚本能提前拦截目录冲突、验证关联 worktree 身份、应对 Windows 长路径与瞬时文件锁，并在单次 Node 解析中准确处理 PR 初始评审状态与 bot 评论。

**Why this priority**: worktree 与 PR 轮询脚本直接影响特性分支交付稳定性，Windows 下的长路径回退重试与远程占号防孤儿分支可消除已知阻塞。

**Independent Test**: 检查 `.specify/scripts/` 下 `create-worktree.sh`、`finish-worktree.sh`、`wait-pr-checks.sh`、`wait-pr-merge.sh`、`sync-baseline.sh` 与 `.dsh/skills/release/scripts/wait-ci-run.sh` 通过 `bash -n` 语法检查，并通过脚本行为抽检与全仓 `full-check` 验证。

**Acceptance Scenarios**:

1. **Given** `.specify/scripts/create-worktree.sh`，**When** 目标 `worktrees/<NNN>-<slug>` 目录已存在，**Then** 脚本在推送远程占号分支前中止并报错，避免产生远程孤儿占号分支。 `[Unit: N/A — 工作流脚本边界校验]`
2. **Given** `.specify/scripts/finish-worktree.sh`，**When** 传入未注册路径或以 `--merged` 模式在 Windows 环境清理 worktree，**Then** 脚本拒绝未注册路径，使用 `core.longpaths=true` 与带重试的 `node:fs` `rmSync` 回退清理本地 worktree 与分支后再删远程分支（远程删除失败时记录 `WARNINGS` 并以退出码 `5` 结束）。 `[Unit: N/A — 工作流脚本边界校验]`
3. **Given** `.specify/scripts/wait-pr-merge.sh`、`wait-pr-checks.sh` 与 `.dsh/skills/release/scripts/wait-ci-run.sh`，**When** 执行轮询解析与状态判断，**Then** 每轮仅启动一次 Node 进程，且 `wait-pr-merge.sh` 在初始即为 `CHANGES_REQUESTED` 时不误判新反馈并过滤 bot 评论。 `[Unit: N/A — 轮询脚本行为校验]`

---

### User Story 3 - 维护变更日志并通过质量门禁 (Priority: P2)

维护者在同步模板更新后检查 `CHANGELOG.md` 与仓库交付门禁，确认待发布变更清晰记录且所有插件代码与打包校验保持通过。

**Why this priority**: 遵守宪章原则 III 与原则 IV，确保分支具备可追溯的发布记录并通过 CI 同等门禁。

**Independent Test**: 核对 `CHANGELOG.md` 的 `## Unreleased` 记录本次模板同步摘要，执行 `pnpm format && pnpm run full-check` 退出码为 `0`。

**Acceptance Scenarios**:

1. **Given** `CHANGELOG.md` 当前的 `## Unreleased` 节，**When** 完成同步，**Then** 新增条目准确概括从 `dsh-plugin-template` `v0.0.4` 至 `v0.0.5` 同步的脚本直接调用、实机 CLI 简化与 worktree/轮询加固变更，同时保持历史归档 `changelogs/` 与历史 `specs/` 原样。 `[Unit: N/A — 变更日志一致性核对]`
2. **Given** 同步完成后的整个仓库，**When** 执行 `pnpm format && pnpm run full-check`，**Then** 退出码为 `0`。 `[Unit: N/A — 仓库交付门禁校验]`

### Edge Cases

- 本插件专有文件与字段（`package.json` 版本号与依赖、`src/`、`tests/`、`docs/`、历史 `specs/`、`changelogs/`）保持不变。
- `dsh-plugin-template` 的 `specs/041-*`、`specs/042-*`、`changelogs/CHANGE.0.0.5.md` 与模板自身 `package.json` 版本号升级不在同步范围内。
- `gui-down.sh --clean` 在拒绝删除根目录、用户主目录、`~/.dsh`、仓库目录及与当前目录重叠路径的前提下清理 `RDT_RUN_ROOT`。
- 所有提交文件不得包含本机绝对路径（遵循宪章原则 V）。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `.dsh/skills/real-device-test/references/pitfalls.md`、`.dsh/skills/real-device-test/scripts/gui-down.sh`、`.dsh/skills/real-device-test/scripts/gui-up.sh`、`.dsh/skills/release/scripts/wait-ci-run.sh`、`.specify/scripts/create-worktree.sh`、`.specify/scripts/finish-worktree.sh`、`.specify/scripts/wait-pr-checks.sh` 与 `.specify/scripts/wait-pr-merge.sh` MUST 同步至 `dsh-plugin-template` `v0.0.5` 版本。
- **FR-002**: `.dsh/skills/` 与 `.specify/scripts/` 下全部 `.sh` 脚本在 Git 索引中的文件模式 MUST 为 `100755`（补齐 `gui-down.sh`、`wait-ci-run.sh`、`wait-npm-version.sh`、`sync-baseline.sh`、`wait-pr-checks.sh` 与 `wait-pr-merge.sh` 的可执行位）。
- **FR-003**: `.dsh/skills/real-device-test/SKILL.md` MUST 合入 `v0.0.5` 的直接脚本调用命令块（`setup-env.sh --export`、`gui-up.sh`、`gui-down.sh --clean`）与 `--clean` 说明，同时保留本插件的 A1/B1–B3 与 C1–C5 用例定义。
- **FR-004**: `.dsh/skills/real-device-test/scripts/browser-test.mjs` MUST 将 `RDT_GUI_URL` 缺失报错中的调用提示更新为 `.dsh/skills/real-device-test/scripts/gui-up.sh <profile名>`，同时保留本插件全部浏览器用例。
- **FR-005**: `.dsh/skills/real-device-test/scripts/setup-env.sh` MUST 合入 `v0.0.5` 的 `#!/usr/bin/env bash`、`--export` / `--profile` / `--help` 参数解析、缺省当前工作目录与 `package.json` 校验及直接脚本调用输出，同时保留本插件不写入 `config.prefix` 与复制 `test-mcp-server.mjs` 的定制。
- **FR-006**: `CHANGELOG.md` MUST 在 `## Unreleased` 补充本次同步 `dsh-plugin-template` `v0.0.4 → v0.0.5` 的变更记录，并保持历史归档文件与本插件核心代码不变。
- **FR-007**: 全部变更 MUST 遵守 `.specify/constitution.md` 原则 II–V 与 VII，并通过 `bash -n`、`--help` 校验及 `pnpm format && pnpm run full-check`。

### Key Entities

- **模板直接同步脚本与文档**：`v0.0.4` 基线与上游一致的 10 个文件（6 个脚本权限同步、8 个内容同步）。
- **带插件定制的三向合并文件**：`.dsh/skills/real-device-test/SKILL.md`、`scripts/browser-test.mjs` 与 `scripts/setup-env.sh`。
- **发布变更日志**：`CHANGELOG.md` 的 `## Unreleased`。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `.dsh/skills/` 与 `.specify/scripts/` 下全部 14 个 `.sh` 文件在 `git ls-files --stage` 中均为 `100755`，且全部通过 `bash -n` 语法检查。
- **SC-002**: `setup-env.sh --help`、`gui-up.sh --help`、`gui-down.sh --help`、`wait-ci-run.sh --help` 与 `wait-npm-version.sh --help` 在仓库根目录直接执行均返回退出码 `0`。
- **SC-003**: 10 个无定制文件与 `dsh-plugin-template@v0.0.5` 完全一致；3 个定制文件仅包含预期定制差异与 `v0.0.5` 上游改进。
- **SC-004**: `CHANGELOG.md` 已记录本次同步，且 `pnpm format && pnpm run full-check` 退出码为 `0`。

## Assumptions

- 本次同步源为 `dsh-plugin-template` 的 `v0.0.4` 至 `v0.0.5` 变更（对应上游 PR #40 与 PR #41），不包含上游 `package.json` 版本号升级、`changelogs/CHANGE.0.0.5.md` 与 `specs/` 目录。
- 本仓库历史已归档的 `specs/*` 与 `changelogs/*` 保持原样，不做溯及改写。
- 原则 II 禁止在 `tests/` 中新增针对仓库/工作流 shell 脚本的测试，因此脚本行为通过直接命令校验与 `bash -n` 验证，不修改 `tests/`。
