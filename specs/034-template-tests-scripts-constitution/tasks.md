# Tasks: 迁移模板测试优化、隔离实机脚本、轮询脚本与宪章 v3.0.0

**Input**: Design documents from `/specs/034-template-tests-scripts-constitution/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, quickstart.md

**Organization**: Tasks are grouped by phase and user story. Each phase corresponds to one commit.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup (Build & Dependencies)

**Purpose**: 更新构建配置单一事实源、测试运行配置与 `yaml` 开发依赖

- [ ] T001 Add `yaml` devDependency, fix `release` script order (`pnpm format && pnpm run full-check` before `npm version patch`), and refresh lockfile in `package.json` and `pnpm-lock.yaml`
- [ ] T002 [P] Export `HOST_ENTRIES` and `CLIENT_BUNDLE_FILES` single source of truth in `tsdown.config.ts`
- [ ] T003 [P] Narrow `DIST_TESTS` to `tests/package-pack.test.ts` and enable `clearMocks: true` and `restoreMocks: true` in `vitest.config.ts`

---

## Phase 2: Foundational (Polling Scripts & Constitution)

**Purpose**: 引入非 TTY 安全的克制输出轮询脚本并将项目宪章升级至 v4.0.0（对齐模板 v3.0.0）

- [ ] T004 [P] Add `.specify/scripts/wait-pr-checks.sh` with `--interval`, `--max-errors`, `WORKTREE_GH`, initial no-checks window, signature dedup, and fast-fail
- [ ] T005 [P] Add `.specify/scripts/wait-pr-merge.sh` with `--initial-interval`, `--long-interval`, `--switch-after`, `--max-errors`, `WORKTREE_GH`, and stderr/stdout contract
- [ ] T006 [P] Add `.specify/scripts/wait-ci-run.sh` with `--interval`, `--max-errors`, `WORKTREE_GH`, and status signature dedup
- [ ] T007 Upgrade `.specify/constitution.md` to v4.0.0 (retain Principle I transitive rules + add `peerDependencies`, adopt template v3.0.0 Principle II/IV/VII and Governance Spec stage gates)

---

## Phase 3: User Story 1 - 重构测试体系与最小发布防线 (Priority: P1)

**Goal**: 移除非插件脚本/静态/伪渲染/bundle 字符串测试，强化纯函数 I/O 与边界单测，建立基于单一事实源的产物新鲜度、打包与依赖版本测试

**Independent Test**: `pnpm format && pnpm run full-check` 退出码为 `0`

### Implementation for User Story 1

- [ ] T008 [US1] Remove `tests/gui-up.test.ts`, `tests/sync-main.test.ts`, `tests/worktree-extension.test.ts`, `tests/release-archive.test.mjs`, `tests/metadata.test.ts`, and `tests/client-bundle.test.ts`
- [ ] T009 [P] [US1] Remove `makeClientCtx`, `translate`, `textBlock`, and client stub types from `tests/helpers.ts`, and add real `effect()`/`on()` disposers with reverse `_dispose()`
- [ ] T010 [P] [US1] Trim `tests/support/primitives.ts` to `form-model.ts` exports only
- [ ] T011 [P] [US1] Add `tests/support/pack-report.ts` and pure-function boundary tests in `tests/pack-report.test.ts`
- [ ] T012 [P] [US1] Add YAML-parsed `@deepseek-ai/dsh-*` and transitive `minimumReleaseAgeExclude` checks in `tests/dependency-versions.test.ts`
- [ ] T013 [US1] Derive `expectedBuildProducts` and `exportDistTargets` from `tsdown.config.ts` and `package.json` `exports` in `tests/support/dist-freshness.ts`, and update `tests/dist-freshness.test.ts` and `tests/package-pack.test.ts`
- [ ] T014 [US1] Refactor `tests/client.test.ts` to pure frontend logic and `startStatusPolling` boundary tests (removing `makeClientCtx`, `renderToStaticMarkup`, `CLIENT_STYLES`, static copy, source checks, and mock-self tests)
- [ ] T015 [P] [US1] Strengthen pure utility boundary tests (`src/utils.ts`) in `tests/plugin.test.ts`

---

## Phase 4: User Story 2 - 同步模板与工作流技能 (Priority: P1)

**Goal**: 清除模板与技能中 `Tests are OPTIONAL` 冲突表述，接入 `full-check` 门禁与 `.specify/scripts/wait-*.sh` 轮询脚本

**Independent Test**: 核查 `.specify/templates/tasks-template.md` 与 `.dsh/skills/{speckit-tasks,speckit-worktree-finish,release}/SKILL.md` 无冲突命令或 `--watch` 刷屏写法

- [ ] T016 [P] [US2] Remove `Tests are OPTIONAL` and optional test wording in `.specify/templates/tasks-template.md`
- [ ] T017 [P] [US2] Update `.dsh/skills/speckit-tasks/SKILL.md` to enforce Principle II test tasks while preserving current Spec Kit workflow
- [ ] T018 [P] [US2] Update `.dsh/skills/speckit-worktree-finish/SKILL.md` to use `full-check`, `wait-pr-checks.sh`, and `wait-pr-merge.sh`
- [ ] T019 [P] [US2] Update `.dsh/skills/release/SKILL.md` to use `full-check`, `wait-ci-run.sh`, and package name `dsh-plugin-better-mcp`

---

## Phase 5: User Story 3 - 重构本项目实机测试套件为四重隔离 (Priority: P1)

**Goal**: 在 `.dsh/skills/real-device-test/` 强制实施四重隔离，修复配置与路径缺陷，增加 `gui-down.sh` 并移除不适用模板脚本

**Independent Test**: 在隔离环境下跑通 `setup-env.sh --export`、`mcp-cases.mjs`、`gui-up.sh`、`mcp-browser-cases.mjs` 与 `gui-down.sh`

- [ ] T020 [US3] Remove obsolete template `run-test.mjs` and `browser-test.mjs` from `.dsh/skills/real-device-test/scripts/`
- [ ] T021 [P] [US3] Refactor `.dsh/skills/real-device-test/scripts/setup-env.sh` for four-layer isolation, `--export`, `- id: better-mcp` (`servers: {}`), and restrained install logs
- [ ] T022 [P] [US3] Enforce isolation checks and cross-platform workspace storage in `.dsh/skills/real-device-test/scripts/register-workspace.mjs`
- [ ] T023 [P] [US3] Add `.dsh/skills/real-device-test/scripts/gui-down.sh` and upgrade `.dsh/skills/real-device-test/scripts/gui-up.sh` with isolation guardrails, cross-platform port probe, Node detached PID tracking, ANSI stripping, and failure cleanup
- [ ] T024 [P] [US3] Require `RDT_DSH_PKG` without global fallback in `.dsh/skills/real-device-test/scripts/mock-provider.mjs`
- [ ] T025 [US3] Add A1 isolation/version/dist-hash checks and enforce `RDT_WORKSPACE` & `RDT_DSH_PKG` across `.dsh/skills/real-device-test/scripts/mcp-cases.mjs`, `visibility-cases.mjs`, and `mcp-browser-cases.mjs`
- [ ] T026 [US3] Update `.dsh/skills/real-device-test/SKILL.md`, `references/cases.md`, and `references/pitfalls.md` to document four-layer isolation and current MCP cases

---

## Phase 6: User Story 4 & Polish - 文档同步、全量门禁与端到端验证

**Purpose**: 同步技术文档与 `CHANGELOG.md`，执行 `full-check`、轮询脚本模拟验证与四重隔离实机验证

- [ ] T027 [P] [US4] Update `docs/development.md`, `docs/i18n.md`, and `docs/known-risks.md` per single-source-of-truth ownership
- [ ] T028 [P] [US4] Add Unreleased entries describing this migration and optimization in `CHANGELOG.md`
- [ ] T029 Run `pnpm format && pnpm run full-check` and verify exit code `0`
- [ ] T030 Verify `wait-pr-checks.sh`, `wait-pr-merge.sh`, and `wait-ci-run.sh` in non-TTY pipes with fake `WORKTREE_GH`
- [ ] T031 Execute four-layer isolated real-device tests (`setup-env.sh --export`, `mcp-cases.mjs`, `gui-up.sh`, `mcp-browser-cases.mjs`, `gui-down.sh`) and clean up temporary run directories
