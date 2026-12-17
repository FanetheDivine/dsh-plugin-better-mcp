# Research: 待鉴权图标纯警告色与 10 秒状态轮询

## 1. 侧栏待鉴权图标样式

- **Decision**: 移除 `src/client/ui.tsx` 中 `.better-mcp-sidebar-action[data-attention='true'] svg` 的动画规则、`@keyframes better-mcp-auth-breath` 关键帧以及 `@media (prefers-reduced-motion: reduce)` 内对应的停用规则；保留 `.better-mcp-sidebar-action[data-attention='true']` 的 `color: var(--dsw-alias-state-warn-primary)`。
- **Rationale**: `McpIcon` 内部 `<svg>` 使用 `fill="currentColor"`，直接继承按钮 `color`。移除呼吸动画与 `drop-shadow` 后，待鉴权图标以纯警告色 `--dsw-alias-state-warn-primary` 静态呈现，同时自动跟随宿主明暗主题。`@media (prefers-reduced-motion: reduce)` 中继续保留 `.better-mcp-switch-thumb` 的 `transition: none`。
- **Alternatives Considered**: 在 SVG 节点单独指定 `fill="var(--dsw-alias-state-warn-primary)"`，但这会与按钮层级的 `color` 继承重复。

## 2. 状态轮询间隔

- **Decision**: 将 `src/client/panel.tsx` 中的 `STATUS_POLL_INTERVAL_MS` 设为 `10_000`。
- **Rationale**: `McpPanel` 与 `SidebarAction` 均调用 `startStatusPolling`，共用同一个间隔常量。调整该常量即可统一两处轮询间隔，并保持首次立即读取、前一次请求完成后再计时、失败续排与卸载清理行为不变。
- **Alternatives Considered**: 拆分侧栏与面板各自独立的轮询间隔，已由用户确认统一采用 10 秒。

## 3. 文档与测试影响

- **Decision**: 更新 `tests/client.test.ts` 中主题样式与状态轮询的单元测试断言，并同步 `docs/how-it-works.md` 中的侧栏高亮与 10 秒轮询描述。
- **Rationale**: 现有 `tests/client.test.ts` 直接断言 `better-mcp-auth-breath` 关键帧和 `1000` 毫秒计时推进；`docs/how-it-works.md` 归属客户端运行机制说明。`README.md` 未描述轮询周期或呼吸动画，无需修改。
- **Alternatives Considered**: 无。
