---
description: "Task list for migrating template Spec Kit workflow and all skills"
---

# Tasks: 迁移模板 Spec Kit 流程与全部 Skill

**Input**: Design documents from `/specs/035-sync-template-spec/`

**Prerequisites**: `plan.md` (required), `spec.md` (required), `research.md`, `data-model.md`, `quickstart.md`

## Phase 1: User Story 1 - 迁移模板 Spec Kit 流程与产物模板 (Priority: P1) 🎯 MVP

**Goal**: 将 `.specify/templates/`、`AGENTS.md` 与 `docs/development.md` 的 Spec Kit 流程与产物模板对齐至模板仓库最新版。

**Independent Test**: 执行 `diff -rq .specify/templates <template-repo>/.specify/templates` 退出码为 0；核对 `AGENTS.md` 与 `docs/development.md` 无旧 8 步流程或 `speckit-checklist` 残留。

- [X] T001 [P] [US1] 移除 `.specify/templates/checklist-template.md`，新增 `.specify/templates/research-template.md`，并将 `.specify/templates/spec-template.md` 与 `.specify/templates/plan-template.md` 对齐模板仓库版本（满足 `data-model.md` 中 `SpecTemplates` 仅含 5 个模板且无 `checklist-template.md`）
- [X] T002 [P] [US1] 更新 `AGENTS.md` 的「开发流程」章节（主流程 7 步表、`issue` 说明、每步与每阶段提交规则），保留本仓库项目说明、文档索引、主工作区与写作规范（满足 `data-model.md` 中 `WorkflowGuide`）
- [X] T003 [P] [US1] 更新 `docs/development.md` 的「Spec Kit 流程」「维护 Spec Kit 流程」与文件地图 `.specify/templates/` 描述以对齐模板仓库，保留本仓库构建、依赖与测试章节（满足 `data-model.md` 中 `DeveloperGuide`）
- [X] T004 [US1] 运行 `diff -rq .specify/templates <template-repo>/.specify/templates` 与 `git grep` 校验 `.specify/templates/`、`AGENTS.md`、`docs/development.md` 对齐无遗漏

**Checkpoint**: Spec Kit 模板与仓库流程文档已完成迁移与验证。

---

## Phase 2: User Story 2 - 完整复制并对齐模板 `.dsh/skills/` 全部 Skill (Priority: P1)

**Goal**: 将模板仓库 `.dsh/skills/` 下的全部 13 个 skill 目录完整复制到本仓库 `.dsh/skills/`，移除模板中不存在的文件与目录，实现逐文件零差异对齐。

**Independent Test**: 执行 `diff -rq .dsh/skills <template-repo>/.dsh/skills` 退出码为 0。

- [X] T005 [US2] 删除 `.dsh/skills/speckit-checklist/` 以及 `.dsh/skills/real-device-test/scripts/` 下仅本项目保留的 `mcp-cases.mjs`、`visibility-cases.mjs` 与 `mcp-browser-cases.mjs`（满足 `data-model.md` 中 `AgentSkills` 清理规则）
- [X] T006 [US2] 完整复制模板仓库 `.dsh/skills/` 下的全部 13 个 skill 目录（`real-device-test`、`release` 及 11 个 `speckit-*`）覆盖至 `.dsh/skills/`（满足 `data-model.md` 中 `AgentSkills`）
- [X] T007 [US2] 运行 `diff -rq .dsh/skills <template-repo>/.dsh/skills` 验证 `.dsh/skills/` 与模板逐文件零差异

**Checkpoint**: `.dsh/skills/` 已与模板仓库完全一致。

---

## Phase 3: Polish & Cross-Cutting Concerns

**Purpose**: 记录变更日志、复核宪章合规并执行全量质量门禁。

- [X] T008 更新 `CHANGELOG.md` 的 `## Unreleased` 小节记录本次模板 Spec 流程与全部 skill 对齐条目（满足 `data-model.md` 中 `ChangelogEntry`）
- [X] T009 对照 `.specify/constitution.md` 原则 II、原则 III、原则 V 与原则 VII 审查全部变更文件（确认无本机绝对路径、无禁测内容且脚本保持克制输出）
- [X] T010 运行 `pnpm format && pnpm run full-check` 并确认类型检查、lint、源码单元测试、构建与产物测试全部以退出码 0 通过

---

## Dependencies & Execution Order

- **Phase 1 (US1)** 与 **Phase 2 (US2)** 相互独立，可顺序或并行推进；每个 Phase 完成后按 `AGENTS.md` 提交一次（含 `[X]` 勾选）。
- **Phase 3 (Polish)** 依赖 Phase 1 与 Phase 2 全部完成。

## Implementation Strategy

先完成 `.specify/templates/`、`AGENTS.md` 与 `docs/development.md` 的 Spec 流程迁移并验证提交，再完成 `.dsh/skills/` 的清理与完整复制并验证提交，最后更新 `CHANGELOG.md` 并运行全量门禁提交。
