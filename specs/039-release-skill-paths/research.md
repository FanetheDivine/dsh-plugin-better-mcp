# Research: 统一 release skill 脚本调用路径

## Repository Findings

- `.dsh/skills/release/SKILL.md` 第 9 行要求在 `main` 分支的主工作区（仓库根目录）执行，`git pull`、`pnpm i` 与 `pnpm run release` 均以仓库根目录为工作目录；第 28 行与第 34 行当前分别使用 `./scripts/wait-ci-run.sh <run-id>` 与 `./scripts/wait-npm-version.sh`。
- 两个发布轮询脚本实际位于 `.dsh/skills/release/scripts/wait-ci-run.sh` 与 `.dsh/skills/release/scripts/wait-npm-version.sh`，且仓库根目录存在同名的 `scripts/` 目录（含 `scripts/release-archive.mjs`）。
- 仓库其余包含脚本调用的 skill 均在 `sh` 代码块中使用仓库根目录相对路径：
  - `.dsh/skills/speckit-worktree-create/SKILL.md` 与 `.dsh/skills/speckit-worktree-finish/SKILL.md` 使用 `.specify/scripts/...`。
  - `.dsh/skills/real-device-test/SKILL.md` 在 `sh` 代码块中使用 `.dsh/skills/real-device-test/scripts/...`，仅在 Markdown 文档链接中使用相对 skill 基目录的 `references/cases.md`。
- 本仓库 `v0.1.12` 已归档历史条目至 `changelogs/CHANGE.0.1.12.md`，当前 `CHANGELOG.md` 仅包含 `# Changelog` 标题，需新增 `## Unreleased` 记录本次同步变更；已归档历史文件 `changelogs/CHANGE.0.1.12.md` 保持原样。
- 约束核对（`.specify/constitution.md`）：
  - 原则 II：禁止测试仓库或工作流 shell 脚本、静态文案；本次仅修改 skill 文档与 `CHANGELOG.md`，不改动插件源码或脚本逻辑，交付门禁为原则 IV 的 `pnpm format && pnpm run full-check`。
  - 原则 III：在特性分支推流与合并前同步更新 `CHANGELOG.md` 的 `## Unreleased`。
  - 原则 V：仓库内全部路径使用仓库相对路径，禁止本机绝对路径。
  - 原则 VII：`.dsh/skills/*/SKILL.md` 属于规范范围，命令片段保持简洁可读。

## Technical Decisions

### Decision 1: `release` skill 命令块路径基准

- **Decision**: 在 `.dsh/skills/release/SKILL.md` 的 `sh` 代码块中使用仓库根目录相对路径 `.dsh/skills/release/scripts/wait-ci-run.sh <run-id>` 与 `.dsh/skills/release/scripts/wait-npm-version.sh`，并在 `CHANGELOG.md` 的 `## Unreleased` 记录本次变更。
- **Rationale**: 与仓库内 `speckit-worktree-create`、`speckit-worktree-finish` 及 `real-device-test` 的 `sh` 命令块约定一致；命令在主工作区根目录执行时无需切换目录或改写路径，也避免了与仓库根目录 `scripts/` 混淆。
- **Alternatives considered**:
  - 维持 `./scripts/...` 并在文档中补充切换目录说明：与其余 skill 的仓库根基准冲突，且直接复制执行易报错。
  - 将两个脚本迁回 `.specify/scripts/`：两脚本仅为 `release` skill 专用，保留在 `.dsh/skills/release/scripts/` 内聚性更好。

