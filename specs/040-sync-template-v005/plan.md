# Implementation Plan: 同步模板仓库 v0.0.5 更新

**Branch**: `chore/040-sync-template-v005` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

## Summary

将 `dsh-plugin-template` 的 `v0.0.4 → v0.0.5` 变更（直接执行脚本、补齐 `.sh` 可执行权限、`real-device-test` CLI 简化与 `--clean`、以及 `.specify/scripts/` 与轮询脚本加固）同步到 `dsh-plugin-better-mcp`：全量更新 10 个无定制文件及权限位，三向合并 `.dsh/skills/real-device-test/SKILL.md`、`scripts/browser-test.mjs` 与 `scripts/setup-env.sh` 以保留本插件定制，更新 `CHANGELOG.md` 的 `## Unreleased`，并完成脚本校验与 `full-check`。

## Technical Context

**Language/Version**: Bash (`#!/usr/bin/env bash` / `#!/bin/bash`), JavaScript ESM (`.mjs`), Markdown

**Primary Dependencies**: Node.js 24+, Git, GitHub CLI (`gh` 仅运行时轮询), 无新增 npm 依赖

**Storage**: N/A

**Testing**: `bash -n`、直接执行 `--help`、临时目录行为验证、`pnpm format && pnpm run full-check`

**Target Platform**: Windows Git Bash (MSYS2) / Linux / macOS

**Project Type**: DSH 插件

**Performance Goals**: 轮询脚本每轮单次 Node 解析，减少 Windows 子进程开销

**Constraints**: 遵守 `.specify/constitution.md` 原则 I–VII，保留 `dsh-plugin-better-mcp` 全部专有定制与 `tests/` 范围约束

**Scale/Scope**: 修改 13 个模板同步文件（含 6 个脚本权限更新）与 `CHANGELOG.md`，共 14 个文件

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 检查结果 | 说明 |
| --- | --- | --- |
| I. 宿主依赖版本 | PASS | 不修改 `package.json` 与 `pnpm-workspace.yaml` |
| II. 测试原则（范围） | PASS | 原则 II 明确禁止测试仓库/工作流 shell 脚本与静态文案；不改动 `tests/`，通过 `bash -n`、`--help` 与临时隔离实测验证脚本 |
| II. 测试原则（单元测试） | PASS | 本次无插件后端或前端函数变更，函数边界清单为 N/A |
| II. 测试原则（确定性） | PASS | 保留全部现有确定性单元测试；脚本抽检使用临时隔离目录且用后清理 |
| II. 测试原则（实机验证） | PASS | 不涉及插件源码、前端 UI、DOM、宿主装载或前后端 HTTP 通信变更，隔离实机场景为 N/A |
| II. 测试原则（发布回归与升级提醒） | PASS | `.dsh/` 与 `.specify/` 均在 npm 发布排除列表内，`package-pack` 与 `full-check` 保持通过 |
| III. 文档结构 | PASS | 在 `CHANGELOG.md` 的 `## Unreleased` 记录本次模板同步变更，历史 `changelogs/` 与 `specs/` 保持原样 |
| IV. 质量门禁 | PASS | 交付前执行 `pnpm format && pnpm run full-check` |
| V. 公开引用 | PASS | 全部跟踪文件仅使用仓库内相对路径与公开引用，无本机绝对路径 |
| VI. 前端 UI 风格 | PASS | 不涉及前端 UI |
| VII. 脚本输出克制 | PASS | 同步的轮询与实机脚本遵循克制输出契约 |

Phase 1 设计复核：无新增违例，无需填写 Complexity Tracking。

## Project Structure

### Documentation (this feature)

```text
specs/040-sync-template-v005/
├── spec.md              # Feature specification (/speckit-specify)
├── research.md          # Exploration & technical research (/speckit-specify, /speckit-plan)
├── plan.md              # This file (/speckit-plan command output)
├── quickstart.md        # Phase 1 validation guide (/speckit-plan command)
└── tasks.md             # Task breakdown (/speckit-tasks command)
```

### Source Code (repository root)

```text
.dsh/skills/
├── real-device-test/
│   ├── SKILL.md                    # 三向合并：更新直接调用与 --clean 说明，保留插件用例表
│   ├── references/pitfalls.md      # 直接同步：移除 setup-env.sh 命令的 bash 前缀
│   └── scripts/
│       ├── browser-test.mjs        # 三向合并：更新 RDT_GUI_URL 报错提示路径，保留插件用例
│       ├── gui-down.sh             # 直接同步 + chmod +x：支持 --help / --clean 与缺省 RDT_PROFILE
│       ├── gui-up.sh               # 直接同步：支持 --help 与缺省 RDT_PROFILE，移除内部 bash 前缀
│       └── setup-env.sh            # 三向合并：合入 --profile / --help / 缺省 PWD，保留插件定制
└── release/scripts/
    ├── wait-ci-run.sh              # 直接同步 + chmod +x：每轮单次 Node 解析
    └── wait-npm-version.sh         # chmod +x：补齐 Git 可执行位

.specify/scripts/
├── create-worktree.sh              # 直接同步：推送远程占号前检查目标目录是否存在
├── finish-worktree.sh              # 直接同步：校验关联 worktree、core.longpaths、重试与清理顺序
├── sync-baseline.sh                # chmod +x：补齐 Git 可执行位
├── wait-pr-checks.sh               # 直接同步 + chmod +x：每轮单次 Node 解析
└── wait-pr-merge.sh                # 直接同步 + chmod +x：单次 Node 解析、初始 reviewDecision 与过滤 bot

CHANGELOG.md                        # 更新：在 ## Unreleased 记录本次模板同步变更
```

**Structure Decision**: 保持现有 `.dsh/skills/`、`.specify/scripts/` 与 `CHANGELOG.md` 布局，仅同步模板 `v0.0.5` 有效变更并保留 `dsh-plugin-better-mcp` 专有定制。

## Complexity Tracking

无偏离，不适用。
