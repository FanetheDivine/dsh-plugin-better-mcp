# Feature Specification: 升级 DSH 宿主到 0.4.0-alpha.1 并改用正规配置槽位写法

**Feature Branch**: `chore/038-upgrade-dsh-0-4-0`

**Created**: 2026-12-24

**Status**: Draft

**Input**: User description: "升级到最新版本 改用正规写法 并进行实机测试"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 宿主依赖升级到最新 DSH 0.4.0-alpha.1 (Priority: P1)

维护者将插件的宿主与 vendored 依赖基线升级到 npm 上最新的 `@deepseek-ai/dsh@0.4.0-alpha.1`，确保锁文件依赖唯一、peer 依赖满足、全量构建与单元/产物测试通过。

**Why this priority**: 所有源码构建、类型检查、依赖约束检查以及隔离实机宿主安装都依赖 `package.json` 锁定的宿主版本。

**Independent Test**: 通过更新 `package.json`、`pnpm-workspace.yaml` 与 `pnpm-lock.yaml`，执行依赖一致性校验与全量门禁即可独立验证。

**Acceptance Scenarios**:

1. **Given** `package.json` 中的 `@deepseek-ai/dsh-*` 与 `@deepseek-ai/{cordis,cordis-plugin-loader,schemastery}` 已对齐 `0.4.0-alpha.1` 宿主发布，**When** 运行 `tests/dependency-versions.test.ts` 与 `pnpm peers check`、`pnpm dedupe --check`，**Then** 全部 `@deepseek-ai/dsh-*` 锁定唯一版本 `0.4.0-alpha.1`，全部 `@deepseek-ai/*` 锁文件条目唯一且列入 `minimumReleaseAgeExclude` `[Unit: Function I/O]`。
2. **Given** 依赖已安装，**When** 运行 `pnpm format && pnpm run full-check`，**Then** 类型检查、lint、源码测试、构建与产物测试全部通过 `[Unit: Function I/O]`。

---

### User Story 2 - 使用公开配置槽位与导航契约打开 MCP 面板 (Priority: P1)

用户点击侧栏底部的 MCP 入口按钮或打开插件详情页时，直接通过宿主公开 API `ctx.pluginNavigation.openBundle` 进入组合包详情页，在 `plugins.bundle.config` 槽位内直接展示配置面板，不再访问 `ui-plugin-manager` 私有 `store`。

**Why this priority**: 消除对宿主私有 `main` 槽位内部 `store` 的非公开耦合，使插件在 DSH `0.4.0-alpha.1` 及后续宿主版本中稳定工作。

**Independent Test**: 在隔离实机 DSH 中点击侧栏 MCP 入口按钮与打开插件详情页，验证页面直达组合包详情页内的 MCP 配置面板且控制台零报错。

**Acceptance Scenarios**:

1. **Given** 前端已注入 `slots`、`locale` 与 `pluginNavigation`，**When** 调用 `openPluginConfig(ctx)`，**Then** 只调用 `ctx.pluginNavigation.openBundle('dsh-plugin-better-mcp')`，不读取或修改 `main` 槽位私有 `store` `[Unit: Function I/O]`。
2. **Given** 隔离 DSH `0.4.0-alpha.1` 浏览器页面已加载插件，**When** 打开插件页选中本插件或点击侧栏 MCP 图标，**Then** 组合包详情页的设置标签页直接渲染 MCP 配置面板，可查看/保存配置且控制台无错误 `[Real-Device: DSH]`。

---

### User Story 3 - 隔离实机端到端验证 DSH 0.4.0-alpha.1 兼容与核心链路 (Priority: P1)

在四重隔离的 DSH `0.4.0-alpha.1` 真实宿主环境中验证插件装载、`mcp_manage` 会话可见性、配置热更新、工作区/共享服务器挂载与前端交互。

**Why this priority**: 升级宿主主版本后必须通过真实 DSH 宿主与浏览器端到端运行，确认类型与静态分析之外的实际运行与 UI 行为正确。

**Independent Test**: 按 `.dsh/skills/real-device-test` 执行隔离宿主安装、后端集成校验与 Playwright 浏览器验收。

**Acceptance Scenarios**:

1. **Given** 隔离 `DSH_HOME`、独立 profile 与独立测试工作区已按 `0.4.0-alpha.1` 就绪，**When** 执行实机后端校验脚本，**Then** 插件激活、工具声明无损、动态配置 `servers` 热更新与 `mcp_manage` 懒加载可见性控制全部通过 `[Real-Device: DSH]`。
2. **Given** 隔离 GUI 已启动并通过 Playwright 访问，**When** 执行浏览器端到端检查，**Then** 侧栏入口、插件页开关、组合包详情页 MCP 配置面板增改与会话工具调用均正常完成且零控制台/页面报错 `[Real-Device: DSH]`。

---

### Edge Cases

- `cordis`、`cordis-plugin-loader`、`schemastery` 在 `0.4.0-alpha.1` 中使用 `-alpha.3` 预发布后缀，`minimumReleaseAgeExclude` 必须同步更新为精确的 `@deepseek-ai/*` 锁文件版本，避免 `pnpm install` 被发布年龄策略拦截。
- 移除 `plugins.row.config` 改用 `plugins.bundle.config` 后，不再存在 `summary` 视图与 `ROW_KEY`，残留未用字典键或 CSS 类必须清理，且 `locale/zh.json` 与 `locale/en.json` 的 `meta.description` 继续承担包详情页描述展示。
- 实机测试环境必须严格遵守四重隔离约束，配置文件中禁止写入不存在的配置键（例如模板残留的 `prefix`）。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST 将 `package.json` 中全部 `@deepseek-ai/dsh-*` `devDependencies` 锁定到 `0.4.0-alpha.1`，并将 `@deepseek-ai/cordis`、`@deepseek-ai/cordis-plugin-loader`、`@deepseek-ai/schemastery` 对齐 `0.4.0-alpha.1` 宿主声明范围。
- **FR-002**: System MUST 同步更新 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 与 `pnpm-lock.yaml`，确保全部 `@deepseek-ai/*` 锁文件条目唯一、peer 依赖满足且通过 `tests/dependency-versions.test.ts`。
- **FR-003**: System MUST 将客户端配置页从 `plugins.row.config` 迁移至 `plugins.bundle.config`（以 `dsh-plugin-better-mcp` 为 `key`），在组合包详情页设置标签页直接渲染 `McpPanel`。
- **FR-004**: `openPluginConfig` MUST 仅调用公开的 `ctx.pluginNavigation.openBundle(PACKAGE_NAME)`，移除对 `ctx.slots.entries('main' as never)` 及私有 `store` 的访问。
- **FR-005**: System MUST 清理因迁移而不再使用的 `ROW_KEY`、`summary` 视图分支、多余字典键及 `.better-mcp-summary` 样式，保持中英文字典键集一致。
- **FR-006**: System MUST 同步更新归属技术文档（`docs/how-it-works.md`、`docs/known-risks.md`）以及面向本插件的隔离实机测试脚本，并在隔离 DSH `0.4.0-alpha.1` 上完成全量后端与浏览器实机验证。

### Key Entities

- **Bundle Config Slot (`plugins.bundle.config`)**: `ui-plugin-manager` 声明的按包名索引的配置槽位，宿主直接以 `view: 'page'` 在包详情设置页内渲染配置组件。
- **Plugin Navigation (`pluginNavigation.openBundle`)**: 宿主客户端提供的公开跨插件导航服务，接收包名参数并跳转到对应组合包详情页。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `pnpm format && pnpm run full-check`、`pnpm peers check` 与 `pnpm dedupe --check` 全部以退出码 0 通过。
- **SC-002**: `src/` 与 `tests/` 中不存在 `plugins.row.config`、对 `main` 槽位私有 `store` 的访问或未使用的 `summary` 残留。
- **SC-003**: 在四重隔离的 `@deepseek-ai/dsh@0.4.0-alpha.1` 实机环境下，后端脚本与 Playwright 浏览器端到端脚本全部 `PASS`，控制台 `console.error` 与 `pageerror` 均为 0。

## Assumptions

- npm 注册表上当前最新公开可用的 DSH 版本为 `@deepseek-ai/dsh@0.4.0-alpha.1`（高于 `latest` 标签的 `0.3.0-rc.4` 与 `next` 标签的 `0.3.0-rc.5`）。
- 用户此前已确认采纳 `plugins.bundle.config` + `openBundle` 作为正规写法。
- `dsh-plugin-better-mcp` 本身保持单行包结构，无需二级行配置页面。
