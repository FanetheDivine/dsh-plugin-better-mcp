# Research: 升级 DSH 宿主到 0.4.0-alpha.1 并改用正规配置槽位写法

## External References

| Source | Public URL | Cached Path |
| --- | --- | --- |
| DSH v0.4.0-alpha.1 Release | [https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.4.0-alpha.1](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.4.0-alpha.1) | — |
| ui-plugin-manager 中文文档 | [https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/packages/client/ui-plugin-manager/README.zh.md](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/packages/client/ui-plugin-manager/README.zh.md) | — |
| ui-plugin-manager slot-contract | [https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/packages/client/ui-plugin-manager/src/client/slot-contract.ts](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/packages/client/ui-plugin-manager/src/client/slot-contract.ts) | — |
| ui-plugin-manager client index | [https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/packages/client/ui-plugin-manager/src/client/index.ts](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/packages/client/ui-plugin-manager/src/client/index.ts) | — |
| PluginManagerPage | [https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/packages/client/ui-plugin-manager/src/client/PluginManagerPage.tsx](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/packages/client/ui-plugin-manager/src/client/PluginManagerPage.tsx) | — |

## Repository Findings

- `package.json` 当前锁定全部 `@deepseek-ai/dsh-*` `devDependencies` 为 `0.3.0-rc.1`，同时锁定 `@deepseek-ai/cordis` (`~4.2.0`)、`@deepseek-ai/cordis-plugin-loader` (`~1.2.0`) 与 `@deepseek-ai/schemastery` (`~3.20.0`)。
- npm 最新版本为 `@deepseek-ai/dsh@0.4.0-alpha.1`（`alpha` tag）与 `@deepseek-ai/dsh-agent@0.4.0-alpha.1`；该版本宿主在 `dependencies` 中声明 `@deepseek-ai/cordis@~4.2.2-alpha.3`、`@deepseek-ai/cordis-plugin-loader@~1.2.2-alpha.3` 与 `@deepseek-ai/schemastery@~3.20.2-alpha.3`。
- `.specify/constitution.md` 原则 I 要求全部 `@deepseek-ai/dsh-*` 直接依赖锁定同一确切版本，vendored 子包与宿主声明一致，`pnpm-lock.yaml` 内全部 `@deepseek-ai/*` 保持版本唯一，且以 `<包名>@<版本>` 列入 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude`；`tests/dependency-versions.test.ts` 负责回归校验。
- `src/client/index.tsx` 当前通过 `plugins.row.config`（key `dsh-plugin-better-mcp#better-mcp`）注册行配置页，且 `openPluginConfig` 先调用 `ctx.pluginNavigation.openBundle(PACKAGE_NAME)`，再通过 `ctx.slots.entries('main' as never)` 读取 `ui-plugin-manager` 私有 `store` 设置 `kind: 'row'`。
- 按宿主 `ui-plugin-manager` 公开契约，单行组合包应使用 `plugins.bundle.config`（key `dsh-plugin-better-mcp`，仅接收 `view: 'page'`）注册配置页，导航只调用 `ctx.pluginNavigation.openBundle(PACKAGE_NAME)`。
- 迁移到 `plugins.bundle.config` 后，`ROW_KEY`、工作于 `plugins.row.config` 的 `view === 'summary'` 分支、`locales.ts` 中的 `summary` 键以及 `ui.tsx` 中的 `.better-mcp-summary` 样式均不再使用。
- `.dsh/skills/real-device-test/scripts/` 目前保留模板残留脚本（`prefix: rdt`、`demo_echo`、`ECHO_CASE`），缺少针对 `dsh-plugin-better-mcp` 真实宿主装载、配置页、侧栏入口、`mcp_manage` 与 OAuth/服务器管理的实机测试用例。

## Technical Decisions

### Decision 1: 宿主与 vendored 依赖升级版本

- **Decision**: 将 `package.json` `devDependencies` 中全部 `@deepseek-ai/dsh-*` 锁定为 `0.4.0-alpha.1`，将 `@deepseek-ai/cordis`、`@deepseek-ai/cordis-plugin-loader`、`@deepseek-ai/schemastery` 分别设为 `~4.2.2-alpha.3`、`~1.2.2-alpha.3`、`~3.20.2-alpha.3`（与 `@deepseek-ai/dsh@0.4.0-alpha.1` 一致），并同步更新 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 与 `pnpm-lock.yaml`。
- **Rationale**: npm 上 `@deepseek-ai/dsh` 最新发布为 `0.4.0-alpha.1`，其 vendored 依赖为 `4.2.2-alpha.3` / `1.2.2-alpha.3` / `3.20.2-alpha.3`；原有 `~4.2.0` 等范围在 semver 下不匹配 `-alpha.3` 预发布后缀。升级后运行 `pnpm peers check`、`pnpm dedupe --check` 与 `tests/dependency-versions.test.ts` 保证锁文件版本唯一。
- **Alternatives considered**: 升级到 `0.3.0-rc.4`（`latest` tag）或 `0.3.0-rc.5`（`next` tag）；因用户要求升级到最新版本（`0.4.0-alpha.1`），且已静态核查 `0.4.0-alpha.1` 对本插件无破坏性 API 变更，故直接对齐 `0.4.0-alpha.1`。

### Decision 2: 配置页槽位与跨插件导航正规写法

- **Decision**: 将配置页从 `plugins.row.config`（`ROW_KEY`）迁移至 `plugins.bundle.config`（`key: PACKAGE_NAME`），直接渲染 `<McpPanel t={t} variant="page" />`；`openPluginConfig(ctx)` 仅调用公开 API `ctx.pluginNavigation.openBundle(PACKAGE_NAME)`，移除对 `ctx.slots.entries('main' as never)` 及私有 `store` 的访问，并清理不再使用的 `ROW_KEY`、`view === 'summary'` 分支、`summary` 字典键与 `.better-mcp-summary` 样式。
- **Rationale**: 本插件仅含单一插件行 `better-mcp`，`ui-plugin-manager` 公开契约中 `plugins.bundle.config` 专为单组合包整体配置页设计，与 `ctx.pluginNavigation.openBundle` 配合即可一次直达面板，不依赖内部 `navigation-store`。
- **Alternatives considered**: 保留 `plugins.row.config` 并在侧栏点击后停留在组合包详情页等待用户二次点击进入行页面；操作链路多一步且没有必要，故采用 `plugins.bundle.config`。

### Decision 3: 隔离实机测试脚本适配 `better-mcp` 与 `0.4.0-alpha.1`

- **Decision**: 更新 `.dsh/skills/real-device-test/scripts/`（`setup-env.sh`、`mock-provider.mjs`、`run-test.mjs`、`browser-test.mjs`、`SKILL.md`），移除模板残留的 `prefix: rdt` 与 `demo_echo` 逻辑，改为验证 `better-mcp` 真实宿主装载、`servers` 热更新、`mcp_manage` 懒加载可见性控制、侧栏入口点击直达 `plugins.bundle.config` 面板以及增改服务器表单交互。
- **Rationale**: 现有实机脚本来自模板占位实现（注入未知键 `prefix: rdt` 会被 `better-mcp` 严格校验拒绝），必须适配真实插件与 `0.4.0-alpha.1` 宿主才能完成端到端验收。
- **Alternatives considered**: 仅手动启动 GUI 人工点击验证；缺少可复现的脚本化断言，不符合宪章原则 II 的实机验证要求。
