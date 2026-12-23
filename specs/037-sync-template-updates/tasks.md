---
description: "Task list for syncing recent two template updates"
---

# Tasks: 同步插件模板仓库最近两次更新

**Input**: Design documents from `/specs/037-sync-template-updates/`

**Prerequisites**: `plan.md` (required), `spec.md` (required), `research.md`, `quickstart.md`

## Phase 1: User Story 1 - 迁移发布轮询脚本并对齐发布技能与文档 (Priority: P1) 🎯 MVP

**Goal**: 将 `wait-ci-run.sh` 移入 `.dsh/skills/release/scripts/`，新增 `wait-npm-version.sh`，并更新 `.dsh/skills/release/SKILL.md` 与 `docs/development.md`。

**Independent Test**: `.specify/scripts/wait-ci-run.sh` 已移除，`.dsh/skills/release/` 文件通过 `bash -n` 校验，临时 mock `NPM_BIN` 可从 `package.json` 自动推导 `dsh-plugin-better-mcp` 并返回退出码 0，`docs/development.md` 仅移除 `wait-ci-run.sh` 行。

- [X] T001 [US1] 将 `.specify/scripts/wait-ci-run.sh` 移动至 `.dsh/skills/release/scripts/wait-ci-run.sh`
- [X] T002 [P] [US1] 新增 `.dsh/skills/release/scripts/wait-npm-version.sh`（对齐模板 `e139547`）
- [X] T003 [P] [US1] 更新 `.dsh/skills/release/SKILL.md` 使用 `./scripts/wait-ci-run.sh <run-id>` 与 `./scripts/wait-npm-version.sh` 并更新失败处理表
- [X] T004 [P] [US1] 更新 `docs/development.md` 在「维护 worktree 与轮询脚本」节移除 `wait-ci-run.sh` 行并保留本仓库专有内容
- [X] T005 [US1] 运行 `bash -n` 与临时 mock `NPM_BIN` 烟雾检查验证 `.dsh/skills/release/scripts/wait-ci-run.sh` 与 `.dsh/skills/release/scripts/wait-npm-version.sh`

**Checkpoint**: 发布轮询脚本与相关技能文档已完成迁移并验证通过。

---

## Phase 2: User Story 2 - 抑制 dev 与 build 时 tsdown 的 info 级冗余输出 (Priority: P1)

**Goal**: 为 `package.json` 的 `scripts.dev` 与 `scripts.build` 中 `tsdown` 命令添加 `--logLevel warn`。

**Independent Test**: 核对 `package.json` diff 仅改动 `scripts.dev` 与 `scripts.build`，运行 `pnpm build` 退出码为 0 且不输出 info 级打包日志。

- [ ] T006 [US2] 更新 `package.json` 的 `scripts.dev` 与 `scripts.build`，为 `tsdown` 添加 `--logLevel warn`
- [ ] T007 [US2] 运行 `pnpm build` 验证构建产物、类型声明、`test:dist` 通过及 `tsdown` info 级输出已抑制

**Checkpoint**: `dev` 与 `build` 脚本参数同步完成且构建验证通过。

---

## Phase 3: Polish & Cross-Cutting Concerns

**Purpose**: 同步更新 `CHANGELOG.md`，复核宪章原则 V 与原则 VII，并运行全量交付门禁。

- [ ] T008 更新 `CHANGELOG.md` 的 `## Unreleased`，从 `### Added` 的 `.specify/scripts/` 条目移除 `wait-ci-run.sh` 并在 `### Changed` 记录本次两项同步变更
- [ ] T009 核对全部变更文件无本机绝对路径（宪章原则 V）且保留全部本仓库专有配置
- [ ] T010 运行 `pnpm format && pnpm run full-check` 并确认退出码为 0

---

## Dependencies & Execution Order

- **Phase 1 (US1)** 与 **Phase 2 (US2)** 相互独立，按阶段顺序逐一实施并在每阶段结束后提交。
- **Phase 3 (Polish)** 依赖 Phase 1 与 Phase 2 全部完成。
