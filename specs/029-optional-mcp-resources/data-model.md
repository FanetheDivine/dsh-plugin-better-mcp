# 数据模型：会话运行时与资源守卫

本变更不新增持久化数据。以下为运行时对象与依赖关系。

## 装配门禁

| 名称 | 依赖服务 | 生命周期 | 说明 |
| --- | --- | --- | --- |
| 会话运行时 | `agents`、`sessionProjections`、`workingDirectory`、`systemPrompt` | `ctx.inject` 回调，服务齐备时装配 | 可见性、`mcp_manage`、目录消息、工作区绑定与代理、instructions |
| 资源守卫 | `tools`、`mcpManager` | `apply` 期间直接注册 `tools/pre-execute` | 拒绝模型以内部名调用三个资源工具 |

资源守卫不再有独立服务门禁：它随插件加载即可用。

## 守卫输入与输出

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `exec.name` | string | 工具名；只处理 `list_mcp_resources`、`list_mcp_resource_templates`、`read_mcp_resource` |
| `exec.arguments.server` | unknown | 必须是字符串且形如本插件工作区内部名 |
| 内部名集合 | string[] | `mcpManager.list()` 中 `configured` 的名称 |
| 输出 | `{ kind: 'deny', reason }` 或调用 `next()` | 命中且内部名在集合内时拒绝 |

判定顺序：工具名不在三者内 → 交给下游；`server` 不是字符串 → 交给下游；不是内部名结构 → 交给下游；内部名不在当前管理器集合内 → 交给下游；否则拒绝。

## 状态转移

| 事件 | 之前 | 之后 |
| --- | --- | --- |
| 插件加载 | 无监听 | 注册守卫；会话运行时等待四个服务齐备 |
| 共享服务器挂载 | — | 工具全局注册，可见性按会话隐藏未激活工具 |
| 工作区实例激活 | 无实例 | 实例以内部名挂载；工具代理注入 Agent scope |
| 模型以公开名调用资源工具 | — | 通过（宿主负责共享服务器），本插件不参与 |
| 模型以内部名调用资源工具 | 拒绝 | 拒绝（守卫） |
| 插件卸载 | 守卫在 | 守卫移除，限制与代理释放 |

## 移除的对象

| 对象 | 原职责 | 移除后的替代 |
| --- | --- | --- |
| `WorkspaceResourceRuntime` | 按 Agent 注册 provider 并转发三种资源请求 | 无；资源读取不再由本插件提供 |
| `WorkspaceResourceCallbacks`/`Route`/`ScopeFactory` | provider 转发的路由与作用域工厂 | 无 |
| `VisibilityRuntime` 的 `resources` 选项 | 同步 provider | 无 |
| `mcp-resource-servers` 的公开名注入 | 让模型看到工作区公开名 | 只过滤内部名，保留共享服务器名 |
| `@deepseek-ai/dsh-mcp-resources` 依赖 | 类型与 provider 契约 | 无引用 |
| `@deepseek-ai/dsh-scope` 依赖 | `createScope` 供 provider 作用域 | 无引用 |