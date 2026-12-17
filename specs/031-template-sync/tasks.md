# Tasks: 同步模板最新规范与流程

**Input**: `specs/031-template-sync/` 下的 spec、plan、research 与 quickstart

**Tests**: 更新 worktree 与前端入口测试，新增 sync-main 与工具声明无损 JSON 测试。

每个阶段对应一个 commit。

## Phase 1: `.specify/` 打薄、脚本与 worktree 测试

- [x] T001 [P] 用 `git mv` 移动宪章、worktree 配置与 6 个脚本到 `.specify/constitution.md`、`.specify/worktree-config.yml`、`.specify/scripts/`，并补入 `sync-main.sh`
- [x] T002 [P] 删除 `.specify/scripts/bash/`、`extensions/`、`integrations/`、`workflows/`、`extensions.yml`、`init-options.json`、`integration.json`、`memory/.constitution-template.json` 与 `.specify/.gitignore`
- [x] T003 [P] 更新 `.specify/scripts/create-worktree.sh` 的配置路径与 base ref 校验；更新 `.gitignore` 删除扩展缓存条目
- [x] T004 [P] 用模板最新版更新 `tests/worktree-extension.test.ts` 与新增 `tests/sync-main.test.ts`，路径指向 `.specify/scripts/`
- [x] T005 运行 `pnpm format && pnpm check`，提交本阶段

## Phase 2: Skill 与 AGENTS 同步

- [x] T006 [P] 同步 `.dsh/skills/speckit-*` 为模板最新版，新增 `speckit-intake`，front matter 使用本仓库作者与本地来源
- [x] T007 [P] 更新 `AGENTS.md`：主工作区可恢复操作、开发流程主流程表、issue 说明与提交规则，保留项目说明与文档索引
- [x] T008 运行 `pnpm format && pnpm check`，提交本阶段

## Phase 3: 宪章与文档同步

- [x] T009 [P] 更新 `.specify/constitution.md`：新增原则 VI（前端 UI 风格）、原则 III README 规则，版本升至 `3.2.0` 并更新 Sync Impact Report
- [x] T010 [P] 更新 `docs/development.md`：宪章链接、Spec Kit 流程表、worktree 脚本维护、文件地图、测试表与前端 UI 原则链接；删除 manifest 哈希与扩展渲染说明
- [x] T011 [P] 更新 `docs/how-it-works.md`、`docs/known-risks.md`、`docs/i18n.md`、`docs/host-service-dependencies.md`：宪章链接新路径、前端可选服务说明、参数声明无损 JSON 小节
- [x] T012 运行 `pnpm format && pnpm check`，提交本阶段

## Phase 4: 前端服务可选

- [x] T013 [P] 更新 `src/client/index.tsx`：移除必需 `inject`，按功能用 `ctx.inject` 注册字典、侧栏动作与配置页
- [x] T014 [P] 更新 `tests/helpers.ts` 的客户端 ctx 模拟，支持服务可用性切换与 `ctx.inject`
- [x] T015 [P] 更新 `tests/client.test.ts`：覆盖 8 种服务组合、晚就绪、撤掉与清理
- [x] T016 运行 `pnpm format && pnpm check`，提交本阶段

## Phase 5: 工具声明无损 JSON 测试

- [x] T017 [P] 新增 `tests/support/lossless-json.ts` 与 `tests/tool-schema.test.ts`，校验全部已注册工具声明
- [x] T018 运行 `pnpm format && pnpm check`，提交本阶段

## Phase 6: 收尾

- [x] T019 [P] 更新 `CHANGELOG.md` 记录本次同步
- [x] T020 按 `quickstart.md` 核验，运行 `pnpm full-check`，提交本阶段

## Dependencies

- Phase 1 先行，后续 skill 与文档引用新路径。
- Phase 2–5 按顺序提交。
- Phase 6 最后。
