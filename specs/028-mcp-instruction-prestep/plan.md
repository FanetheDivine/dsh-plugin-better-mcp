# Implementation Plan: 按 pre-step 注入 active MCP instructions

**Branch**: `028-mcp-instruction-prestep` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/028-mcp-instruction-prestep/spec.md`

**Status**: Approved

## Open Decisions

无。用户已确定方案与范围。

## Review Record

- 2026-11-29 | Decision: Approved | Scope: current full document | Open items: none | Risks: 宿主 section 命名与 pre-step/surface 契约变化。

## Summary

在 `system-prompt/assemble` 阶段拦截宿主为本插件共享服务器注册的 `mcp:<serverName>` instructions section，保存原文并从 system prompt 移除。每个 Agent 的 `agent/pre-step` 检查 active 共享服务器的 instructions 是否已有一条可见的会话消息；缺失时注入一条带摘要的 user 消息，已有可见消息时跳过，压缩移出后补注入。

## Technical Context

**Language/Version**: TypeScript（Node 24）

**Primary Dependencies**: `@deepseek-ai/dsh-system-prompt`、`@deepseek-ai/dsh-agent`、`@deepseek-ai/dsh-session-projection`、`@deepseek-ai/dsh-llm`

**Storage**: 插件自有会话投影 `better-mcp-instruction`，记录每个服务器最近一条 instructions 消息的 seq 与内容摘要。

**Testing**: vitest 单元测试（模拟 ctx）；真实宿主 0.2.2-rc.5 端到端验证。

**Target Platform**: DSH 宿主插件

**Project Type**: 单仓库 TypeScript 插件

**Performance Goals**: 每个 pre-step 仅遍历 active 共享服务器；不扫描完整会话日志。

**Constraints**: 只改共享服务器 instructions 投递；不改资源访问、不加配置项、不改工作区服务器路径。

**Scale/Scope**: 每会话共享服务器数量为个位数；instructions 文本按服务器原文保存。

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- I. 宿主依赖版本：不新增或升级依赖，保持 `@deepseek-ai/dsh-agent` 同版本。通过。
- II. 测试同步：新增 `tests/instructions.test.ts`，并做真实宿主验证。通过。
- III. 文档结构：更新 README 的用户可见行为、`docs/how-it-works.md` 的机制、`docs/known-risks.md` 的风险与 `CHANGELOG.md`。通过。
- IV. 质量门禁：实现后运行 `pnpm format && pnpm check`。通过。
- V. 公开引用：文档只引用仓库内路径与公网 URL。通过。

## Project Structure

### Documentation (this feature)

```text
specs/028-mcp-instruction-prestep/
├── spec.md
├── plan.md
├── tasks.md
├── checklists/requirements.md
└── real-device-report.md
```

### Source Code (repository root)

```text
src/
├── constants.ts              # 新增 instructions 来源标识
├── instructions.ts           # 新增：拦截、捕获、投影与 pre-step 消息
├── index.ts                  # 接入 assemble 监听与 pre-step 合并
└── types.ts                  # 新增 instruction source 类型与模块声明

tests/
└── instructions.test.ts      # 新增：捕获、过滤、可见性去重、压缩补注入
```

**Structure Decision**: 单项目结构，新增独立 `src/instructions.ts`，避免把投递逻辑塞进已有的工作区展示运行时。

## Design

### 拦截与捕获

`InstructionRuntime.assemble()` 在 `next()` 之后遍历 sections：

- 对 `mcp:<name>`，当 `name` 在 `settings.servers` 中且 `workspace !== true`，并且不是实例池内部名时，视为本插件共享服务器 section。
- 保存 section 文本；正文为空时不保存。
- 从返回的 sections 移除该 section。
- 其它 sections 原样保留。

每次装配用最新捕获结果替换内存映射，保证服务器重连或 instructions 变化后使用新文本。

### 表层日志检测

新增会话投影 `better-mcp-instruction`：

- `state.messages[serverName] = { seq, hash }`，记录最近一条 instructions 消息的可见 seq 与文本 SHA-256 前缀。
- 投影从 `user/message` 的 `source.kind === 'better-mcp-instruction'` 事件折叠。

`messagesFor(agent)`：

1. 取 active 共享服务器（`visibility.isActive`）。
2. 取捕获文本并计算摘要。
3. 投影记录的摘要相同且 `agent.session.surface.nodes` 包含其 seq 时跳过。
4. 下一步队列已有同服务器同摘要消息时跳过。
5. 否则构造一条 `<system-reminder>` 包裹的 instructions user 消息。

### pre-step 合并

扩展现有 `agent/pre-step` 处理器：

- 过滤 `decision.messages` 中旧的目录消息与 instructions 消息。
- 追加最新目录消息（若需要）。
- 追加 `messagesFor(agent)` 的结果。

### 顺序

宿主在 `agent/pre-step` 之前执行 `systemPrompt.assemble`，因此当次装配已捕获当前 instructions。装配监听按现有 presentation 监听之后注册，保留工作区与资源提示过滤顺序。

### 不变范围

- `workspace: true` 服务器的 instructions 继续由现有 `WorkspacePresentationRuntime` 过滤并保留在 system prompt。
- `mcp-resource-servers` 提示保持现有行为。
- 资源访问与 `mcp_manage` 行为保持现有行为。

## Complexity Tracking

无偏离宪章的复杂度。

## Real-Device Verification

在独立 profile 中配置一个带独立 instructions 的共享 stdio fixture（`lazy: true`），用 mock provider 驱动：

1. 首个请求的 system prompt 与会话消息流不含 fixture instructions。
2. `mcp_manage` 激活后下一步请求含一次 instructions 消息。
3. 再走一步仍为一次。
4. 模拟压缩清空可见区后下一步补回一次。
5. 未激活的 figma 在 desktop 配置下不再出现在 system prompt；激活后 pre-step 注入。