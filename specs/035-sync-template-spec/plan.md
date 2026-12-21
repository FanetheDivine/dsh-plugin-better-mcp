# Implementation Plan: 迁移模板 Spec Kit 流程与全部 Skill

**Branch**: `chore/035-sync-template-spec` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/035-sync-template-spec/spec.md`

**Status**: Approved

## Open Decisions

<!-- All implementation decisions resolved via repository inspection and user dispatch directive. -->

## Clarifications

### Session 2026-12-21

- [D-001] Q: 本次迁移后，后续收尾步骤是否按对齐后的 `speckit-worktree-finish` 与提交规则执行？ -> A: 规划阶段按当前分支流程完成门禁提交，实施阶段迁移后即遵循新流程每阶段提交，最终通过同步后的 `speckit-worktree-finish` 完成检查、PR 创建与合并收尾。

## Review Record

- 2026-12-21 | Decision: Approved | Scope: current full document | Open items: none | Risks: none（基于用户自主推进授权确认）

## Summary

将 `dsh-plugin-template` 的 Spec Kit 流程（`.specify/templates/`、`AGENTS.md`、「开发流程」与 `docs/development.md` Spec Kit 章节）与 `.dsh/skills/` 全部 13 个 skill 完整迁移至本仓库，确保 `.specify/templates/` 与 `.dsh/skills/` 与模板零差异，并通过全量质量门禁与 PR 合并。

## Technical Context

**Language/Version**: Markdown / Bash / Node.js ESM (`>=24.22.3 || >=26.13.1`, pnpm 11)

**Primary Dependencies**: 无新增 npm 依赖；复用现有 `.specify/scripts/` 与 `biome` / `vitest` / `tsdown`

**Storage**: 仓库跟踪文件（`.specify/templates/`、`.dsh/skills/`、`AGENTS.md`、`docs/development.md`、`CHANGELOG.md`）

**Testing**: `diff -rq` 结构比对、`git grep` 合规检查、`pnpm format && pnpm run full-check`

**Target Platform**: Windows Git Bash (MSYS2) / Linux CI (Node 24)

**Project Type**: DSH 插件流程与文档同步

**Performance Goals**: N/A（静态配置、技能与文档同步）

**Constraints**: 不修改 `src/`、`tests/`、`.specify/constitution.md`、`.github/workflows/ci.yml`、`.gitignore` 与历史 `specs/`；跟踪文件严禁包含本机绝对路径（宪章原则 V）

**Scale/Scope**: 约 30 个 `.specify/templates/` 与 `.dsh/skills/` 文件及 3 个仓库文档（`AGENTS.md`、`docs/development.md`、`CHANGELOG.md`）

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. 宿主依赖版本**: PASS。本次不涉及 `@deepseek-ai/*` 或任何 `package.json` / `pnpm-lock.yaml` 依赖改动。
- **II. 测试原则**:
  - 范围：不修改 `src/`，不新增禁止类测试（不测 shell 脚本、静态文案或 `README.md`）。
  - 单元测试 & 确定性：现有 `pnpm test:code` 保持纯 Node 确定性运行。
  - 实机验证：本次不修改前端 UI、DOM、宿主装载或前后端 HTTP 通信，不触发运行实机测试。
  - 发布回归：`pnpm run full-check` 运行 `test:dist`（`package-pack` + `dist-freshness`），确认 `.dsh/`、`.specify/` 与 `specs/` 不进包。
- **III. 文档结构**: PASS。保持 `AGENTS.md` 与 `docs/development.md` 单一归属，仅链接引用宪章与 skill，在 `CHANGELOG.md` 的 `## Unreleased` 记录条目。
- **IV. 质量门禁**: PASS。实施收口与交付前均执行 `pnpm format && pnpm run full-check`。
- **V. 公开引用**: PASS。所有跟踪文件仅使用仓库相对路径或公网 GitHub URL，禁止盘符与本机绝对路径。
- **VI. 前端 UI 风格**: PASS。不涉及前端 UI 变更。
- **VII. 脚本输出克制**: PASS。从模板复制的 `.dsh/skills/*/scripts/` 与 `.specify/scripts/` 遵循模板既有克制输出规范，不引入 `gh pr checks --watch` 或 `gh run watch`。

## Project Structure

### Documentation (this feature)

```text
specs/035-sync-template-spec/
├── spec.md
├── checklists/requirements.md
├── research.md
├── plan.md
├── data-model.md
├── quickstart.md
└── tasks.md
```

### Source Code (repository root)

```text
.specify/templates/
├── constitution-template.md
├── plan-template.md
├── research-template.md         # 新增
├── spec-template.md
└── tasks-template.md            # 移除 checklist-template.md

.dsh/skills/                     # 与模板 13 个目录逐文件对齐，移除 speckit-checklist 与旧 MCP 实机脚本
├── real-device-test/
├── release/
└── speckit-*/

AGENTS.md                        # 更新「开发流程」章节
docs/development.md              # 更新「Spec Kit 流程」「维护 Spec Kit 流程」与文件地图
CHANGELOG.md                     # 新增 ## Unreleased 条目
```

**Structure Decision**: 仅变更上述流程资产与文档，不动 `src/`、`tests/` 与项目配置。

## Complexity Tracking

无宪章偏离。
