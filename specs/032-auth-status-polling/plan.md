# Implementation Plan: 待鉴权图标纯警告色与 10 秒状态轮询

**Branch**: `feat/032-auth-status-polling` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/032-auth-status-polling/spec.md`

**Status**: Waived

## Open Decisions

- 无待确认决策。

## Clarifications

### Session 2026-12-18

- [P-001] Q: 规划与后续实施如何推进？ -> A: 用户要求「都按推荐，后续自行实现」并「合并 PR 并发版」，规划评审记录为 `Waived`。

## Review Record

- 2026-12-18 | Decision: Waived | Scope: current full document | Open items: none | Risks: 轮询间隔延长至 10 秒后，外部授权完成后的界面状态自动刷新存在最长约 10 秒延迟。

## Summary

在 `src/client/ui.tsx` 移除侧栏待鉴权图标的呼吸动画与投影滤镜规则，保留 `--dsw-alias-state-warn-primary` 纯警告色前景色；在 `src/client/panel.tsx` 将 `STATUS_POLL_INTERVAL_MS` 调整为 `10_000`；同步更新 `tests/client.test.ts`、`docs/how-it-works.md` 与 `CHANGELOG.md`。

## Technical Context

**Language/Version**: TypeScript 6.0，Node.js 24+

**Primary Dependencies**: React 19、Cordis、DSH 0.3.0-rc.1 基线、Vitest 4、tsdown、Biome

**Storage**: N/A

**Testing**: Vitest 源码测试与产物测试，`pnpm check` 与 `pnpm full-check`

**Target Platform**: DSH Desktop / Web 客户端

**Project Type**: DSH 插件

**Performance Goals**: 空闲状态轮询间隔为 10 秒，请求保持串行不重叠

**Constraints**: 沿用宿主 `--dsw-*` 主题令牌；不新增依赖；保持 `startStatusPolling` 立即读取与卸载清理语义

**Scale/Scope**: `src/client/ui.tsx`、`src/client/panel.tsx`、`tests/client.test.ts`、`docs/how-it-works.md`、`CHANGELOG.md`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 结果 | 依据 |
| --- | --- | --- |
| I. 宿主依赖版本 | PASS | 不修改任何 `@deepseek-ai/*` 依赖与锁文件 |
| II. 测试同步 | PASS | 同步更新 `tests/client.test.ts` 验证纯警告色静态样式与 10 秒轮询时序 |
| III. 文档结构 | PASS | 同步 `docs/how-it-works.md` 中的侧栏表现与轮询间隔说明，并在推送前更新 `CHANGELOG.md` |
| IV. 质量门禁 | PASS | 变更后执行 `pnpm format && pnpm check` 与 `pnpm full-check` |
| V. 公开引用 | PASS | 仅使用仓库内相对路径 |
| VI. 前端 UI 风格 | PASS | 微调现有侧栏动作按钮，继续使用宿主主题令牌 `--dsw-alias-state-warn-primary` |

复核：全部原则通过，无偏离项。

## Project Structure

### Documentation (this feature)

```text
specs/032-auth-status-polling/
├── checklists/
│   └── requirements.md
├── spec.md
├── research.md
├── data-model.md
├── quickstart.md
├── plan.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
└── client/
    ├── ui.tsx               # 移除呼吸动画与投影，保留纯警告色前景色
    └── panel.tsx            # 将 STATUS_POLL_INTERVAL_MS 设为 10_000
tests/
└── client.test.ts           # 同步样式与 10 秒轮询测试断言
docs/
└── how-it-works.md          # 同步侧栏样式与 10 秒轮询说明
CHANGELOG.md                 # 补充本分支变更条目
```

**Structure Decision**: 沿用现有插件单包结构，在客户端样式、轮询调度、对应单元测试与技术文档中完成最小改动。

## Complexity Tracking

无偏离项。
