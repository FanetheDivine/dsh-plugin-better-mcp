# Feature Specification: 按 pre-step 注入 active MCP instructions

**Feature Branch**: `028-mcp-instruction-prestep`

**Created**: 2026-11-29

**Status**: Approved

**Input**: 用户要求：拦截宿主对已挂载共享 MCP 服务器无条件注入 instructions section 的行为；改为每个 agent pre-step 检测当前 active 的 MCP 服务器的 instruction 是否已出现在表层日志中，缺失才注入。只做这个变更，不做资源访问收紧，不加 instructions 配置开关。

## Open Decisions

无。用户已确定方案与范围。

## Clarifications

### Session 2026-11-29

- 范围：仅共享服务器（`workspace !== true`）。`workspace: true` 实例沿用现有 system prompt 过滤，不在本次改动内。
- 不做：`WorkspaceResourceRuntime` 资源访问收紧、`instructions` 配置开关、其它提示逻辑调整。
- 注入位置：会话消息流（表层日志），不进入 system prompt。

## Review Record

- 2026-11-29 | Decision: Approved | Scope: current full document | Open items: none | Risks: 依赖宿主 `mcp:<serverName>` section 命名、`agent/pre-step` 与 `session.surface.nodes` 契约。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 未激活的共享服务器不进入提示 (Priority: P1)

共享服务器默认为 `lazy: true`，新会话未激活它。用户希望 system prompt 与会话消息流都不包含该服务器的 instructions，模型只为 active 的服务器支付上下文成本。

**Why this priority**: 这是本变更要消除的主要成本与误导。

**Independent Test**: 用一个带独立 instructions 的共享 fixture 启动会话，首个请求的 system prompt 与会话消息流均不包含该 instructions。

**Acceptance Scenarios**:

1. **Given** 共享服务器 `fixture` 已配置、`lazy: true`、当前 Agent 未激活，**When** 首个 pre-step 完成，**Then** system prompt 与表层日志都不含 `### MCP server: fixture`。
2. **Given** 同一会话的 `fixture` 保持未激活，**When** 后续步骤继续，**Then** 仍不注入其 instructions。

---

### User Story 2 - 激活后按需补注入且不重复 (Priority: P1)

用户激活共享服务器后，模型需要在表层日志中看到它的 instructions；后续步骤不重复注入；消息被压缩移出可见区后，下一步重新注入。

**Why this priority**: 这是激活服务器后模型正确使用工具的前提。

**Independent Test**: 在会话中运行 `mcp_manage` 激活 fixture，检查下一步请求包含一次 instructions；再执行一步检查仍为一次；清空可见区后检查下一步补回一次。

**Acceptance Scenarios**:

1. **Given** `fixture` 未激活且表层日志没有其 instructions，**When** 用户运行 `mcp_manage` 激活它并完成当前步，**Then** 下一步 pre-step 注入一次 instructions。
2. **Given** instructions 已出现在表层日志，**When** 后续步骤运行，**Then** 不新增相同 instructions 消息。
3. **Given** instructions 消息已被压缩移出可见区，**When** 下一步 pre-step 运行，**Then** 重新注入一次。

### Edge Cases

- 服务器没有 instructions：不注入空消息。
- 服务器 active 但连接尚未就绪、instructions 尚未捕获：本步跳过，下一步补注入。
- instructions 文本变化：旧消息的摘要不匹配，重新注入。
- 外部插件注册的共享服务器：不拦截、不改写。
- `workspace: true` 服务器：保持现有 system prompt 行为。
- 会话恢复后表层日志已有 instructions：投影记录其位置，不重复注入。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 系统提示装配 MUST 移除本插件共享服务器的宿主 `mcp:<serverName>` instructions section。
- **FR-002**: 插件 MUST 保留被移除 section 的 instructions 文本，供 active 时投递。
- **FR-003**: 每个 Agent 的 pre-step MUST 检查每个 active 共享服务器的 instructions 是否已在表层日志中；缺失时 MUST 注入一条 user 消息。
- **FR-004**: inactive 服务器、空 instructions、外部服务器 MUST NOT 注入。
- **FR-005**: 表层日志已有相同 instructions 时 MUST NOT 重复注入；消息离开可见区后 MUST 补注入。
- **FR-006**: `workspace: true` 服务器与 `mcp-resource-servers` 提示 MUST 保持现有行为。

### Key Entities

- **共享服务器**：`servers.<name>` 中 `workspace !== true` 的配置项；instructions 由宿主 `mcp-client` 提供。
- **instructions 消息**：写入会话表层日志的 user 消息，记录服务器名、内容摘要与可见位置。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 全新 inactive 会话的首个 `system/message` 与会话表层日志中 `### MCP server: figma` 出现 0 次。
- **SC-002**: 激活 figma 后的下一步请求中该 instruction 出现 1 次；后续步骤在没有压缩的情况下仍为 1 次。
- **SC-003**: 清空可见区后的下一步请求中该 instruction 恢复为 1 次。
- **SC-004**: `pnpm check` 通过，既有工作区 instructions 过滤、资源提示与工具可见性测试保持不变。

## Assumptions

- 宿主版本为 0.2.2-rc.5；`system-prompt/assemble` 在 `agent/pre-step` 之前执行，pre-step 能看到当次装配捕获的 instructions。
- `agent.session.surface.nodes` 表示模型可见的表层日志位置。
- 宿主生成的 section 文本即服务器 instructions 原文，标题为 `### MCP server: <name>`。