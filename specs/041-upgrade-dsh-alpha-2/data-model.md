# Data Model: DSH 0.4.0-alpha.2 可见性状态归一化

## Entities

### `CatalogState`（来自 `better-mcp-catalog` 投影）

- `seq: number | null`: 最近一条目录消息的会话事件序号。
- `entries: readonly CatalogEntry[]`: 最近一条目录消息记录的服务器条目及 `active` 状态。
- `overrides: Readonly<Record<string, boolean>>`: 最近一条目录消息记录的显式选择。
- `turnEndSeq: number | null`: 最近一条 `turn/end` 的事件序号。

### `WorkspacePool` Active Reference

- 按 `(serverName, workspaceKey)` 持有 `activeAgents: Set<Agent>`。
- 只有同时满足实例存在、未关闭、generation 匹配且 `activeAgents.has(agent)` 时，`pool.activeInstance(agent, serverName, workspaceKey)` 才返回有效 `WorkspaceInstance`。

## State Resolution Rule

1. 若 `turnEndSeq !== null && (seq === null || seq < turnEndSeq)`，全部已配置服务器的基线覆盖值为 `false`。
2. 否则沿用 `state.overrides` 作为基线覆盖值，并对每个 `servers[name]` 执行归属校验：
   - 当 `servers[name].workspace === true` 且 `this.workspace !== undefined` 且基线值为 `true` 时，必须 `this.workspace.pool.activeInstance(agent, name, currentWorkspaceKey(agent)) !== undefined`；否则归一化为 `false`。
   - 当 `servers[name].workspace !== true` 时保留基线值（支持同轮 `fork` 子代理继承共享服务器可见性）。
3. 将 `this.pending.get(agent)` 覆盖在归一化结果之上；若归一化结果已与 `pending[name]` 一致，则清理对应 `pending` 项。
