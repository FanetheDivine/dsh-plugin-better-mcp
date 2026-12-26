# Research: 升级 DSH 宿主版本至 0.4.0-alpha.2

## External References

| Source | Public URL | Cached Path |
| --- | --- | --- |
| DSH v0.4.0-alpha.2 Release | https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.4.0-alpha.2 | — |
| DSH alpha.1 to alpha.2 Compare | https://github.com/deepseek-ai/deepseek-harness/compare/dsh-v0.4.0-alpha.1...dsh-v0.4.0-alpha.2 | — |
| Subagent Fork Step Upgrade Guide | https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.2/docs/upgrade-guide/v0.4.0-alpha.2/subagent-fork-step/guide.zh.md | — |
| Cordis std:timer Upgrade Guide | https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.2/docs/upgrade-guide/v0.4.0-alpha.2/cordis-std-timer/guide.zh.md | — |

## Repository Findings

- `package.json`：当前将 `@deepseek-ai/dsh-*` 全部固定为 `0.4.0-alpha.1`，`@deepseek-ai/cordis` 为 `~4.2.2-alpha.3`，`@deepseek-ai/cordis-plugin-loader` 为 `~1.2.2-alpha.3`，`@deepseek-ai/schemastery` 为 `~3.20.2-alpha.3`。
- `pnpm-workspace.yaml`：`minimumReleaseAgeExclude` 收录了全部 `@deepseek-ai/dsh-*` 直接依赖与锁定的 `@deepseek-ai/*` 传递依赖。
- `tests/dependency-versions.test.ts`：强制校验 `@deepseek-ai/dsh-*` 直接依赖锁定为同一确切版本，且锁文件中全部 `@deepseek-ai/*` 条目必须精确列入 `minimumReleaseAgeExclude`。
- `src/config.ts`：`workspace: true` 服务器强制设置 `lazy: true`（第 228 行）。
- `src/visibility.ts`、`src/tools.ts` 与 `src/workspace-pool.ts`：
  - `overridesOf(agent)`（`src/visibility.ts:263-281`）直接从 `catalogProjection` 的最近一条 `better-mcp-catalog` 与 `turn/end` 推导服务器 `active` 覆盖值。
  - DSH `0.4.0-alpha.2` 的 `subagent-fork-step` 变更使进程内 `fork` 子代理继承父会话当前轮次中委派 `step/start` 之前的全部事件（含父会话本轮写入的 `better-mcp-catalog` 与 `better-mcp-instruction`）。
  - 对于 `workspace: true` 服务器，父会话在本轮激活该服务器后 `fork` 子代理，子代理虽然从继承目录得到 `overrides[server] === true`，但自身并未加入 `WorkspacePool` 的 `activeAgents`，导致 `visibility.sync` 无法注册 `mcp__<server>__*` 代理工具，且继承目录显示其仍为 `active`。
  - 子代理若再次调用 `mcp_manage` 激活该工作区服务器，`visibility.setActive`（`src/visibility.ts:312`）因 `isActive` 已返回 `true` 而提前返回，跳过 `this.sync(agent)`。
- `docs/known-risks.md`：第 6 行仍记录固定版本 `0.4.0-alpha.1`。
- `CHANGELOG.md`：`## Unreleased` 记录变更，发版由 `pnpm run release` 归档。

## Technical Decisions

### Decision 1: 宿主依赖版本锁定策略

- **Decision**: 将 `package.json` 中的全部 `@deepseek-ai/dsh-*` 直接依赖升级至 `0.4.0-alpha.2`，`@deepseek-ai/cordis` 升至 `~4.2.2-alpha.4`，`@deepseek-ai/cordis-plugin-loader` 升至 `~1.2.2-alpha.4`，`@deepseek-ai/schemastery` 升至 `~3.20.2-alpha.4`；在重新生成 `pnpm-lock.yaml` 后，按锁文件精确更新 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude`，再运行 `pnpm peers check` 与 `pnpm dedupe --check`。
- **Rationale**: 符合 `.specify/constitution.md` 原则 I 与 `tests/dependency-versions.test.ts` 的唯一版本约束。
- **Alternatives considered**: 仅改 `package.json` 范围而不重建锁文件会触发传递依赖多版本或 `minimumReleaseAgeExclude` 校验失败。

### Decision 2: 中途 fork 子代理的工作区 MCP 可见性隔离

- **Decision**: 在 `VisibilityRuntime.overridesOf(agent)` 中，当工作区依赖已配置（`this.workspace !== undefined`）且某台 `workspace: true` 服务器在投影记录 `recorded` 中为 `true` 时，校验 `this.workspace.pool.activeInstance(agent, name, workspaceKey) !== undefined`；未持有当前 Agent 激活引用时将其 `normalizedRecorded[name]` 归一为 `false`。同时在 `VisibilityRuntime.setActive(agent, serverName, active)` 中，当 `active === true` 且目标为工作区服务器但 `isActive` 已为 `true` 时仍执行 `this.sync(agent)`。
- **Rationale**: 保持共享服务器继承父会话同轮激活状态的语义，同时确保工作区服务器严格按 Agent 持有的 `activeAgents` 引用判定可见性，并在子代理首步自动发出 `Inactive` 目录纠偏更新，随后子代理可正常通过 `mcp_manage` 独立激活与释放。
- **Alternatives considered**:
  - 在 `agent/created` 钩子向子代理注入全量 `inactive` 覆盖：会无差别重置共享服务器的同轮继承可见性，且在子代理首步前额外注入待处理消息。
  - 在 `agent/created` 时为子代理自动 `acquireActive`：会把未显式请求工具的子代理绑定为工作区进程生命周期持有者，增加进程占用与清理耦合。
