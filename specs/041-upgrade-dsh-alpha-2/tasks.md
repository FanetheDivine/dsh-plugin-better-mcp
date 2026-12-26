---

description: "Task list for DSH 0.4.0-alpha.2 upgrade and compatibility fix"
---

# Tasks: 升级 DSH 宿主版本至 0.4.0-alpha.2

**Input**: Design documents from `/specs/041-upgrade-dsh-alpha-2/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `quickstart.md`

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2)
- Include exact file paths in descriptions

---

## Phase 1: Setup

**Purpose**: 确认当前 `0.4.0-alpha.1` 基线测试与目标包在 npm registry 的可用版本

- [X] T001 确认基线环境并核对 `@deepseek-ai/dsh-*@0.4.0-alpha.2` 与 `@deepseek-ai/cordis@4.2.2-alpha.4` 可用状态（`package.json`）

---

## Phase 2: User Story 1 - 宿主依赖对齐 0.4.0-alpha.2 (Priority: P1) 🎯 MVP

**Goal**: 将插件开发依赖、锁文件与排除列表完整升级到 DSH `0.4.0-alpha.2`，确保类型检查、构建与依赖校验全部通过

**Independent Test**: 运行 `pnpm peers check`、`pnpm dedupe --check` 与 `pnpm test:code -- tests/dependency-versions.test.ts` 全部通过

### Tests for User Story 1

- [X] T002 [US1] 核对并在必要时更新 `tests/dependency-versions.test.ts` 以验证 `0.4.0-alpha.2` 目标版本锁定与 `minimumReleaseAgeExclude` 一致性

### Implementation for User Story 1

- [X] T003 [US1] 更新 `package.json` 中全部 `@deepseek-ai/dsh-*` 至 `0.4.0-alpha.2`、`@deepseek-ai/cordis` 至 `~4.2.2-alpha.4`、`@deepseek-ai/cordis-plugin-loader` 至 `~1.2.2-alpha.4`、`@deepseek-ai/schemastery` 至 `~3.20.2-alpha.4`
- [X] T004 [US1] 更新 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 并运行 `pnpm install` 重建 `pnpm-lock.yaml`，随后用 `pnpm peers check` 与 `pnpm dedupe --check` 校验传递依赖唯一性

**Checkpoint**: `package.json`、`pnpm-workspace.yaml` 与 `pnpm-lock.yaml` 对齐 `0.4.0-alpha.2`，`tests/dependency-versions.test.ts` 与 `pnpm typecheck` 通过

---

## Phase 3: User Story 2 - 修复中途 fork 子代理的工作区 MCP 可见性与代理同步 (Priority: P1)

**Goal**: 确保父会话激活工作区 MCP 服务器并在同轮中途 `fork` 子代理时，子代理不误继承未持有的工作区 `active` 状态，并在后续 `mcp_manage` 激活时正确注册代理工具；共享服务器继续继承同轮可见性

**Independent Test**: 在 `tests/visibility.test.ts` 中运行新增的 `fork` 子代理工作区隔离与共享继承单元测试并全部通过

### Tests for User Story 2

- [X] T005 [US2] 在 `tests/visibility.test.ts` 先行编写失败单测：覆盖中途 `fork` 子代理继承含工作区 `active` 目录时的 `overridesOf`/`isActive`/`catalogFor` 归一化行为、子代理随后通过 `mcp_manage` 激活工作区服务器时的代理工具注册、以及共享服务器同轮继承可见性

### Implementation for User Story 2

- [X] T006 [US2] 按 `specs/041-upgrade-dsh-alpha-2/data-model.md` 的状态归一规则修改 `src/visibility.ts` 中 `VisibilityRuntime.overridesOf`（依据 `CatalogState.overrides`、`CatalogState.turnEndSeq` 与 `WorkspacePool` `activeAgents` 引用判定工作区 `active` 状态）及 `VisibilityRuntime.setActive`（工作区服务器激活时确保执行 `this.sync(agent)`）

**Checkpoint**: `tests/visibility.test.ts` 新增边界测试与既有全部单测在 `pnpm test:code` 中通过

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: 文档同步、全量质量门禁与 `0.4.0-alpha.2` 隔离实机端到端验证

- [X] T007 [P] 更新 `docs/known-risks.md` 的宿主固定版本说明与 `docs/how-it-works.md` 的工作区可见性归属说明
- [X] T008 [P] 在 `CHANGELOG.md` 的 `## Unreleased` 增加 DSH `0.4.0-alpha.2` 升级与 `fork` 子代理工作区兼容性修复条目
- [X] T009 审查全量测试与脚本合规性并运行 `pnpm format && pnpm run full-check` 确认零错误通过
- [X] T010 按 `.dsh/skills/real-device-test/SKILL.md` 与 `specs/041-upgrade-dsh-alpha-2/quickstart.md` 在隔离 `@deepseek-ai/dsh@0.4.0-alpha.2` 环境完成后端（A1、B1–B3）与前端（C1–C5）实机测试并清理隔离目录

---

## Dependencies & Execution Order

- **Phase 1 (Setup)** → **Phase 2 (US1)**: 必须先升级依赖至 `0.4.0-alpha.2` 再开展全量类型与实机验证。
- **Phase 3 (US2)**: 代码逻辑仅依赖 `src/visibility.ts` 与 `tests/visibility.test.ts`，在 Phase 2 完成依赖升级后实施并验证。
- **Phase 4 (Polish)**: 文档更新（T007、T008）可并行执行，随后依次运行 `full-check`（T009）与隔离实机测试（T010）。
