---
description: "Task list for syncing dsh-plugin-template v0.0.4 -> v0.0.5 updates"
---

# Tasks: 同步模板仓库 v0.0.5 更新

**Input**: Design documents from `specs/040-sync-template-v005/`

**Prerequisites**: `plan.md` (required), `spec.md` (required), `research.md`, `quickstart.md`

**Organization**: Tasks are grouped by user story to enable independent implementation and verification of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., `US1`, `US2`, `US3`)
- Include exact file paths in descriptions

## Phase 1: Setup & Foundational

**Purpose**: 确认 worktree 依赖与同步目标文件基线就绪

- [X] T001 在当前 worktree 确认或安装依赖（`pnpm install --frozen-lockfile`），并确认 `dsh-plugin-template` 的 `v0.0.4` 至 `v0.0.5` 变更清单与本插件定制位置

---

## Phase 2: User Story 1 - 直接执行实机测试与发布脚本并保留插件定制 (Priority: P1) 🎯 MVP

**Goal**: 同步实机测试脚本、文档与 `release` 脚本的直接调用与 CLI 简化，补齐相关 `.sh` 可执行位，并完整保留 `dsh-plugin-better-mcp` 专有定制。

**Independent Test**: 按 `specs/040-sync-template-v005/quickstart.md` 检查实机测试与发布 `.sh` 权限为 `100755`、通过 `bash -n` 与 `--help` 校验、验证 `gui-down.sh --clean` 安全边界并核对 3 个定制文件的插件定制保留。

### Implementation for User Story 1

- [ ] T002 [P] [US1] 同步 `.dsh/skills/real-device-test/references/pitfalls.md`（移除 `setup-env.sh` 示例的 `bash` 前缀与位置路径参数） in `.dsh/skills/real-device-test/references/pitfalls.md`
- [ ] T003 [P] [US1] 同步 `.dsh/skills/real-device-test/scripts/gui-up.sh`（支持 `--help` 与缺省 `RDT_PROFILE`，移除内部 `bash` 前缀） in `.dsh/skills/real-device-test/scripts/gui-up.sh`
- [ ] T004 [P] [US1] 同步 `.dsh/skills/real-device-test/scripts/gui-down.sh`（统一 `#!/usr/bin/env bash`，支持 `--help`、`--clean` 与缺省 `RDT_PROFILE`，并更新 Git 权限为 `100755`） in `.dsh/skills/real-device-test/scripts/gui-down.sh`
- [ ] T005 [P] [US1] 补齐 `.dsh/skills/release/scripts/wait-npm-version.sh` 的 Git 可执行权限 `100755` in `.dsh/skills/release/scripts/wait-npm-version.sh`
- [ ] T006 [P] [US1] 三向合并 `.dsh/skills/real-device-test/SKILL.md`（更新阶段 1/3/4 命令块为直接调用并补充 `--clean` 说明，保留 A1/B1–B3 与 C1–C5 用例表） in `.dsh/skills/real-device-test/SKILL.md`
- [ ] T007 [P] [US1] 三向合并 `.dsh/skills/real-device-test/scripts/browser-test.mjs`（更新 `RDT_GUI_URL` 报错提示中的 `gui-up.sh` 调用路径，保留本插件全部浏览器用例） in `.dsh/skills/real-device-test/scripts/browser-test.mjs`
- [ ] T008 [P] [US1] 三向合并 `.dsh/skills/real-device-test/scripts/setup-env.sh`（合入 `#!/usr/bin/env bash`、`--export`/`--profile`/`--help`、缺省当前目录与 `package.json` 校验及直接调用输出提示，保留无 `prefix: rdt` 补丁模板与 `test-mcp-server.mjs` 复制定制） in `.dsh/skills/real-device-test/scripts/setup-env.sh`
- [ ] T009 [US1] 验证 Phase 2 全部脚本通过 `bash -n`、`--help` 直接执行与 `gui-down.sh --clean` 隔离边界检查（依赖 T002–T008） in `.dsh/skills/real-device-test/`

**Checkpoint**: 实机测试与发布脚本已完成直接调用与 CLI 加固同步，并保留全部插件定制。

---

## Phase 3: User Story 2 - 同步 worktree 与 PR 轮询脚本加固 (Priority: P1)

**Goal**: 同步 `.specify/scripts/` 与 `.dsh/skills/release/scripts/wait-ci-run.sh` 的工作流防冲突、长路径重试、单次 Node 解析与 bot 评论过滤加固，并补齐可执行位。

**Independent Test**: 检查 `.specify/scripts/` 与 `.dsh/skills/release/scripts/wait-ci-run.sh` 的 Git 权限均为 `100755`，通过 `bash -n` 语法检查，并用临时 mock 环境抽检 `wait-pr-merge.sh` 初始 `reviewDecision`/bot 过滤与 `create-worktree.sh`/`finish-worktree.sh` 守卫逻辑。

### Implementation for User Story 2

- [ ] T010 [P] [US2] 同步 `.specify/scripts/create-worktree.sh`（推送远程占号分支前校验目标 worktree 目录是否存在） in `.specify/scripts/create-worktree.sh`
- [ ] T011 [P] [US2] 同步 `.specify/scripts/finish-worktree.sh`（校验已注册关联 worktree、启用 `core.longpaths=true`、为 `fs.rmSync` 增加重试并调整 `--merged` 先本地后远程清理顺序） in `.specify/scripts/finish-worktree.sh`
- [ ] T012 [P] [US2] 同步 `.specify/scripts/wait-pr-checks.sh` 并补齐 `100755` 权限（每轮轮询合并为单次 Node 解析） in `.specify/scripts/wait-pr-checks.sh`
- [ ] T013 [P] [US2] 同步 `.specify/scripts/wait-pr-merge.sh` 并补齐 `100755` 权限（单次 Node 解析、记录初始 `reviewDecision` 与过滤 bot 评论） in `.specify/scripts/wait-pr-merge.sh`
- [ ] T014 [P] [US2] 同步 `.dsh/skills/release/scripts/wait-ci-run.sh` 并补齐 `100755` 权限（每轮轮询合并为单次 Node 解析） in `.dsh/skills/release/scripts/wait-ci-run.sh`
- [ ] T015 [P] [US2] 补齐 `.specify/scripts/sync-baseline.sh` 的 Git 可执行权限 `100755` in `.specify/scripts/sync-baseline.sh`
- [ ] T016 [US2] 验证 Phase 3 全部脚本权限、`bash -n` 与 mock 边界行为（依赖 T010–T015） in `.specify/scripts/`

**Checkpoint**: worktree 与 PR/CI 轮询脚本已完成加固同步与验证。

---

## Phase 4: User Story 3 - 维护变更日志并通过质量门禁 (Priority: P2)

**Goal**: 更新 `CHANGELOG.md` 的 `## Unreleased` 并通过全仓质量门禁，同时确保无本机绝对路径或非预期文件改动。

**Independent Test**: 核对 `CHANGELOG.md` 变更记录、`git diff` 范围及 `pnpm format && pnpm run full-check` 退出码为 `0`。

### Implementation for User Story 3

- [ ] T017 [US3] 在 `CHANGELOG.md` 的 `## Unreleased` 下补充本次同步 `dsh-plugin-template` `v0.0.4 → v0.0.5` 的变更记录（`### Changed` 与 `### Fixed`） in `CHANGELOG.md`
- [ ] T018 [US3] 对照 `.specify/constitution.md` 原则 II、III、IV、V、VII 审查全部变更文件及 `specs/040-sync-template-v005/`，并执行 `specs/040-sync-template-v005/quickstart.md` 与 `pnpm format && pnpm run full-check` in `CHANGELOG.md`

---

## Dependencies & Execution Order

- **Phase 1 (`T001`)**: 首先执行，确保依赖与比对基线就绪。
- **Phase 2 (`T002`–`T009`)**: `T002`–`T008` 互不冲突，可并行完成；`T009` 依赖 `T002`–`T008`。
- **Phase 3 (`T010`–`T016`)**: `T010`–`T015` 互不冲突，可并行完成；`T016` 依赖 `T010`–`T015`。
- **Phase 4 (`T017`–`T018`)**: 依赖 Phase 2 与 Phase 3 完成；最后执行全仓审查与 `pnpm format && pnpm run full-check`。

## Implementation Strategy

### MVP Scope

Phase 1 + Phase 2 构成直接执行脚本与实机测试能力同步 MVP；Phase 3 补齐 worktree 与轮询脚本加固；Phase 4 完成变更日志与全仓交付门禁验证。
