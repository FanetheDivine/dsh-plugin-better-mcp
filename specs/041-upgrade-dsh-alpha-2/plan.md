# Implementation Plan: 升级 DSH 宿主版本至 0.4.0-alpha.2

**Branch**: `feat/041-upgrade-dsh-alpha-2` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

## Summary

将插件全部 `@deepseek-ai/*` 宿主与 vendor 开发依赖升级至 DSH `0.4.0-alpha.2` 对应版本，修复 `subagent-fork-step` 变更导致的「中途 fork 子代理误继承工作区 MCP `active` 状态」兼容问题，同步更新文档并完成单元测试与隔离实机端到端验证。

## Technical Context

**Language/Version**: TypeScript ^6.0.3 (ES2024, ESM host + CJS browser bundle), Node.js >=24.22.3
**Primary Dependencies**: `@deepseek-ai/dsh-*@0.4.0-alpha.2`, `@deepseek-ai/cordis@~4.2.2-alpha.4`, `@deepseek-ai/cordis-plugin-loader@~1.2.2-alpha.4`, `@deepseek-ai/schemastery@~3.20.2-alpha.4`, `react@^19.3.1`, `yaml`, `zod`
**Storage**: 宿主凭据库（OAuth tokens / client secrets）与宿主会话日志投影（`better-mcp-catalog` / `better-mcp-instruction`）
**Testing**: Vitest（`pnpm test:code`、`pnpm test:dist`）、Biome、tsc、四重隔离 DSH 实机测试（`.dsh/skills/real-device-test/SKILL.md`）
**Target Platform**: Node.js（DSH Host）与浏览器 Web / Desktop 渲染端
**Project Type**: DSH 插件（宿主运行时 + 客户端面板）
**Performance Goals**: 保持现有 `VisibilityRuntime` 同步与目录消息生成零额外 I/O 开销
**Constraints**: 全部 `@deepseek-ai/dsh-*` 锁定单一同版本；实机测试四重隔离；严禁修改 `dist` 外未声明资产进包
**Scale/Scope**: 依赖配置更新、`src/visibility.ts` 局部修复、对应单测与文档更新

## Constitution Check

| 原则 | 检查项 | 结果 |
| --- | --- | --- |
| I. 宿主依赖版本 | 全部 `@deepseek-ai/dsh-*` 锁定 `0.4.0-alpha.2`；`cordis`/`loader`/`schemastery` 对齐 `4.2.2-alpha.4`/`1.2.2-alpha.4`/`3.20.2-alpha.4`；更新 `pnpm-workspace.yaml` `minimumReleaseAgeExclude` 与 `pnpm-lock.yaml`；运行 `pnpm peers check` 与 `pnpm dedupe --check` | 通过 |
| II. 测试原则 | 纯 Node 函数边界单测覆盖 `VisibilityRuntime.overridesOf` / `catalogFor` / `setActive` / `sync`（工作区继承隔离、共享服务器继承、重复激活同步），零假 DOM 与 mock 自测；升级 DSH 版本后执行隔离实机测试 | 通过 |
| III. 文档结构 | 按单一归属更新 `docs/known-risks.md`、`docs/how-it-works.md` 与 `CHANGELOG.md`（合并前补充条目） | 通过 |
| IV. 质量门禁 | 交付前通过 `pnpm format && pnpm run full-check` | 通过 |
| V. 公开引用 | 仅使用公开 GitHub URL 与仓库相对路径 | 通过 |
| VI. 前端 UI 风格 | 本次无前端 UI 组件或样式修改 | 通过 |
| VII. 脚本输出克制 | 使用现有克制输出的 `.specify/scripts/` 与 `.dsh/skills/` 脚本，不引入全表刷新轮询 | 通过 |

## Project Structure

### Documentation (this feature)

```text
specs/041-upgrade-dsh-alpha-2/
├── spec.md
├── research.md
├── plan.md
├── data-model.md
├── quickstart.md
└── tasks.md
```

### Source Code & Function Boundaries

```text
package.json                       # 升级 @deepseek-ai/dsh-* 与 cordis/loader/schemastery 版本
pnpm-workspace.yaml                # 同步 minimumReleaseAgeExclude
pnpm-lock.yaml                     # 更新锁文件并保证传递依赖唯一
src/visibility.ts                  # VisibilityRuntime.overridesOf / VisibilityRuntime.setActive
tests/visibility.test.ts           # 新增中途 fork 工作区/共享服务器继承与激活单测
tests/dependency-versions.test.ts  # 验证新版本依赖锁定与 exclude 一致性
docs/known-risks.md                # 更新当前固定 DSH 版本为 0.4.0-alpha.2
docs/how-it-works.md               # 补充工作区可见性与当前 Agent active 引用关系说明
CHANGELOG.md                       # Unreleased 记录本次升级与修复
```

受影响函数边界清单：

| 函数 | 输入边界 | 预期输出 / 副作用 |
| --- | --- | --- |
| `VisibilityRuntime.overridesOf(agent)` | 继承目录 `state.overrides` 含 `workspace: true` 为 `true`，`pool.activeInstance` 为 `undefined` 且无 `pending` | 该工作区服务器归一为 `false`；共享服务器与已持有实例引用的服务器保持 `true` |
| `VisibilityRuntime.catalogFor(agent)` | 继承 `state.entries` 中工作区服务器为 `active: true`，当前 `entriesOf` 为 `active: false` | 生成带更新说明的目录消息，将工作区服务器标为 inactive |
| `VisibilityRuntime.setActive(agent, serverName, true)` | `serverName` 为工作区服务器且 `pool.acquireActive` 已登记，即便当前 `isActive` 已为 `true` | 调用 `this.sync(agent)` 确保 Agent-local 代理工具已注册 |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --- | --- | --- |
| `specify` 与 `plan` 完成后不等待人工停顿直接推进至 `implement`、PR 合并与 `release` | 用户明确要求「自行推进：修复兼容问题、做实机测试保证功能正常，合并 PR，然后 release」 | 分步暂停会违背用户明确指令 |
