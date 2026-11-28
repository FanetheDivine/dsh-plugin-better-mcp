# Tasks: 按 pre-step 注入 active MCP instructions

**Input**: Design documents from `specs/028-mcp-instruction-prestep/`

**Prerequisites**: plan.md, spec.md

## Phase 1: 实现与验证

**Purpose**: 完成唯一变更：拦截共享服务器 instructions 注入，改为 pre-step 按需投递。

- [x] T001 在 `src/constants.ts` 增加 instructions 来源标识，在 `src/types.ts` 增加 source 类型与模块声明。
- [x] T002 新增 `src/instructions.ts`：装配时捕获并移除共享服务器 `mcp:<name>` section，注册 `better-mcp-instruction` 投影。
- [x] T003 在 `src/instructions.ts` 实现 `messagesFor(agent)`：按 active、可见性摘要与队列去重生成 instructions 消息。
- [x] T004 在 `src/index.ts` 接入 `InstructionRuntime.start/assemble/dispose`，并在 `agent/pre-step` 合并 instructions 消息。
- [x] T005 新增 `tests/instructions.test.ts`，覆盖捕获/移除、inactive 不注入、active 注入、重复跳过、压缩补注入、空 instructions 与外部 section。
- [x] T006 更新 `README.md`、`docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md`。
- [x] T007 运行 `pnpm format && pnpm check`，构建 `dist`。
- [x] T008 在独立 profile 做真实宿主验证，写入 `specs/028-mcp-instruction-prestep/real-device-report.md`。
- [x] T009 提交阶段 commit。

**Checkpoint**: 全部任务完成后再上报。