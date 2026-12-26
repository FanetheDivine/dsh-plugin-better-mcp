# Feature Specification: 升级 DSH 宿主版本至 0.4.0-alpha.2

**Feature Branch**: `feat/041-upgrade-dsh-alpha-2`

**Created**: 2026-12-26

**Status**: Draft

**Input**: User description: "升级本插件到最新 DSH（0.4.0-alpha.2），自行推进：修复兼容问题、做实机测试保证功能正常，合并 PR，然后 release。"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 宿主依赖对齐 0.4.0-alpha.2 (Priority: P1)

插件开发者与维护者把全部 `@deepseek-ai/*` 开发依赖、锁文件与文档版本说明升级至 DSH `0.4.0-alpha.2` 对应版本，确保类型检查、构建、版本校验与隔离实机宿主版本一致。

**Why this priority**: 宿主依赖版本与运行版本一致是插件通过编译与实机测试的前提。

**Independent Test**: 运行 `pnpm peers check`、`pnpm dedupe --check`、`pnpm format && pnpm run full-check`，全部通过且版本校验测试确认全部 `@deepseek-ai/dsh-*` 锁定为 `0.4.0-alpha.2`。

**Acceptance Scenarios**:

1. **[Unit: Function I/O]** **Given** `package.json`、`pnpm-workspace.yaml` 与 `pnpm-lock.yaml` 更新到 `0.4.0-alpha.2` 对应版本，**When** 运行 `tests/dependency-versions.test.ts` 与 `pnpm typecheck`，**Then** 全部 `@deepseek-ai/dsh-*` 直接依赖统一为 `0.4.0-alpha.2`、`minimumReleaseAgeExclude` 与锁文件完全匹配且类型检查无错误。
2. **[Real-Device: DSH]** **Given** 隔离实机环境安装 `@deepseek-ai/dsh@0.4.0-alpha.2`，**When** 运行实机后端与前端测试，**Then** 插件正常激活，挂载、热更新、配置页与对话工具链路全部通过且控制台零报错。

---

### User Story 2 - 修复中途 fork 子代理的工作区 MCP 可见性与代理同步 (Priority: P1)

当父会话激活工作区 MCP 服务器（`workspace: true`）并在同轮中途创建进程内 `fork` 子代理时，子代理对工作区服务器的会话可见性、目录提示与代理工具注册保持一致，子代理可通过 `mcp_manage` 独立激活并使用该工作区服务器。

**Why this priority**: DSH `0.4.0-alpha.2` 的 `subagent-fork-step` 变更使 `fork` 子代理继承父会话当前轮次已完成的步骤与目录事件；若不修复，子代理上下文显示工作区服务器已激活，实际缺少对应代理工具，且再次调用 `mcp_manage` 激活也会失效。

**Independent Test**: 在单元测试中模拟父会话同轮写入含工作区服务器 `active: true` 的目录消息后创建未持有 `activeAgents` 引用的子代理上下文，验证子代理的 `isActive`、目录输出与 `mcp_manage` 激活后的代理工具同步结果。

**Acceptance Scenarios**:

1. **[Unit: Function I/O]** **Given** 会话历史继承了父会话本轮将工作区服务器标记为 `active: true` 的 `better-mcp-catalog` 消息，且当前 Agent 未持有该工作区服务器的 `activeAgents` 引用，**When** 查询 `overridesOf(agent)`、`isActive(agent, server)` 与 `catalogFor(agent)`，**Then** 该工作区服务器对当前 Agent 判定为 `inactive`，并在目录中正确提示其未激活状态。
2. **[Unit: Function I/O]** **Given** 上述未持有工作区 `active` 引用的子代理随后调用 `mcp_manage` 激活该工作区服务器，**When** `WorkspacePool.acquireActive` 登记该 Agent 并调用 `visibility.setActive(agent, server, true)`，**Then** `VisibilityRuntime` 为该 Agent 注册公开代理工具并注入更新目录。
3. **[Unit: Function I/O]** **Given** 父会话本轮已激活共享服务器（`workspace: false`）并中途 `fork` 子代理，**When** 同步子代理可见性与目录消息，**Then** 子代理继续继承该共享服务器的可见性与指令状态。

---

### Edge Cases

- 工作区服务器在父会话激活但尚未结束轮次时被 `fork` 到子代理，且工作区实例已在父会话连接成功（`acquireActive` 复用现有实例、不触发根 `tools/change` 事件）：子代理激活该工作区服务器后仍须立即完成 Agent-local 代理工具注册。
- 父会话存在多个工作区服务器或同时存在共享服务器与工作区服务器：共享服务器在本轮内沿用继承可见性，工作区服务器仅对实际持有 `activeAgents` 引用的 Agent 为 `active`。
- 配置中存在不存在的服务器或旧版已删除的服务器记录在继承目录里：仍按现有规则过滤，不产生未定义键或异常。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 项目 `package.json` 中的全部 `@deepseek-ai/dsh-*` 依赖 MUST 升级并锁定为 `0.4.0-alpha.2`，`@deepseek-ai/cordis`、`@deepseek-ai/cordis-plugin-loader`、`@deepseek-ai/schemastery` MUST 升级为 `dsh-v0.4.0-alpha.2` 发布的对应版本（`~4.2.2-alpha.4`、`~1.2.2-alpha.4`、`~3.20.2-alpha.4`）。
- **FR-002**: `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 与 `pnpm-lock.yaml` MUST 与新版本全部 `@deepseek-ai/*` 直接依赖及传递依赖保持一致且版本唯一。
- **FR-003**: `VisibilityRuntime` 在启用工作区依赖时 MUST 确保只有当前 Agent 在 `WorkspacePool` 中持有有效 `active` 引用（或存在待写入的 `pending` 状态）的工作区服务器才判定为可见，不将父会话继承目录中的工作区 `active` 状态误判为子代理自身已激活。
- **FR-004**: `VisibilityRuntime.setActive` 在开启工作区服务器或同步状态时 MUST 确保即使之前状态异常或重复切换，只要代理路由发生变化即可完成 `sync` 对账，不因状态提前短路而遗漏 Agent-local 代理注册。
- **FR-005**: 共享服务器（`workspace: false`）在 `fork` 子代理继承父会话当前轮次目录时 MUST 保持现有继承可见性与指令去重行为。
- **FR-006**: 相关文档（`docs/known-risks.md`、`CHANGELOG.md`）MUST 同步更新版本记录与变更说明。

### Key Entities

- **CatalogState**: 会话私有投影 `better-mcp-catalog` 折叠出的最近目录消息序列号、条目列表、`overrides` 与 `turnEndSeq`。
- **WorkspacePool Active Reference**: 按 `(serverName, workspaceKey)` 记录当前实际持有实例激活引用的 `Agent` 集合（`activeAgents`）。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `pnpm peers check` 与 `pnpm dedupe --check` 退出码均为 0，锁文件中不存在 `@deepseek-ai/*` 多版本并存。
- **SC-002**: `pnpm format && pnpm run full-check`（含类型检查、biome lint、`test:code`、构建与 `test:dist`）全部通过，退出码为 0。
- **SC-003**: 新增单元测试覆盖「`fork` 子代理继承工作区 `active` 目录时的可见性隔离与再次激活同步」及共享服务器继承场景。
- **SC-004**: 在 `@deepseek-ai/dsh@0.4.0-alpha.2` 隔离实机环境完成后端用例（A1、B1、B2、B3）与浏览器端到端用例（C1–C5），全部通过且控制台零报错。

## Assumptions

- DSH `0.4.0-alpha.2` 全部 `@deepseek-ai/*` 依赖包已在 npm registry 发布。
- 实机测试继续沿用 `.dsh/skills/real-device-test/SKILL.md` 的四重隔离流程；用户已明确要求全流程自行推进至 PR 合并并执行 `release`。
