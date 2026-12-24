# Client UI Contracts: 配置页槽位与跨插件导航

## 槽位注册

| 槽位 | 注册参数 | 渲染行为 |
| --- | --- | --- |
| `sidebar.footer.action` | `{ name: 'sidebar.footer.action', id: 'better-mcp', order: 52, locale: NS }` | 渲染侧栏入口按钮，每 10 秒轮询状态高亮待鉴权服务器，点击调用 `openPluginConfig(ctx)` |
| `plugins.bundle.config` | `{ name: 'plugins.bundle.config', key: 'dsh-plugin-better-mcp', locale: NS }` | 在组合包详情页设置标签页直接内联渲染 `<McpPanel t={t} variant="page" />` |

## 导航接口

- `openPluginConfig(ctx)`：调用 `ctx.pluginNavigation.openBundle('dsh-plugin-better-mcp')`。
- 不再访问 `ctx.slots.entries('main')` 或插件页内部 `navigation-store`。
- 不再注册 `plugins.row.config` 或渲染 `summary` 视图。
