# Feature Specification: 待鉴权图标纯警告色与 10 秒状态轮询

**Feature Branch**: `feat/032-auth-status-polling`

**Created**: 2026-12-18

**Status**: Waived

**Input**: User description: "在 dsh-plugin-better-mcp 中：1. 取消待鉴权状态的呼吸动画，改为纯警告色的字色；2. 将状态轮询间隔改为 10s。"

## Open Decisions

- 无待确认决策。

## Clarifications

### Session 2026-12-18

- [D-001] Q: 面板内服务器列表的待鉴权徽章无呼吸动画，本次仅调整侧栏入口待鉴权图标为纯警告色静止样式，是否符合预期？ -> A: 按推荐仅调整侧栏入口图标，保留面板内待鉴权徽章现有静态样式。
- [D-002] Q: 共享面板与侧栏入口共用 `startStatusPolling`，两者是否统一采用 10 秒状态轮询间隔？ -> A: 按推荐统一采用 10 秒轮询间隔。
- [D-003] Q: 规格与后续评审如何确认？ -> A: 用户要求「都按推荐，后续自行实现」，规格评审记录为 `Waived`。

## Review Record

- 2026-12-18 | Decision: Waived | Scope: current full document | Open items: none | Risks: 轮询间隔改为 10 秒后，自动同步状态的最长等待时间由 1 秒延长至 10 秒；面板内待鉴权徽章继续保留静态底色与边框。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 侧栏待鉴权入口显示纯警告色图标 (Priority: P1)

当存在至少一台未完成 OAuth 鉴权的服务器时，侧栏入口按钮的图标直接以纯警告色呈现，界面保持静止。

**Why this priority**: 消除侧栏长期持续动画造成的视觉干扰，同时保留待鉴权提醒的可识别性。

**Independent Test**: 渲染包含待鉴权服务器的侧栏按钮并检查样式，确认图标使用警告色前景色且无动画与投影特效。

**Acceptance Scenarios**:

1. **Given** 存在至少一台未鉴权的 OAuth 服务器，**When** 宿主渲染插件侧栏入口，**Then** 按钮具有 `data-attention="true"`，图标呈纯警告色前景色，界面无持续动画与投影滤镜。
2. **Given** 全部 OAuth 服务器已完成鉴权或未配置 OAuth 服务器，**When** 宿主渲染插件侧栏入口，**Then** 按钮使用常规次级前景色，不显示警告高亮。

---

### User Story 2 - 面板与侧栏每 10 秒串行轮询状态 (Priority: P1)

共享面板与侧栏入口挂载后立即读取一次状态，随后在上一次状态请求结束后等待 10 秒再发起下一次读取。

**Why this priority**: 降低空闲状态下的轮询频率，减少客户端与插件后端的重复请求开销。

**Independent Test**: 使用虚拟计时器驱动状态轮询函数，验证首次立即触发，请求完成后经过 10 秒触发下一次刷新。

**Acceptance Scenarios**:

1. **Given** 面板或侧栏入口挂载，**When** 启动状态轮询，**Then** 立即执行首次状态读取，完成后等待 10 秒发起第二次读取。
2. **Given** 单次状态请求耗时超过 10 秒，**When** 计时等待期间，**Then** 系统等待在途请求完成后再启动 10 秒计时。
3. **Given** 状态请求返回失败，**When** 本次调用结束，**Then** 轮询继续在 10 秒后重试；组件卸载停止后清除计时器且在途请求完成时不再续排。

---

### Edge Cases

- 在途请求尚未完成时停止轮询，请求结束后不安排后续刷新。
- 多台 OAuth 服务器部分已鉴权、部分未鉴权时，侧栏入口仍显示纯警告色。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 存在至少一台未鉴权的 OAuth 服务器时，侧栏入口图标 MUST 使用宿主警告色前景色 `--dsw-alias-state-warn-primary` 静态渲染。
- **FR-002**: 侧栏入口待鉴权状态 MUST 保持静止，不应用关键帧动画或投影滤镜。
- **FR-003**: 状态轮询启动后 MUST 立即执行首次读取，并在前一次请求结束后间隔 10 秒安排下一次读取。
- **FR-004**: 状态轮询 MUST 保持串行调度、失败续排以及停止后清理计时器与抑制在途续排的行为。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 待鉴权侧栏入口样式包含警告色前景色定义，且样式表中无呼吸动画关键帧与投影滤镜规则。
- **SC-002**: 状态轮询在首次请求完成后第 9.999 秒未触发第二次读取，在第 10.000 秒触发第二次读取。
- **SC-003**: 现有质量门禁 `pnpm format && pnpm check` 全部通过。

## Assumptions

- 侧栏按钮内部 SVG 图标通过 `fill="currentColor"` 继承按钮的 `color` 属性，因此按钮设置警告色即可使图标呈现纯警告色。
- 文档 `docs/how-it-works.md` 中的相关运行描述需与当前实现保持同步。
