# Phase 0 研究：宿主行与服务依赖

调查对象为当前安装的 DSH 0.2.2-rc.5 与 desktop profile。结论均来自源码与补丁文件。

## 三个宿主行提供什么

| 行 id | 提供方包 | 提供物 | 核查 |
| --- | --- | --- | --- |
| `mcp-resources` | `@deepseek-ai/dsh-mcp-resources` | 服务 `mcpResources`，以及在有 provider 注册时才注册的三个资源工具与 `mcp-resource-servers` 提示段 | `dsh-base/cordis.patch.yml` 声明行；包内 `class McpResourceRuntime extends Service` 注册服务 |
| `harness-dev-context` | `@deepseek-ai/dsh-harness-dev-context` | 不提供服务；贡献提示段 `harness:source`、`app:web-surface` 与会话投影 `harnessDevLegacyPrompt` | 包内无 `Service`、无 `ctx.set`/`ctx.provide`；`inject = ['systemPrompt','sessionProjections','webApp']` |
| `workspace-dependencies` | `@deepseek-ai/dsh-tool-workspace-dependencies` | 不提供服务；注册工具 `load_workspace_dependencies` | 包内无服务注册；`inject = ['tools']` |

## 谁依赖 `mcpResources`

- 本插件：`src/index.ts` 把会话运行时放进 `ctx.inject(['agents','sessionProjections','workingDirectory','mcpResources','systemPrompt'])`。表面是可选嵌套注入，实际是运行时的硬前提。
- `@deepseek-ai/dsh-mcp-client`：`ctx.inject(['mcpResources'], inner => inner.mcpResources.register(...))` 只包住 provider 注册，服务缺席时静默跳过。这是可选依赖的参考写法。
- `@deepseek-ai/dsh-tool-cordis`：只在静态 API 目录里描述该服务，无注入、无调用。

`harnessDevContext` 与 `workspaceDependencies` 两个服务在整个安装中不存在，也没有依赖方。

## fail-open 的成因

1. `apply` 先经 `ctx.mcpManager` 挂载全部共享服务器，与 `mcpResources` 无关。
2. 宿主 `dsh-mcp-client` 为每个已挂载服务器全局注册 `mcp__<server>__*` 工具。
3. 隐藏依赖 `agent.ctx.tools.restrict({ deny })`，它在会话运行时回调里，服务缺席时从不执行。

结果：`lazy: true` 的服务器工具对全部会话可见，且 `mcp_manage`、目录消息、工作区实例池、instructions 全部缺席。面板与 OAuth 仍工作，所以表现为「懒加载突然失效」而不是插件加载失败。

## 可选依赖的表达方式

当前 cordis 版本的 `Inject` 是数组或名称到配置的映射，没有 `{ required, optional }` 对象形式；可选依赖只能靠嵌套 `ctx.inject(...)` 或 `ctx.get(name)`。

本变更选择彻底删除依赖，不再需要这两种写法之一：资源转发消失后，剩余代码不再读该服务。

## Alternatives Considered

| 方案 | 结论 |
| --- | --- |
| 保留资源转发，改成嵌套 `ctx.inject(['mcpResources'])` | 能修复 fail-open，但用户要求完全移除依赖；弃用 |
| 用 `ctx.get('mcpResources')` 动态探测 | 仍需类型与包依赖；弃用 |
| 保留守卫、删除转发 | 采用。守卫只读 `mcpManager` 与工具参数，不引入服务依赖 |
| 连守卫一起删除 | 弃用。工作区实例仍由 `mcpManager` 挂载，宿主会以内部名注册 provider，没有守卫时模型可绕过 active 检查直接访问 |

## 资源服务器提示

宿主 `mcp-resource-servers` 段列出已注册 provider 的名称。由于本插件不再注册 provider，工作区实例在提示中的公开名不再有效；`workspace-presentation.ts` 改为只移除内部名、不再注入公开名，避免模型调用必然失败的服务器。

## 未验证项

- 运行中的 loader 实时状态未查询，判断基于 `cordis.patch.yml` 与补丁文件。
- 真实停用服务时的运行时行为由独立 profile 的端到端验收确认，见 [quickstart.md](./quickstart.md)。