# Implementation Plan: 移除 MCP 资源服务依赖与宿主行影响文档

**Branch**: `029-optional-mcp-resources` | **Date**: 2026-12-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/029-optional-mcp-resources/spec.md`

**Status**: Draft

## Open Decisions

无。规格阶段的全部决策已答复并写入 spec；规格状态为 `Waived`。

## Clarifications

### Session 2026-12-02

- [P-001] 资源转发的处理方式 -> 整体删除 provider 注册与转发，保留只依赖 `tools` 与 `mcpManager` 的内部名守卫。
- [P-002] 依赖清单处理 -> 删除 `package.json` 中的 `@deepseek-ai/dsh-mcp-resources` 与 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 条目，重算锁文件。
- [P-003] 资源服务器提示 -> 宿主 section 只保留共享服务器名，不再注入工作区公开名。
- [P-004] 测试替身 -> 删除 `tests/helpers.ts` 的 `mcpResources` 模拟与 provider 注册设施，保留三个资源工具桩供守卫测试；插件级测试在完全没有该服务的模拟 ctx 上运行。
- [P-005] 真机验收 -> 新建独立 profile，整套配置与插件版本从零装配，本机 profile 只读。

## Review Record

- 2026-12-02 | Decision: Waived | Scope: current full document | Open items: none | Risks: 工作区服务器资源读取能力移除；宿主提示段可能列内部名，由过滤与守卫处理 | Basis: 用户要求「后续自行推进」并已答复全部需求决策。

## Summary

宿主行 `mcp-resources` 停用时，`mcpResources` 服务消失，本插件把整条会话运行时放在 `ctx.inject([... 'mcpResources' ...])` 里，导致可见性、`mcp_manage`、目录消息与工作区工具全部不装配，同时服务器照常挂载，`lazy: true` 的工具对全部会话可见。本变更彻底移除该服务依赖：会话运行时只依赖 `agents`、`sessionProjections`、`workingDirectory`、`systemPrompt`；资源转发整体删除；内部名守卫保留，因为它只读 `mcpManager` 与工具参数。另交付三个宿主行的影响文档。

## Technical Context

**Language/Version**: TypeScript 6.0，Node ≥ 24.9

**Primary Dependencies**: `@deepseek-ai/cordis`、`dsh-agent`、`dsh-tools`、`dsh-mcp-manager`、`dsh-system-prompt`、`dsh-working-directory`、`dsh-session-projection`（均为 0.2.2-rc.5）；移除 `dsh-mcp-resources` 与 `dsh-scope`

**Storage**: 无新增；配置仍经宿主 configEditor 与 volatile 更新

**Testing**: vitest（`test:code` 与 `test:dist` 两个 project）；`pnpm full-check`

**Target Platform**: DSH Desktop 宿主内运行的插件

**Project Type**: 单包插件（`src/` + `tests/`）

**Performance Goals**: 无变化；移除 provider 转发后每条资源请求少一次转发

**Constraints**: 宿主契约固定为 rc.5；`inject` 仍只列硬依赖；不得产生对已移除包的任何引用

**Scale/Scope**: 改动 5 个源文件、3 个测试文件、1 份新文档、4 份既有文档、依赖清单与锁文件

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 结果 | 说明 |
| --- | --- | --- |
| I. 宿主依赖版本 | 通过 | 只删除依赖，不新增；剩余 `@deepseek-ai/dsh-*` 保持 0.2.2-rc.5 一致 |
| II. 测试同步 | 通过 | 删除的资源转发测试由守卫与无服务装配测试替代；涉及真实宿主链路，安排独立 profile 端到端验收 |
| III. 文档结构 | 通过 | 机制写 `how-it-works.md`，风险写 `known-risks.md`，新文档只放宿主行影响；`README.md` 同步用户可见变化 |
| IV. 质量门禁 | 通过 | 变更后运行 `pnpm format && pnpm check`，合并前 `pnpm full-check` |
| V. 公开引用 | 通过 | 文档只写包名、行 id 与仓库内路径；真机记录用 `<profile>` 占位 |

## Project Structure

### Documentation (this feature)

```text
specs/029-optional-mcp-resources/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── real-device-report.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── index.ts                 # 会话运行时装配；去掉 mcpResources 门禁，接守卫
├── visibility.ts            # 去掉 resources 选项与同步调用
├── workspace-resources.ts   # 只保留内部名守卫
├── workspace-presentation.ts# 资源服务器提示只保留共享名
└── types.ts                 # 去掉 dsh-mcp-resources 类型入口
tests/
├── helpers.ts               # 去掉 mcpResources 模拟与 provider 设施
├── plugin.test.ts           # 无服务装配、工具可见性、守卫
├── visibility.test.ts       # 去掉 resources 同步断言
└── workspace-resources.test.ts # 只测守卫与提示过滤
docs/
└── host-service-dependencies.md # 新增：三行影响文档
```

**Structure Decision**: 保留单包结构；守卫留在 `workspace-resources.ts`，因为文件名仍是它的归属，且下游测试与文档已按该名引用。

## Phase 0 研究结论

见 [research.md](./research.md)：
- 三个宿主行中只有 `mcp-resources` 提供服务，另外两行是消费者与工具提供者。
- 全安装 238 个 loader 目标中只有本插件与宿主 `dsh-mcp-client` 引用该服务；后者用嵌套 `ctx.inject` 包住 provider 注册。
- 当前 cordis 无 `inject: { required, optional }` 对象形式。
- 停用服务时的 fail-open 暴露链路已按代码路径核实。

## Phase 1 设计

- 数据与状态见 [data-model.md](./data-model.md)。
- 验收步骤见 [quickstart.md](./quickstart.md)。
- 外部契约未变（宿主服务集合减少一项，工具与事件签名不变），不新建 `contracts/`。

## Complexity Tracking

| 偏离 | 理由 |
| --- | --- |
| 删除工作区服务器资源读取能力 | 用户要求「完全移除对 `mcpResources` 的依赖，包括 `package.json`」 |
| 保留内部名守卫 | 守卫不引用该服务；移除会让模型可绕过 active 检查直接访问工作区实例 |