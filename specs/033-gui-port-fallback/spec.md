# Feature Specification: GUI 端口占用时的系统分配回退

**Feature Branch**: `fix/033-gui-port-fallback`

**Created**: 2026-12-18

**Status**: Waived

**变更类别**: 模板变更

**Input**: User description: "同步 dsh-plugin-template 提交 f7572fb 关于真机测试的变更到本仓库：期望端口被占用时改由系统选择空闲端口并保持占用进程运行，实际端口以导出的 RDT_GUI_PORT 为准。自行推进并合并 PR。"

## Open Decisions

- 无待确认决策。

## Clarifications

### Session 2026-12-18

- [D-001] Q: 指定端口与系统分配的优先级？ -> A: 指定端口空闲时优先使用，仅在指定端口被占用时回退系统分配。
- [D-002] Q: 端口被占用时如何处置占用进程？ -> A: 保持占用进程运行，GUI 使用系统分配的空闲端口启动。
- [D-003] Q: 实际端口如何传递给后续步骤？ -> A: 脚本将实际端口导出为 `RDT_GUI_PORT`，并据此生成 `RDT_GUI_URL`。
- [D-004] Q: 本仓库专有实机测试文档如何适配？ -> A: 保留 `SKILL.md` 中的 MCP 用例与迭代章节，同步更新端口与 `RDT_GUI_PORT` 说明；同步更新 `references/pitfalls.md` 中对应的端口冲突条目；在 `docs/development.md` 测试表登记 `tests/gui-up.test.ts`。
- [D-005] Q: 评审与决策如何确认？ -> A: 用户要求自行推进并合并 PR，按模板方案执行并记录为 `Waived`。

## Review Record

- 2026-12-18 | Decision: Waived | Scope: current full document | Open items: none | Risks: 同端口遗留 GUI 进程会保留在后台，需在清理阶段按导出的 `RDT_GUI_PORT` 定位本轮 GUI 进程；旧版宿主日志无访问地址且以 `--port 0` 启动时脚本失败并提示查看日志

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 端口占用时 GUI 仍能启动 (Priority: P1)

测试者执行 `gui-up.sh` 启动 GUI 时，目标端口已被其他进程占用。脚本保留占用进程，由系统为 GUI 分配空闲端口，并将实际端口与访问地址导出给后续浏览器测试与清理步骤。

**Why this priority**: 保留占用进程可避免误杀无关服务，系统分配空闲端口支持多轮与并行实机测试稳定启动。

**Independent Test**: 先占用目标端口，再运行 `gui-up.sh`，确认占用进程存活、GUI 启动并可通过导出的地址访问。

**Acceptance Scenarios**:

1. **Given** 目标端口空闲，**When** 运行 `gui-up.sh <profile名> <端口>`，**Then** GUI 监听该端口。
2. **Given** 目标端口已被其他进程监听，**When** 运行 `gui-up.sh <profile名> <端口>`，**Then** 占用进程保持运行，GUI 监听系统分配的空闲端口。
3. **Given** GUI 已启动，**When** 脚本输出环境变量，**Then** `RDT_GUI_PORT` 为实际端口，`RDT_GUI_URL` 与之一致。

### Edge Cases

- 命令行未指定端口时，先按 `RDT_GUI_PORT`，再按默认端口 `3210` 取值。
- 宿主日志缺少实际端口或 token 时，脚本以非零状态退出并提示查看 `gui-run.log`。
- 同端口上一次测试遗留的 GUI 进程保持运行，清理步骤依据 `RDT_GUI_PORT` 定位本轮 GUI 的进程号。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `gui-up.sh` MUST 按命令行端口参数、`RDT_GUI_PORT`、默认端口 `3210` 的顺序确定期望端口。
- **FR-002**: 期望端口空闲时，`gui-up.sh` MUST 让 GUI 监听该端口。
- **FR-003**: 期望端口被占用时，`gui-up.sh` MUST 让 GUI 监听系统分配的空闲端口，并保持占用进程运行。
- **FR-004**: `gui-up.sh` MUST 将实际监听端口导出为 `RDT_GUI_PORT`，并保证 `RDT_GUI_URL` 使用实际端口。
- **FR-005**: 宿主日志无法确定实际端口或 token 时，`gui-up.sh` MUST 以非零退出码失败并提示日志位置。
- **FR-006**: `real-device-test` skill 的 `SKILL.md` 与 `references/pitfalls.md` MUST 准确说明端口占用时由系统分配的行为与 `RDT_GUI_PORT` 的含义，同时保留本仓库专有的 MCP 用例与迭代章节。
- **FR-007**: `tests/gui-up.test.ts` MUST 覆盖空闲端口、占用回退、端口参数优先级与日志缺失失败，`docs/development.md` 测试表 MUST 登记该测试文件。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 目标端口被占用时执行 `gui-up.sh`，占用进程保持运行，GUI 在 1 轮尝试内启动成功。
- **SC-002**: 端口占用与空闲两种情况下，`RDT_GUI_PORT` 与 `RDT_GUI_URL` 均指向 GUI 实际监听的端口。
- **SC-003**: `pnpm format && pnpm check` 与 `pnpm full-check` 退出码为 0，`tests/gui-up.test.ts` 全部通过。

## Assumptions

- 模板参考提交为 `dsh-plugin-template` 的 `f7572fb`（PR #32）。
- 宿主支持 `--port 0` 由系统分配端口，后端驱动 `run-test.mjs` 已使用该方式。
- 改动限于 `real-device-test` skill 文档与脚本、行为测试、`docs/development.md` 与 `CHANGELOG.md`，插件源码与发布内容保持不变。
- 用户授权自行推进评审、PR 创建与合并。
