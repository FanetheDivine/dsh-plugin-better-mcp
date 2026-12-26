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

*待 `/speckit-plan` 阶段补充。*
