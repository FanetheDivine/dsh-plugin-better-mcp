---

description: "Tasks for upgrading DSH host to 0.4.0-alpha.1 and migrating to bundle config"
---

# Tasks: 升级 DSH 宿主到 0.4.0-alpha.1 并改用正规配置槽位写法

**Input**: Design documents from `specs/038-upgrade-dsh-0-4-0/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `contracts/ui.md`, `quickstart.md`

**Organization**: 按 User Story 分阶段实施，每个实施阶段完成后独立验证并提交一次 commit（包含对应任务的 `[X]` 勾选）。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行（不同文件、无前置阻塞）
- **[Story]**: 所属 User Story（`US1`、`US2`、`US3`）

---

## Phase 1: Setup

**Purpose**: 核对当前工作树与隔离环境前置条件。

- [X] T001 核对 `package.json`、`pnpm-workspace.yaml` 与 `.dsh/skills/real-device-test/scripts/` 当前状态

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 对齐并锁定 `@deepseek-ai/dsh@0.4.0-alpha.1` 依赖基线（为后续编译、类型检查与同版本实机安装提供前提）。

*(本特性将依赖升级作为 US1 独立交付，无额外阻塞基础设施阶段。)*

---

## Phase 3: User Story 1 - 宿主依赖升级到最新 DSH 0.4.0-alpha.1 (Priority: P1) 🎯 MVP

**Goal**: 将全部 `@deepseek-ai/dsh-*` 与 vendored 子包升级对齐到 `0.4.0-alpha.1`，确保锁文件唯一且通过 `dependency-versions` 与全量构建校验。

**Independent Test**: 运行 `pnpm peers check`、`pnpm dedupe --check` 与 `pnpm format && pnpm run full-check` 均以退出码 0 通过。

### Tests for User Story 1

> **NOTE**: 确认 `tests/dependency-versions.test.ts` 已在仓库中定义版本对齐与 `minimumReleaseAgeExclude` 校验规则，先更新版本后如实暴露锁文件与排除列表缺口，再完成同步。

- [X] T002 [US1] 核对 `tests/dependency-versions.test.ts` 与 `tests/package-pack.test.ts` 的校验边界在 `0.4.0-alpha.1` 下的适用性

### Implementation for User Story 1

- [X] T003 [US1] 更新 `package.json` 中全部 `@deepseek-ai/dsh-*` `devDependencies` 至 `0.4.0-alpha.1`，并将 `@deepseek-ai/cordis`、`@deepseek-ai/cordis-plugin-loader`、`@deepseek-ai/schemastery` 分别更新为 `~4.2.2-alpha.3`、`~1.2.2-alpha.3`、`~3.20.2-alpha.3`
- [X] T004 [US1] 更新 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 并运行 `pnpm install` 刷新 `pnpm-lock.yaml`，保证全部 `@deepseek-ai/*` 锁文件条目唯一且列入排除列表
- [X] T005 [US1] 运行 `pnpm peers check`、`pnpm dedupe --check`、`pnpm run test:code -- tests/dependency-versions.test.ts` 与 `pnpm format && pnpm run full-check`

**Checkpoint**: `0.4.0-alpha.1` 依赖对齐完成，构建、类型、单测与打包回归全部通过。

---

## Phase 4: User Story 2 - 使用公开配置槽位与导航契约打开 MCP 面板 (Priority: P1)

**Goal**: 改用 `plugins.bundle.config` 注册面板并以 `ctx.pluginNavigation.openBundle` 实现导航，移除对 `main` 槽位私有 `store` 的访问和冗余代码。

**Independent Test**: 单测验证 `openPluginConfig` 仅调用 `ctx.pluginNavigation.openBundle`，全量检查通过且隔离浏览器中点击侧栏入口直达组合包设置面板。

### Tests for User Story 2

> **NOTE**: 依据宪章原则 II，`openPluginConfig` 为单行导航透传调用，不编写测 mock 自身的假胶水单测；改为在 TS 槽位类型检查与隔离实机浏览器端到端用例中验证。

- [X] T006 [US2] 核对 `tests/client.test.ts` 与宪章原则 II 一致，确认 `plugins.bundle.config` 与 `openPluginConfig` 通过类型检查及实机浏览器用例验证

### Implementation for User Story 2

- [X] T007 [US2] 修改 `src/client/index.tsx`：移除 `ROW_KEY`、`view === 'summary'` 与 `ctx.slots.entries('main' as never)`，改用 `plugins.bundle.config`（key `PACKAGE_NAME`）与 `ctx.pluginNavigation.openBundle(PACKAGE_NAME)`
- [X] T008 [P] [US2] 清理 `src/client/locales.ts` 中未用的 `summary` 键（同步更新 `zh` 与 `en`）
- [X] T009 [P] [US2] 清理 `src/client/ui.tsx` 中未用的 `.better-mcp-summary` CSS 规则
- [X] T010 [US2] 运行 `pnpm format && pnpm run full-check` 验证客户端迁移编译与 `tests/client.test.ts` 全通

**Checkpoint**: 客户端已完全迁至公开配置槽位与导航 API，单元测试与产物检查全通。

---

## Phase 5: User Story 3 - 隔离实机端到端验证 DSH 0.4.0-alpha.1 兼容与核心链路 (Priority: P1)

**Goal**: 在四重隔离的 `@deepseek-ai/dsh@0.4.0-alpha.1` 真实宿主环境中完成后端装载、配置热更新、`mcp_manage` 懒加载与 Playwright 浏览器交互全流程验证。

**Independent Test**: 运行 `setup-env.sh` → `run-test.mjs` → `gui-up.sh` → `browser-test.mjs` → `gui-down.sh`，所有后端与浏览器用例全 `PASS` 且控制台零报错。

### Tests & Scripts for User Story 3

- [X] T011 [P] [US3] 更新 `.dsh/skills/real-device-test/scripts/setup-env.sh`：移除模板 `prefix: rdt` 配置项，保留四重隔离校验与 `0.4.0-alpha.1` 宿主安装
- [X] T012 [P] [US3] 更新 `.dsh/skills/real-device-test/scripts/mock-provider.mjs`：适配 `better-mcp` 实机场景（识别 `MCP_CASE:` 标记并驱动 `mcp_manage` 与 mock MCP 工具调用）
- [X] T013 [P] [US3] 更新 `.dsh/skills/real-device-test/scripts/run-test.mjs`：覆盖 A1 隔离装载与 `0.4.0-alpha.1` 对齐、B1 `servers` 热更新挂载与工具声明、B2 `mcp_manage` 懒加载可见性与 Turn 结束重置、B3 非法配置键拒绝与恢复
- [X] T014 [P] [US3] 更新 `.dsh/skills/real-device-test/scripts/browser-test.mjs`：覆盖 C1 插件页激活状态、C2 侧栏 MCP 按钮直达 `plugins.bundle.config` 面板、C3 面板增改删服务器写回 `cordis.patch.yml`、C4 会话发送 `MCP_CASE` 验证面板与对话联动、C5 控制台/页面零报错
- [X] T015 [P] [US3] 更新 `.dsh/skills/real-device-test/SKILL.md` 中的阶段 2/3 用例说明表格以匹配 `better-mcp` 实际用例

### Execution & Verification for User Story 3

- [X] T016 [US3] 执行隔离实机测试全流程（`setup-env.sh`、`run-test.mjs`、`gui-up.sh`、`browser-test.mjs`、`gui-down.sh`），记录结果并清理 `$RDT_RUN_ROOT`

**Checkpoint**: 在隔离真实 `@deepseek-ai/dsh@0.4.0-alpha.1` 中完成前后端全链路实机验收。

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: 同步技术文档、审查测试合规性并完成交付前全量门禁。

- [X] T017 [P] 更新 `docs/how-it-works.md` 与 `docs/known-risks.md`（同步宿主版本说明、`plugins.bundle.config` 与 `openBundle` 描述，遵守写作规范与单归属原则）
- [X] T018 对照 `.specify/constitution.md` 原则 II 审查全部新增/修改测试，随后运行 `pnpm format && pnpm run full-check`、`pnpm peers check` 与 `pnpm dedupe --check`

---

## Dependencies & Execution Order

- **Phase 1 (Setup)** → **Phase 3 (US1)** → **Phase 4 (US2)** → **Phase 5 (US3)** → **Phase 6 (Polish)**
- `US1` 必须在 `US2`/`US3` 前完成，使类型检查针对 `0.4.0-alpha.1` 且实机脚本自动拉取 `@deepseek-ai/dsh@0.4.0-alpha.1`。
- `US3` 的脚本更新任务 `T011`–`T015` 互不冲突，可并行完成。
- 全部代码与实机脚本变更完成后，进入 `Phase 6` 文档同步与最终全量门禁校验。

## Implementation Strategy

1. 先升级依赖并锁文件去重对齐（US1），确保类型检查与构建基于真实 `0.4.0-alpha.1`。
2. 按测试先行方式迁移 `plugins.bundle.config` 与 `openPluginConfig`（US2）。
3. 适配隔离实机脚本并运行真实 `@deepseek-ai/dsh@0.4.0-alpha.1` 后端与浏览器验证（US3）。
4. 同步文档并通过最终门禁（Polish）。
