---

description: "Task list for upgrading DSH dependencies to 0.3.0-rc.1"
---

# Tasks: 升级 DSH 依赖至 0.3.0-rc.1

**Input**: Design documents from `specs/030-upgrade-dsh-deps/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `quickstart.md`

**Organization**: Tasks are grouped by phase. Per `AGENTS.md`, each phase corresponds to one commit.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2)
- Include exact file paths in descriptions

## Phase 1: User Story 1 - 对齐最新 DSH 宿主版本 (Priority: P1) 🎯 MVP

**Goal**: 将全部 `@deepseek-ai/dsh-*`、配套 `@deepseek-ai/*`、React 19 依赖与 `pnpm-workspace.yaml` 放行清单对齐至 `0.3.0-rc.1` 并完成安装。

**Independent Test**: `pnpm install` 退出码为 0，且 `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml` 中的版本与 `@deepseek-ai/dsh@0.3.0-rc.1` 一致。

- [X] T001 [P] [US1] 升级全部 `@deepseek-ai/dsh-*`（`0.3.0-rc.1`）、`cordis`/`cordis-plugin-loader`/`schemastery` 及 React 19（`react`、`react-dom`、`@types/react`、`@types/react-dom`）版本 in `package.json`
- [X] T002 [P] [US1] 更新 `minimumReleaseAgeExclude` 列表至 `0.3.0-rc.1` in `pnpm-workspace.yaml`
- [X] T003 [US1] 运行 `pnpm install` 更新锁定文件 in `pnpm-lock.yaml`

**Checkpoint**: 依赖声明、工作区豁免与锁定文件对齐 `0.3.0-rc.1`。本阶段对应 Commit 1。

---

## Phase 2: User Story 2 - 适配新版宿主接口变更 (Priority: P2)

**Goal**: 适配 `0.3.0-rc.1` 的 `ctx.tools` 注册表接口、React 19 类型与 `/client` 导入规范，并同步更新单元测试与全量校验。

**Independent Test**: `pnpm format && pnpm run full-check`（含 `typecheck`、`lint`、`test:code`、`build`、`test:dist`）全部通过，退出码为 0。

- [X] T004 [P] [US2] 迁移 `ctx.tools.schemas()` 至安全读取 `ctx.tools.getAll()` 并处理 `ToolRegistryUnavailableError` in `src/visibility.ts`
- [X] T005 [P] [US2] 迁移 `ctx.tools.definitions()` 至安全读取 `ctx.tools.getAll()` 并处理 `ToolRegistryUnavailableError` in `src/workspace-proxy.ts`
- [X] T006 [P] [US2] 更新客户端 React 19 类型（`React.JSX.Element` 等）与 `@deepseek-ai/dsh-client-ui-slots/client` 导入 in `src/client/index.tsx`, `src/client/panel.tsx`, `src/client/server-form.tsx`, `src/client/ui.tsx`, `src/client/locales.ts`
- [X] T007 [US2] 更新工具注册表测试模拟与 `/client` 导入以匹配 `ctx.tools.getAll()`/`get()` 与 `ToolRegistryUnavailableError` 行为 in `tests/helpers.ts`, `tests/visibility.test.ts`, `tests/workspace-proxy.test.ts`, `tests/client.test.ts`
- [X] T008 [US2] 运行 `pnpm format && pnpm run full-check` 验证类型、lint、源码测试、构建与产物测试

**Checkpoint**: 全部代码、测试与构建产物适配 `0.3.0-rc.1` 并通过 `full-check`。本阶段对应 Commit 2。

---

## Phase 3: Polish, Docs & Real-Device Verification

**Goal**: 同步实机测试脚本、开发者文档与 `CHANGELOG.md`，执行基于 `0.3.0-rc.1` 的实机测试并记录报告，完成质量门禁与清理。

**Independent Test**: `real-device-test` 后端与浏览器用例在 `0.3.0-rc.1` 上全部通过，且 `pnpm format && pnpm run full-check` 通过。

- [ ] T009 [P] 更新实机测试脚本中移除的 `ctx.tools.schemas()` 为 `getAll()` in `.dsh/skills/real-device-test/scripts/mcp-cases.mjs`, `.dsh/skills/real-device-test/scripts/visibility-cases.mjs`
- [ ] T010 [P] 更新版本相关开发者文档与更新记录 in `docs/host-service-dependencies.md`, `docs/known-risks.md`, `docs/development.md`, `CHANGELOG.md`
- [ ] T011 运行 `pnpm format && pnpm run full-check` 确保更新后构建产物最新
- [ ] T012 执行 `real-device-test`（`setup-env.sh`、`mcp-cases.mjs`、`run-test.mjs`、`gui-up.sh`、`mcp-browser-cases.mjs`）并将实机结果写入 `specs/030-upgrade-dsh-deps/real-device-report.md`，清理临时 profile 与 `/tmp/dsh-check`

**Checkpoint**: 实机测试通过、文档同步完成且工作区干净。本阶段对应 Commit 3。

---

## Dependencies & Execution Order

- **Phase 1 (US1)** → **Phase 2 (US2)** → **Phase 3 (Polish & Real-Device Verification)**
- Phase 1 内 T001 与 T002 可并行，完成后运行 T003。
- Phase 2 内 T004、T005、T006 可并行，完成后执行 T007、T008。
- Phase 3 内 T009、T010 可并行，完成后执行 T011、T012。
