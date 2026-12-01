# Changelog

## [0.1.9] - 2026-12-01

### Fixed

- 停用宿主行 `mcp-resources` 后懒加载失效、全部 MCP 工具对会话可见的问题：会话运行时只依赖 `agents`、`sessionProjections`、`workingDirectory` 与 `systemPrompt`。

### Changed

- 资源服务器提示只保留共享服务器名，工作区公开名不再注入。
- 内部名守卫只读 `mcpManager`，随插件加载注册。

### Removed

- 工作区服务器的资源读取转发；`@deepseek-ai/dsh-mcp-resources` 与 `@deepseek-ai/dsh-scope` 依赖。

### Added

- `docs/host-service-dependencies.md`：`harness-dev-context`、`mcp-resources`、`workspace-dependencies` 停用的影响与依赖方处置。
