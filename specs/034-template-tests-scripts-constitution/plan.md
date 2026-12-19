# Implementation Plan: 迁移模板测试优化、隔离实机脚本、轮询脚本与宪章 v3.0.0

**Branch**: `refactor/034-template-tests-scripts-constitution` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/034-template-tests-scripts-constitution/spec.md`

**Status**: Approved

## Open Decisions

<!-- All implementation choices resolved from codebase exploration and template commit 3658e9f. -->

## Clarifications

### Session 2026-12-20

- [D-001] 保留并补强 `tests/client.test.ts` 的纯前端逻辑函数与 `startStatusPolling` 测试，删除不合规的 `makeClientCtx`、`renderToStaticMarkup`、`CLIENT_STYLES`、静态文案、源码字符串检查与 mock 自测用例。
- [D-002] 删除不适用的模板 `run-test.mjs` 与 `browser-test.mjs`，将 A1 隔离与 dist 哈希断言迁入 `mcp-cases.mjs`，并全面重构 `better-mcp` 实机脚本为四重隔离。
- [D-003] 宪章版本号从 `3.2.0` 升级至 `4.0.0`（对齐模板 v3.0.0），同时保留本项目原则 I 的传递依赖锁定规则并补齐 `peerDependencies` 下界规则。

## Review Record

- 2026-12-20 | Decision: Approved | Scope: current full document | Open items: none | Risks: none（按用户自主交付指令与模板 commit `3658e9f` 推进）

## Summary

将 `dsh-plugin-template` commit `3658e9f` 的测试体系重构、四重隔离实机测试脚本、克制输出轮询脚本与宪章治理体系迁移到 `dsh-plugin-better-mcp`，同时保留本项目真实业务测试与实机 MCP 用例并修复遗留配置与脚本缺陷。

## Technical Context

**Language/Version**: TypeScript 6.0 / Node.js >= 24.9 / Bash（`.specify/scripts/` 与 `.dsh/skills/real-device-test/scripts/`）

**Primary Dependencies**: Vitest 4.1、Playwright 1.65、`yaml` ^2.9.1、`@deepseek-ai/dsh-*` `0.3.0-rc.1`、`gh` CLI

**Storage**: 单元测试使用隔离临时目录并清理；实机测试使用隔离临时 `DSH_HOME`、`RDT_HOST_CACHE` 与独立 `test-workspace`

**Testing**: `pnpm test:code`、`pnpm test:dist`（`full-check`）、非 TTY 轮询脚本模拟验证、四重隔离实机验证

**Target Platform**: Windows Git Bash / Linux / macOS

**Project Type**: DSH 插件（宿主入口 `dist/index.mjs` + 浏览器入口 `dist/client.js`）

**Performance Goals**: 纯 Node 单测确定性快速运行；轮询脚本在未变周期零输出

**Constraints**: 保持 `@deepseek-ai/dsh-*` 版本为 `0.3.0-rc.1`；不引入 DOM 模拟库；保留旧 Spec Kit 主体流程

**Scale/Scope**: 删除 6 个非插件/静态/bundle 测试文件，重构 `tests/client.test.ts` 与 `tests/helpers.ts`，新增 3 个轮询脚本、`gui-down.sh` 与 2 个测试文件，改造全套实机脚本，升级宪章与文档

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 状态 | 说明 |
| --- | --- | --- |
| I. 宿主依赖版本 | PASS | 保持 `@deepseek-ai/dsh-*` 为 `0.3.0-rc.1`；新增非 `@deepseek-ai/*` devDependency `yaml`；`dependency-versions.test.ts` 加固本原则 |
| II. 测试同步（3.2.0 → 4.0.0） | DEVIATION（见 Complexity Tracking） | 现行 3.2.0 要求使用模拟 `ctx`；本次同步将宪章升级至 4.0.0（对齐模板 v3.0.0），仅测试插件逻辑与发布防线 |
| III. 文档结构 | PASS | 按 `data-model.md` 单一归属映射更新 `docs/` 与 `CHANGELOG.md` |
| IV. 质量门禁 | PASS | 交付前通过 `pnpm format && pnpm run full-check`；同步升级原则 IV 门禁 |
| V. 公开引用 | PASS | 全部文件仅使用公网 URL、仓库相对路径、占位符路径或回环地址 |
| VI. 前端 UI 风格 | N/A | 本次不修改前端 UI 组件视觉与交互实现 |
| VII. 脚本输出克制（新增） | PASS | 新增轮询脚本与改造后实机脚本严格满足三点克制输出契约 |

## Project Structure

### Documentation (this feature)

```text
specs/034-template-tests-scripts-constitution/
├── spec.md
├── checklists/requirements.md
├── research.md
├── data-model.md
├── quickstart.md
├── plan.md
└── tasks.md
```

### Source Code & Governance Files (repository root)

```text
package.json                                 # 新增 yaml devDependency，修复 release 顺序
tsdown.config.ts                             # 导出 HOST_ENTRIES 与 CLIENT_BUNDLE_FILES
vitest.config.ts                             # DIST_TESTS 仅含 package-pack.test.ts，启用 clearMocks/restoreMocks
.specify/
├── constitution.md                          # 升级至 4.0.0（对齐模板 v3.0.0）
├── templates/tasks-template.md              # 移除 Tests are OPTIONAL
└── scripts/{wait-pr-checks,wait-pr-merge,wait-ci-run}.sh # 新增克制输出轮询脚本
.dsh/skills/
├── speckit-tasks/SKILL.md                   # 移除 Tests are OPTIONAL 冲突表述
├── speckit-worktree-finish/SKILL.md         # full-check 门禁 + 调用 wait-pr-checks/wait-pr-merge
├── release/SKILL.md                         # full-check 门禁 + 调用 wait-ci-run + 修正包名
└── real-device-test/                        # 强制四重隔离，新增 gui-down.sh，移除模板 run-test/browser-test
tests/                                       # 删除 6 个不合规测试，重构 client.test.ts/helpers.ts/dist-freshness/package-pack，新增 pack-report/dependency-versions
docs/{development,i18n,known-risks}.md       # 同步测试清单、命令、脚本清单与隔离实机说明
CHANGELOG.md                                 # 记录本次变更
```

**Structure Decision**: 沿用仓库现有扁平布局，不新增额外层级或模拟依赖。

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --- | --- | --- |
| 偏离现行宪章 3.2.0 原则 II「单元测试 MUST 使用 `tests/helpers.ts` 的模拟 `ctx`」 | 迁移模板 commit `3658e9f` 重构测试体系，删除前端假 `ctx`（`makeClientCtx`）、伪渲染与非插件脚本测试，并同步将宪章升级至 4.0.0（对齐模板 v3.0.0） | 继续保留 `makeClientCtx`、`renderToStaticMarkup` 与 shell 测试会违背五项测试原则 |
