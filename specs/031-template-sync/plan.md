# Implementation Plan: 同步模板最新规范与流程

**Branch**: `refactor/031-template-sync` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/031-template-sync/spec.md`

**Status**: Waived

**变更类别**: 模板变更

## Open Decisions

- 无待确认决策。

## Clarifications

### Session 2026-12-17

- [P-001] Q: `.specify/` 如何迁移？ -> A: 使用 `git mv` 将宪章、worktree 配置与脚本移到 `.specify/` 顶层与 `scripts/`，删除其余上游文件。
- [P-002] Q: skill front matter 如何写？ -> A: 删除 `compatibility`，`metadata` 使用 `author: dsh-plugin-better-mcp` 与 `source: local`。
- [P-003] Q: 前端可选服务如何映射本仓库服务？ -> A: 三组：`['locale']`、`['slots','locale','pluginNavigation']`、`['slots','locale']`；不导出 `inject`。
- [P-004] Q: 工具参数无损 JSON 测试如何适配？ -> A: 复用模板 `tests/support/lossless-json.ts`，新增 `tests/tool-schema.test.ts` 从注册入口收集全部工具校验 `parameters`；不引入 zod。
- [P-005] Q: 模板专属文件是否搬入？ -> A: 不搬 `docs/template-conversion.md`、模板示例组件与模板 specs。
- [P-006] Q: 评审与合并如何推进？ -> A: 按用户指令自行推进，spec 与 plan 记 `Waived`，完成后创建 PR、等待 CI 并合并。

## Review Record

- 2026-12-17 | Decision: Waived | Scope: current full document | Open items: none | Risks: 同步范围跨多个模板变更，按模板最新状态与本仓库适配落地；前端可选服务改变缺失服务时行为；无损 JSON 测试覆盖所有已注册工具

## Summary

- `.specify/` 打薄为宪章、5 个模板、6 个脚本与 `worktree-config.yml`，删除 hook 配置、上游 bash 脚本、integration 清单与 workflow。
- 同步全部 `speckit-*` skill（含新增 `speckit-intake`），`AGENTS.md` 采用模板最新主流程、issue 与提交规则。
- 宪章升到 `3.2.0`，新增原则 VI（前端 UI 风格）与 README 规则。
- 前端入口改为可选服务按功能加载，更新测试与文档。
- 同步 worktree 脚本（含 `sync-main.sh` 与放弃模式关闭 PR/删除远程分支）与测试，新增工具声明无损 JSON 测试。

## Technical Context

**Language/Version**: Markdown、bash、TypeScript 6

**Primary Dependencies**: 不新增依赖

**Storage**: 文件

**Testing**: vitest；`tests/worktree-extension.test.ts`、`tests/sync-main.test.ts`、`tests/client.test.ts`、`tests/tool-schema.test.ts`；`pnpm format && pnpm check` 与 `pnpm full-check`

**Target Platform**: DSH 会话；Windows Git Bash 与 Linux CI

**Project Type**: DSH 插件

**Performance Goals**: N/A

**Constraints**: 保留本仓库项目说明、历史 specs 与 changelog 归档；不升级依赖；除前端服务可选外保持运行时行为

**Scale/Scope**: 约 20 个删除文件、13 个移动文件、12 个 skill、5 个文档、4 个测试文件

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 结果 | 依据 |
| --- | --- | --- |
| I 宿主依赖版本 | PASS | 不改依赖与锁文件 |
| II 测试同步 | PASS | 脚本路径、前端入口与工具声明变化均同步测试 |
| III 文档结构 | PASS | 流程触发归 `AGENTS.md`，命令与维护归 `docs/development.md`，规则归宪章与 skill |
| IV 质量门禁 | PASS | 每阶段运行 `pnpm format && pnpm check`，收尾运行 `pnpm full-check` |
| V 公开引用 | PASS | 仅使用仓库内相对路径 |
| VI 前端 UI 风格 | PASS | 本次不新增界面；宪章新增原则 VI 后文档引用该原则 |

复核（设计后）：结论不变。

## Project Structure

### Documentation (this feature)

```text
specs/031-template-sync/
├── spec.md
├── plan.md
├── research.md
├── quickstart.md
├── tasks.md
└── checklists/requirements.md
```

### Changed Files (repository root)

```text
.specify/
├── constitution.md
├── worktree-config.yml
├── templates/
└── scripts/
.dsh/skills/speckit-*/SKILL.md
AGENTS.md
.gitignore
CHANGELOG.md
docs/development.md
docs/how-it-works.md
docs/known-risks.md
docs/i18n.md
docs/host-service-dependencies.md
src/client/index.tsx
tests/helpers.ts
tests/client.test.ts
tests/tool-schema.test.ts
tests/support/lossless-json.ts
tests/worktree-extension.test.ts
tests/sync-main.test.ts
```

**Structure Decision**: `.specify/` 最多两层；`src/` 只改浏览器入口。

## Complexity Tracking

无。宪章无偏离。
