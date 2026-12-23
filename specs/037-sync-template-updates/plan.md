# Implementation Plan: 同步插件模板仓库最近两次更新

**Branch**: `chore/037-sync-template-updates` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

将插件模板 `dsh-plugin-template` 最近两次提交的有效变更同步至 `dsh-plugin-better-mcp`：将 `wait-ci-run.sh` 从 `.specify/scripts/` 移入 `.dsh/skills/release/scripts/`，新增 `wait-npm-version.sh`，更新 `.dsh/skills/release/SKILL.md` 与 `docs/development.md`；在 `package.json` 的 `scripts.dev` 与 `scripts.build` 中为 `tsdown` 添加 `--logLevel warn`；同步更新 `CHANGELOG.md`，同时完整保留本仓库全部专有配置与文档。

## Technical Context

**Language/Version**: Bash / JSON / Markdown / Node.js ESM (`^24.22.3 || >=26.13.1`, pnpm 11.7.0)

**Primary Dependencies**: `tsdown` (`^0.22.14`), `npm` CLI (`NPM_BIN` 可覆盖), `gh` CLI (`WORKTREE_GH` 可覆盖)

**Storage**: 仓库跟踪文件（`.dsh/skills/release/`、`docs/development.md`、`package.json`、`CHANGELOG.md`）

**Testing**: `bash -n` 语法检查、临时 mock `NPM_BIN` 烟雾验证、`diff -rq` 结构比对、`pnpm format && pnpm run full-check`

**Target Platform**: Windows Git Bash (MSYS2) / Linux CI (Node 24)

**Project Type**: DSH 插件流程脚本、构建脚本与文档同步

**Performance Goals**: N/A（静态脚本、npm scripts 参数与文档变更）

**Constraints**: 保留 `package.json`、`.specify/constitution.md`、`.github/workflows/ci.yml` 与 `docs/development.md` 中的本仓库专有内容；跟踪文件禁止包含本机绝对路径（宪章原则 V）

**Scale/Scope**: 涉及 `.dsh/skills/release/`（3 个文件）、`.specify/scripts/wait-ci-run.sh`（移出）、`docs/development.md`、`package.json` 与 `CHANGELOG.md`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. 宿主依赖版本**: PASS。不涉及 `@deepseek-ai/*` 依赖版本或 `pnpm-lock.yaml` 变动。
- **II. 测试原则**: PASS。不修改 `src/`，不新增禁止针对 shell 脚本或静态文案的单元测试；脚本通过 `bash -n` 与临时 mock 烟雾测试验证，构建与发包边界通过 `pnpm run full-check`（含 `test:code` 与 `test:dist`）验证；不涉及前端 UI、DOM 或宿主通信，不触发隔离实机测试。
- **III. 文档结构**: PASS。保持 `docs/development.md` 与 `.dsh/skills/release/SKILL.md` 单一职责归属，同步修订 `CHANGELOG.md` 的 `## Unreleased`。
- **IV. 质量门禁**: PASS。实施收口与交付前执行 `pnpm format && pnpm run full-check`。
- **V. 公开引用**: PASS。所有跟踪文件仅引用仓库相对路径与公网名称，禁止本机绝对路径。
- **VI. 前端 UI 风格**: PASS。不涉及前端 UI 变更。
- **VII. 脚本输出克制**: PASS。`wait-ci-run.sh` 与 `wait-npm-version.sh` 均按启动单行、变化单行、未变周期 0 输出及终态单行规则输出；`tsdown --logLevel warn` 进一步抑制构建冗余 info 输出。

## Project Structure

### Documentation (this feature)

```text
specs/037-sync-template-updates/
├── spec.md              # 需求规格
├── research.md          # 差异调研与技术决策
├── plan.md              # 本实现计划
├── quickstart.md        # 端到端验证步骤
└── tasks.md             # 分阶段任务清单
```

### Source Code (repository root)

```text
.dsh/skills/release/
├── SKILL.md                    # 更新脚本相对路径、步骤 5 与失败处理表
└── scripts/
    ├── wait-ci-run.sh          # 从 .specify/scripts/ 移入
    └── wait-npm-version.sh     # 新增 npm 版本轮询脚本
docs/development.md             # 移除「维护 worktree 与轮询脚本」节的 wait-ci-run.sh 条目
package.json                    # scripts.dev 与 scripts.build 为 tsdown 添加 --logLevel warn
CHANGELOG.md                    # 修订 ## Unreleased 的 ### Added 与 ### Changed
```

**Structure Decision**: 仅修改上述目标文件与目录，保留仓库其余脚本、源码、测试与配置。

## Complexity Tracking

无宪章偏离。
