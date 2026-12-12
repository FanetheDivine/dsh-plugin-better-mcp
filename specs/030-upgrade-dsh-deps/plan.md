# Implementation Plan: 升级 DSH 依赖至 0.3.0-rc.1

**Branch**: `chore/030-upgrade-dsh-deps` | **Date**: 2026-12-12 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/030-upgrade-dsh-deps/spec.md`

**Status**: Waived

## Open Decisions

*(None — all implementation decisions resolved from DSH `0.3.0-rc.1` package metadata/upgrade guides and user authorization.)*

## Clarifications

### Session 2026-12-12

- 根据 `spec.md` 澄清结果及用户指令（「自行推进，不用逐步等我确认」「实机测试现在可以跑了」「允许自行合并收尾、合并 PR」），本计划采用自动化推进并直接执行实机测试。

## Review Record

- 2026-12-12 | Decision: Waived | Scope: current full document | Open items: none | Risks: 目标宿主 `0.3.0-rc.1` 处于 rc 阶段且本地 Node 为 `v24.9.0`（低于宿主声明的 `^24.22.3`）；按用户要求跳过分步审批，以本地全量校验与 `0.3.0-rc.1` 实机测试验证。

## Summary

将插件全部 `@deepseek-ai/dsh-*` 依赖从 `0.2.2-rc.5` 升级至 `0.3.0-rc.1`，同步对齐 `@deepseek-ai/cordis`、`@deepseek-ai/cordis-plugin-loader`、`@deepseek-ai/schemastery` 与 React 19（`react` / `react-dom` `^19.3.1`、`@types/react` / `@types/react-dom` `~19.3.0`）以及 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude`。源码层面将 `ctx.tools.schemas()` 与 `ctx.tools.definitions()` 迁移为兼容 `ToolRegistryUnavailableError` 的 `ctx.tools.getAll()`，并将客户端类型迁移至 React 19 与 `@deepseek-ai/dsh-client-ui-slots/client`。随后同步更新单元测试、实机测试脚本与开发者文档，完成本地 `full-check` 与基于 `0.3.0-rc.1` 的实机测试后交付收尾。

## Technical Context

**Language/Version**: TypeScript 6.0.3 (ES2024 target), Node.js `>=24.9.0` (DSH `0.3.0-rc.1` declares `^24.22.3 || >=26.13.1`)

**Primary Dependencies**: `@deepseek-ai/dsh-*` `0.3.0-rc.1`, `@deepseek-ai/cordis` `~4.2.0`, `@deepseek-ai/cordis-plugin-loader` `~1.2.0`, `@deepseek-ai/schemastery` `~3.20.0`, `react` / `react-dom` `^19.3.1`

**Storage**: 宿主 `credentials` 服务、宿主 `configEditor`（写入 profile `cordis.patch.yml`）与内存池，无新增持久化格式

**Testing**: `vitest`（`code` 与 `dist` 两个项目）、`tsc --noEmit`、`biome check .`、`tsdown` 构建、`real-device-test` 实机测试

**Target Platform**: DeepSeek Harness (`0.3.0-rc.1`) Node Host 与 Web/Desktop 浏览器运行时

**Project Type**: DSH 插件（单个 npm 包，含宿主入口与浏览器入口）

**Performance Goals**: 保持现有构建产物外部化策略与零重复实例打包

**Constraints**: 严格遵循宪章原则 I-V 与 `AGENTS.md` 写作/开发流程规范；不得将 `cordis`、`schemastery`、`react` 等宿主共享模块打入产物

**Scale/Scope**: 涉及 `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`、约 6 个 `src/` 文件、相关 `tests/`、`.dsh/skills/real-device-test/scripts/` 与 `docs/` / `CHANGELOG.md`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

1. **I. 宿主依赖版本**: PASS — 全部 20 个 `@deepseek-ai/dsh-*` 锁定为 `0.3.0-rc.1`；`cordis` `~4.2.0`、`cordis-plugin-loader` `~1.2.0`、`schemastery` `~3.20.0`、`zod` `4.6.6` 与 `@deepseek-ai/dsh@0.3.0-rc.1` / `dsh-agent@0.3.0-rc.1` 声明一致；`pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 列出全部 20 个 `@deepseek-ai/dsh-*@0.3.0-rc.1`。
2. **II. 测试同步**: PASS — 同步更新 `tests/helpers.ts`、`tests/visibility.test.ts`、`tests/workspace-proxy.test.ts`、`tests/client.test.ts`（如需），保留 `tests/package-pack.test.ts` 回归打包内容，并在 `0.3.0-rc.1` 上执行实机测试、说明升级前后版本号。
3. **III. 文档结构**: PASS — 按归属更新 `docs/host-service-dependencies.md`、`docs/known-risks.md`、`docs/development.md` 与 `CHANGELOG.md`，不复述规则。
4. **IV. 质量门禁**: PASS — 变更完成后运行 `pnpm format && pnpm check` 与 `pnpm build`。
5. **V. 公开引用**: PASS — 不引入本地绝对路径或仓库外相对路径；临时验证目录清理且不进入 git。

## Project Structure

### Documentation (this feature)

```text
specs/030-upgrade-dsh-deps/
├── spec.md              # 需求规格
├── research.md          # Phase 0 调研结论
├── plan.md              # 本实现计划
├── quickstart.md        # 验证步骤
├── tasks.md             # 任务分解（由 speckit-tasks 生成）
└── real-device-report.md # 实机测试报告（阶段 4 生成）
```

### Source Code (repository root)

```text
package.json             # 升级 @deepseek-ai/* 与 React 19 依赖版本
pnpm-workspace.yaml      # 更新 minimumReleaseAgeExclude 至 0.3.0-rc.1
src/
├── visibility.ts        # ctx.tools.schemas() -> 安全读取 ctx.tools.getAll()
├── workspace-proxy.ts   # ctx.tools.definitions() -> 安全读取 ctx.tools.getAll()
├── workspace-presentation.ts # 核对提示注释与格式
└── client/
    ├── index.tsx        # React 19 类型与 /client 规范导入
    ├── panel.tsx        # React 19 类型与 /client 规范导入
    ├── server-form.tsx  # React 19 类型与 /client 规范导入
    ├── ui.tsx           # React 19 类型
    └── locales.ts       # /client 规范导入
tests/
├── helpers.ts           # 更新 FakeTools 模拟接口为 getAll()/get()
├── visibility.test.ts   # 同步测试桩
├── workspace-proxy.test.ts # 同步测试桩
└── client.test.ts       # 同步 /client 导入与 React 19 测试兼容性
.dsh/skills/real-device-test/scripts/
├── mcp-cases.mjs        # .schemas() -> .getAll()
└── visibility-cases.mjs # .schemas() -> .getAll()
docs/                    # 更新版本记录与说明
CHANGELOG.md             # 新增 0.3.0-rc.1 升级变更条目
```

**Structure Decision**: 单包仓库结构不变，在现有 `src/`、`tests/`、`.dsh/skills/real-device-test/scripts/` 与 `docs/` 内完成升级与适配，不新增业务模块。

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| 跳过 `speckit-clarify` 与 `speckit-plan` 的逐步人工审批停顿 | 用户要求：「自行推进，不用逐步等我确认」「允许自行合并收尾、合并 PR」 | 停顿等待逐步审批会违背用户明确指令 |
