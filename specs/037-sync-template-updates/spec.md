# Feature Specification: 同步插件模板仓库最近两次更新

**Feature Branch**: `chore/037-sync-template-updates`

**Created**: 2026-12-23

**Status**: Approved

**Input**: User description: "将插件模板仓库最近两个 commit 的有效更新同步到当前工作区仓库（dsh-plugin-better-mcp）：1. e139547（PR #37）：将 wait-ci-run.sh 从 .specify/scripts/ 移入 .dsh/skills/release/scripts/，新增 wait-npm-version.sh 轮询 npm 版本，更新 release/SKILL.md 与 docs/development.md。2. f6e419f（PR #38）：package.json 的 dev 与 build 脚本为 tsdown 增加 --logLevel warn。"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 迁移发布轮询脚本并对齐发布技能与文档 (Priority: P1)

维护者在主工作区使用 `/release` 技能发版时，通过 `.dsh/skills/release/scripts/` 下的相对路径脚本依次等待 GitHub Actions 工作流与 npm registry 新版本上线，`docs/development.md` 准确反映 `.specify/scripts/` 的现有脚本清单。

**Why this priority**: 发版流程直接依赖正确的脚本路径与包名动态读取，且可消除旧文档中残留的模板包名。

**Independent Test**: 比对 `.dsh/skills/release/` 与模板仓库一致、`.specify/scripts/wait-ci-run.sh` 已移除、`wait-npm-version.sh` 可正确解析本仓库 `package.json` 并在参数与轮询逻辑下克制输出。

**Acceptance Scenarios**:

1. **Given** `.specify/scripts/wait-ci-run.sh` 原本位于工作流脚本目录，**When** 完成同步，**Then** `wait-ci-run.sh` 移入 `.dsh/skills/release/scripts/wait-ci-run.sh` 且内容保持一致，`.specify/scripts/wait-ci-run.sh` 不再存在。 `[Unit: Function I/O]`
2. **Given** `.dsh/skills/release/scripts/wait-npm-version.sh`，**When** 不传 `--package` 与 `--version` 运行或使用 `--help` 校验，**Then** 脚本从仓库根目录 `package.json` 自动读取包名 `dsh-plugin-better-mcp` 与当前版本，按克制输出规范轮询 npm 版本并支持 `--interval`、`--timeout`、`--max-errors` 与 `NPM_BIN`。 `[Unit: Function I/O]`
3. **Given** `.dsh/skills/release/SKILL.md` 与 `docs/development.md`，**When** 完成更新，**Then** `release/SKILL.md` 使用 `./scripts/wait-ci-run.sh <run-id>` 与 `./scripts/wait-npm-version.sh` 并更新失败处理表，`docs/development.md` 的「维护 worktree 与轮询脚本」节移除 `wait-ci-run.sh` 行且保留本插件专有文档章节。 `[Unit: Function I/O]`

---

### User Story 2 - 抑制 dev 与 build 时 tsdown 的 info 级冗余输出 (Priority: P1)

开发者在本地执行 `pnpm dev` 或 `pnpm build`（及包含构建的 `pnpm run full-check`）时，`tsdown` 仅输出警告与错误信息，不再打印常规 info 级别打包流水账。

**Why this priority**: 与上游模板保持一致的构建日志信噪比，同时不影响产物输出与 `test:dist` 校验。

**Independent Test**: 检查 `package.json` 中 `scripts.dev` 与 `scripts.build` 均包含 `--logLevel warn`，且 `pnpm run full-check` 成功完成全部构建与产物测试。

**Acceptance Scenarios**:

1. **Given** `package.json` 的 `scripts` 配置，**When** 完成同步，**Then** `dev` 为 `tsdown --watch --logLevel warn`，`build` 为 `tsdown --logLevel warn && tsc -p tsconfig.build.json && pnpm run test:dist --reporter=minimal --silent=passed-only`，且不改动本仓库其他脚本与包元数据。 `[Unit: Function I/O]`
2. **Given** 更新后的构建脚本，**When** 运行 `pnpm run full-check`，**Then** 退出码为 `0`，`dist/` 产物与类型声明完整生成且通过 `test:dist`。 `[Unit: Function I/O]`

### Edge Cases

- 本仓库专有配置（`package.json` 的包名、版本、图标、exports、inject、repository、engines、`devDependencies` 与 `docs/development.md` 的插件专有文档）保持原状。
- `.dsh/skills/release/SKILL.md` 不再保留 `npm view dsh-plugin-template version` 硬编码，由 `wait-npm-version.sh` 动态读取本仓库 `package.json`。
- 所有跟踪文件不得包含本机绝对路径（遵循宪章原则 V）。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `.specify/scripts/wait-ci-run.sh` MUST 移动至 `.dsh/skills/release/scripts/wait-ci-run.sh`。
- **FR-002**: `.dsh/skills/release/scripts/wait-npm-version.sh` MUST 从模板 `e139547` 同步，支持通过 `package.json` 自动推导包名与版本及 `NPM_BIN` 覆盖，并遵循宪章原则 VII 克制输出规范。
- **FR-003**: `.dsh/skills/release/SKILL.md` MUST 对齐模板 `e139547`，使用 `./scripts/wait-ci-run.sh <run-id>` 与 `./scripts/wait-npm-version.sh` 并更新失败处理表。
- **FR-004**: `docs/development.md` MUST 在「维护 worktree 与轮询脚本」节移除 `wait-ci-run.sh` 条目，并保留本仓库专有内容。
- **FR-005**: `package.json` MUST 仅将 `scripts.dev` 与 `scripts.build` 中的 `tsdown` 命令追加 `--logLevel warn`，保留全部本仓库专有字段与依赖。
- **FR-006**: `CHANGELOG.md` MUST 在 `## Unreleased` 更新 `.specify/scripts/` 描述并新增本次模板同步条目；全部变更文件 MUST 遵守宪章原则 V 与原则 IV，并通过 `pnpm format && pnpm run full-check`。

### Key Entities

- **Release 脚本集合**：`.dsh/skills/release/scripts/` 下的 `wait-ci-run.sh` 与 `wait-npm-version.sh`。
- **构建脚本配置**：`package.json` 的 `scripts.dev` 与 `scripts.build`。
- **发布与开发文档**：`.dsh/skills/release/SKILL.md`、`docs/development.md` 与 `CHANGELOG.md`。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `.dsh/skills/release/` 与模板仓库 `dsh-plugin-template/.dsh/skills/release/` 的递归比对差异数为 `0`，且 `.specify/scripts/wait-ci-run.sh` 已移除。
- **SC-002**: `wait-npm-version.sh` 与 `wait-ci-run.sh` 通过 `bash -n` 语法检查，使用临时 mock `NPM_BIN` 运行 `wait-npm-version.sh` 可自动从本仓库 `package.json` 读取 `dsh-plugin-better-mcp` 并正常匹配返回退出码 `0`。
- **SC-003**: `package.json` 中 `scripts.dev` 与 `scripts.build` 均带有 `--logLevel warn`，且其他字段与基线一致。
- **SC-004**: `pnpm format && pnpm run full-check` 退出码为 `0`。

## Assumptions

- 本次同步基于 `dsh-plugin-template` 提交 `e139547` 与 `f6e419f`，历史已归档 `specs/034-*` 中的过程记录保持原样不溯及改写。
- 用户已明确要求自主完成同步、推送分支、创建 PR、等待 CI 通过并合并及清理 worktree。
