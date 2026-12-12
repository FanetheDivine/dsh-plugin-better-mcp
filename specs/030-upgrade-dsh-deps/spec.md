# Feature Specification: 升级 DSH 依赖至最新版本

**Feature Branch**: `chore/030-upgrade-dsh-deps`

**Created**: 2026-12-12

**Status**: Waived

**Input**: User description: "要求将 dsh 依赖升级到最新版本。"

## Open Decisions

<!--
Status values:
- Draft: the current full document is not approved or waived.
- Approved: the user approved the current full document.
- Waived: the user waived the review and accepted the recorded risks.
Record each undecided question with a stable id and its dependencies.
-->

*(None — all decisions resolved and recorded below.)*

## Clarifications

### Session 2026-12-12

- [D-001] Q: 目标版本是否为 npm 上 `@deepseek-ai/dsh` / `@deepseek-ai/dsh-agent` 的最新 RC 版本 `0.3.0-rc.1`？ -> A: 是，按「升级到最新版本」及用户授权自行推进，目标版本确定为 `0.3.0-rc.1`；配套 `@deepseek-ai/*` 依赖按同版本 `@deepseek-ai/dsh` 声明同步升级。
- [D-002] Q: 是否同步适配目标版本的全部破坏性变更（`ctx.tools`、`React 19`、动态客户端包导入、测试模拟与文档）？ -> A: 是，完整适配所有受影响的源码、测试、配置与文档，并确保 `pnpm format && pnpm check && pnpm build` 全部通过。
- [D-003] Q: 实机测试与合并收尾如何安排？ -> A: 用户要求实机测试串行并在升级与本地验证完成后执行实机测试，随后允许自行创建并合并 PR 完成收尾。

## Review Record

- 2026-12-12 | Decision: Waived | Scope: current full document | Open items: none | Risks: 目标版本 `0.3.0-rc.1` 处于 rc 阶段；全局 `dsh` 为 `0.2.2-rc.5`，实机测试将由 `real-device-test` 自动在 `~/.dsh-local/dsh-0.3.0-rc.1` 拉取目标宿主版本执行；用户授权跳过分步确认并自行推进到完成。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 对齐最新 DSH 宿主版本 (Priority: P1)

插件维护者需要将插件的 DSH 相关开发依赖升级到最新发布的宿主版本 `0.3.0-rc.1`，确保插件与最新宿主环境保持版本一致并可正常安装、构建与运行。

**Why this priority**: 依赖版本对齐是插件与目标宿主正常协作的基础。

**Independent Test**: 安装更新后的依赖并执行类型检查、代码检查、单元测试、构建与打包测试，全部通过且依赖版本一致。

**Acceptance Scenarios**:

1. **Given** 插件当前锁定在 `0.2.2-rc.5`，**When** 更新全部 `@deepseek-ai/dsh-*` 依赖到 `0.3.0-rc.1` 并同步配套 `@deepseek-ai/*` 与 React 19 依赖，**Then** 全部 `@deepseek-ai/dsh-*` 依赖锁定到 `0.3.0-rc.1`，配套包与 `pnpm-workspace.yaml` 放行清单完全一致。
2. **Given** 依赖版本已更新，**When** 安装依赖并运行项目构建与测试流程，**Then** 依赖解析与安装成功，全部校验与测试均无错误。

---

### User Story 2 - 适配新版宿主接口变更 (Priority: P2)

当新版 DSH 宿主（`0.3.0-rc.1`）的 `ctx.tools` 注册表接口、React 19 客户端运行时、动态客户端包规范或类型契约发生变更时，插件代码与测试需要同步适配，确保既有功能行为保持正常。

**Why this priority**: 从 `0.2.2-rc.5` 升级至 `0.3.0-rc.1` 包含移除 `ctx.tools.schemas()` / `definitions()` 及客户端升级 React 19 等破坏性变更，必须适配后才能编译并在目标宿主正常运行。

**Independent Test**: 针对受影响的插件功能模块和前端面板运行测试与构建产物测试，并通过基于 `0.3.0-rc.1` 的实机测试，确认类型契约与运行行为符合目标宿主要求。

**Acceptance Scenarios**:

1. **Given** `0.3.0-rc.1` 移除 `ctx.tools.schemas()` 与 `definitions()` 并提供 `getAll()` / `get()`，**When** 将工具发现与可见性限制迁移到新接口并兼容未挂载根注册表状态，**Then** 会话可见性、工作区代理与内部名守卫通过全部单元与实机测试。
2. **Given** `0.3.0-rc.1` 客户端运行在 React 19 上且 `ui-slots` 等转为动态插件包，**When** 升级 React 19 依赖与类型引用并更新相关测试，**Then** 类型检查、浏览器构建、产物测试及浏览器实机用例全部通过。
3. **Given** 插件与宿主兼容版本变化，**When** 检查项目文档与更新记录，**Then** 文档与 `CHANGELOG.md` 准确反映当前版本与状态。

---

### Edge Cases

- 目标版本 npm 发布包使用预发布标签 `0.3.0-rc.1`，`pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 必须同步更新为对应包与版本。
- `ctx.tools` 在根注册表未挂载或卸载时会抛出 `ToolRegistryUnavailableError`（错误码 `TOOL_REGISTRY_UNAVAILABLE`），工具枚举调用必须妥善处理，避免在初始化或销毁间隙异常崩溃。
- DSH `0.3.0-rc.1` 的 `engines.node` 要求 `^24.22.3 || >=26.13.1`，本地或 CI 环境版本不一致时需明确核对依赖安装与运行时兼容情况。
- 全局 `dsh` 为 `0.2.2-rc.5`，实机测试通过 `real-device-test` 自动下载并隔离运行 `0.3.0-rc.1` 宿主版本。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 全部 `@deepseek-ai/dsh-*` 开发依赖 MUST 锁定到 `0.3.0-rc.1`。
- **FR-002**: 全部配套 `@deepseek-ai/*` 依赖 MUST 与 `@deepseek-ai/dsh@0.3.0-rc.1` 声明的版本一致（`@deepseek-ai/cordis` `~4.2.0`、`@deepseek-ai/cordis-plugin-loader` `~1.2.0`、`@deepseek-ai/schemastery` `~3.20.0`、`zod` `4.6.6`）。
- **FR-003**: 客户端 React 相关依赖 MUST 升级至 React 19（`react` 与 `react-dom` `^19.3.1`，`@types/react` 与 `@types/react-dom` `~19.3.0`）。
- **FR-004**: `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` MUST 包含全部已声明的 `@deepseek-ai/dsh-*@0.3.0-rc.1` 条目。
- **FR-005**: 插件源码与测试 MUST 适配 `0.3.0-rc.1` 的宿主契约变更，包括 `ctx.tools` 注册表读取接口、React 19 类型与推荐的 `/client` 导入规范。
- **FR-006**: 变更完成后 MUST 通过 `pnpm format && pnpm check && pnpm build`（即 `pnpm run full-check`）。
- **FR-007**: 项目文档与 `CHANGELOG.md` MUST 同步更新以保持与当前版本和行为一致。
- **FR-008**: 本地验证通过后 MUST 按 `real-device-test` 在 `0.3.0-rc.1` 宿主完成实机验证，并在交付说明中标注升级后的版本号（`0.2.2-rc.5` → `0.3.0-rc.1`）及实机测试结果。

### Key Entities *(include if feature involves data)*

- **宿主版本清单**: 代表目标 DSH 发布版本 `0.3.0-rc.1` 的依赖集合，包含 `@deepseek-ai/dsh-agent` 及其声明的配套 `@deepseek-ai/*` 与 React 19 依赖版本。
- **工作区放行清单**: 记录在 `pnpm-workspace.yaml` 中允许绕过最短发布期检查的 `@deepseek-ai/dsh-*@0.3.0-rc.1` 条目。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% 的 `@deepseek-ai/dsh-*` 依赖锁定为 `0.3.0-rc.1`，且无残留 `0.2.2-rc.5` 条目。
- **SC-002**: 100% 的配套 `@deepseek-ai/*` 与 React 19 依赖版本与目标版本宿主声明一致。
- **SC-003**: `pnpm install`、`pnpm format`、`pnpm check`、`pnpm build` 全部通过，退出码为 0。
- **SC-004**: 基于 `0.3.0-rc.1` 宿主的后端与浏览器实机测试执行完成并产出实机测试报告。

## Assumptions

- 本次升级从公开 npm 源解析并安装 `0.3.0-rc.1` 版本的 `@deepseek-ai/*` 包及 React 19 包。
- 插件既有核心业务功能范围不变，仅围绕升级 `0.3.0-rc.1` 及其引入的宿主适配展开。
