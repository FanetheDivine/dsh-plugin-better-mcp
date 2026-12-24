# Feature Specification: 统一 release skill 脚本调用路径

**Feature Branch**: `fix/039-release-skill-paths`

**Created**: 2026-12-24

**Status**: Approved

**Input**: User description: "同步模板仓库 dsh-plugin-template 提交 e3f9322a619f9cd2e876412ae75e9d659ce5f9a0：将 .dsh/skills/release/SKILL.md 中的 ./scripts/wait-ci-run.sh 与 ./scripts/wait-npm-version.sh 改为仓库根目录相对路径，并更新 CHANGELOG.md。"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 统一 release skill 命令块中的脚本路径 (Priority: P1)

维护者在仓库主工作区执行 `/release` 流程时，`.dsh/skills/release/SKILL.md` 中 `sh` 代码块的脚本调用路径直接以仓库根目录为基准，无需在执行前再根据 skill 基目录改写，也不会与 `.specify/scripts/sync-main.sh` 等仓库根相对路径或仓库根目录的 `scripts/` 目录混淆。

**Why this priority**: 仓库根目录已存在 `scripts/` 目录，且其余 skill（`speckit-worktree-create`、`speckit-worktree-finish`、`real-device-test`）的命令块全部以仓库根目录为路径基准；修正 `release` skill 的命令路径可直接消除执行报错与约定冲突。

**Independent Test**: 检查 `.dsh/skills/release/SKILL.md` 中两个脚本调用命令均指向仓库根相对路径 `.dsh/skills/release/scripts/` 下实际存在的脚本文件，核对 `CHANGELOG.md` 的 `## Unreleased` 记录本次变更，并在仓库根目录执行两个脚本 `--help` 与 `pnpm format && pnpm run full-check` 全部通过。

**Acceptance Scenarios**:

1. **Given** 维护者位于仓库主工作区根目录并加载 `release` skill，**When** 按 `.dsh/skills/release/SKILL.md` 步骤 4 与步骤 5 执行 CI 等待与 npm 版本轮询命令，**Then** 命令块使用 `.dsh/skills/release/scripts/wait-ci-run.sh <run-id>` 与 `.dsh/skills/release/scripts/wait-npm-version.sh`，且在仓库根目录直接执行时可正确解析到对应脚本文件。 `[Unit: N/A — 文档路径契约；通过脚本 --help 与全仓检查验证]`
2. **Given** `CHANGELOG.md` 当前为空模板 `# Changelog`，**When** 完成 `release` skill 路径统一，**Then** `CHANGELOG.md` 新增 `## Unreleased` 条目准确记录本次同步变更，已归档历史文件 `changelogs/CHANGE.0.1.12.md` 保持原样。 `[Unit: N/A — 文档一致性核对]`

---

### Edge Cases

- 在主工作区根目录直接复制执行命令块时，路径不依赖 `cd` 进入 `.dsh/skills/release/`，也不与根目录 `scripts/release-archive.mjs` 冲突。
- 仅修改 `.dsh/skills/release/SKILL.md` 与 `CHANGELOG.md`，不改动 `.dsh/skills/release/scripts/` 下的脚本逻辑与输出契约，不影响 `tests/` 插件行为测试或构建产物。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `.dsh/skills/release/SKILL.md` 步骤 4 与步骤 5 的 `sh` 代码块 MUST 使用仓库根目录相对路径 `.dsh/skills/release/scripts/wait-ci-run.sh` 与 `.dsh/skills/release/scripts/wait-npm-version.sh`。
- **FR-002**: `.dsh/skills/release/SKILL.md` 引用的全部仓库内路径 MUST 指向实际存在的文件，并遵守 `.specify/constitution.md` 原则 V（仅使用仓库内相对路径或公开引用）。
- **FR-003**: `CHANGELOG.md` MUST 在 `## Unreleased` 下记录本次同步 `dsh-plugin-template` 提交 `e3f9322` 的变更，同时保持历史归档文件 `changelogs/CHANGE.0.1.12.md` 不变。
- **FR-004**: 仓库交付门禁 `pnpm format && pnpm run full-check` MUST 退出码为 0。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `.dsh/skills/` 下全部 `SKILL.md` 的 `sh` 命令块均统一使用仓库根目录相对路径，不再出现需按 skill 基目录二次解析的 `./scripts/` 路径。
- **SC-002**: `.dsh/skills/release/SKILL.md` 引用的两个脚本路径在仓库根目录可直接定位到对应文件并成功执行 `--help`，且 `CHANGELOG.md` 已记录本次变更。
- **SC-003**: `pnpm format && pnpm run full-check` 执行退出码为 0。

## Assumptions

- 本次同步仅修改 `.dsh/skills/release/SKILL.md` 与 `CHANGELOG.md`，不调整 `wait-ci-run.sh` 和 `wait-npm-version.sh` 的脚本位置或参数接口。
- 已归档历史版本日志 `changelogs/CHANGE.0.1.12.md` 与历史 `specs/` 目录保持原样。
- `.dsh/skills/real-device-test/SKILL.md` 中 Markdown 文档链接（`references/cases.md`）已符合 `<skill_resources>` 约定，不在本次修改范围内。
