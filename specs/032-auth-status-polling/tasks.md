---
description: "待鉴权图标纯警告色与 10 秒状态轮询实施任务"
---

# Tasks: 待鉴权图标纯警告色与 10 秒状态轮询

**Input**: Design documents from `specs/032-auth-status-polling/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `quickstart.md`

**Tests**: 依据宪章原则 II 同步更新 `tests/client.test.ts`。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行执行
- **[Story]**: 对应用户故事编号
- 每个任务包含明确文件路径

## Phase 1: User Story 1 - 侧栏待鉴权入口显示纯警告色图标 (Priority: P1)

**Goal**: 移除侧栏待鉴权图标的呼吸动画与投影滤镜，保留纯警告色前景色。

**Independent Test**: 运行 `tests/client.test.ts` 的主题样式测试，验证 `.better-mcp-sidebar-action[data-attention='true']` 使用 `--dsw-alias-state-warn-primary` 且不存在 `better-mcp-auth-breath` 与 `drop-shadow`。

- [X] T001 [US1] 更新 `tests/client.test.ts` 中的侧栏待鉴权样式断言，验证纯警告色前景色且不含呼吸动画与投影滤镜
- [X] T002 [US1] 在 `src/client/ui.tsx` 移除 `.better-mcp-sidebar-action[data-attention='true'] svg` 动画、`@keyframes better-mcp-auth-breath` 与对应的 `prefers-reduced-motion` 规则，保留纯警告色前景色

**Checkpoint**: 侧栏待鉴权入口以纯警告色静止显示，样式测试通过

---

## Phase 2: User Story 2 - 面板与侧栏每 10 秒串行轮询状态 (Priority: P1)

**Goal**: 将共享面板与侧栏入口的状态轮询间隔统一调整为 10 秒，保持串行调度与清理语义。

**Independent Test**: 运行 `tests/client.test.ts` 的状态轮询测试，验证 9.999 秒未触发第二次读取、10.000 秒触发第二次读取、慢请求不重叠、失败续排与停止清理。

- [ ] T003 [US2] 更新 `tests/client.test.ts` 中的状态轮询虚拟计时器断言为 10 秒间隔
- [ ] T004 [US2] 在 `src/client/panel.tsx` 将 `STATUS_POLL_INTERVAL_MS` 设为 `10_000`

**Checkpoint**: 10 秒串行状态轮询行为与测试全部通过

---

## Phase 3: 文档同步与质量门禁

**Purpose**: 同步技术文档与变更日志，并通过全量格式、检查与构建验证。

- [ ] T005 [P] 同步更新 `docs/how-it-works.md` 中的侧栏纯警告色与 10 秒串行轮询说明
- [ ] T006 [P] 在 `CHANGELOG.md` 补充本分支变更条目
- [ ] T007 运行 `pnpm format && pnpm full-check` 并验证 `specs/032-auth-status-polling/quickstart.md` 全部检查项通过

---

## Dependencies & Execution Order

- **Phase 1 (US1)** 与 **Phase 2 (US2)** 相互独立，可按顺序实施并在每阶段后独立提交。
- **Phase 3** 依赖 Phase 1 与 Phase 2 完成。

## Implementation Strategy

1. 完成 Phase 1 并在 `tests/client.test.ts` 验证后形成独立提交。
2. 完成 Phase 2 并在 `tests/client.test.ts` 验证后形成独立提交。
3. 完成 Phase 3 文档与全量构建门禁后形成独立提交，随后执行 PR 合并与发版收尾。
