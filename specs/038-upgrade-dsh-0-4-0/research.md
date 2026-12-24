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

*(To be populated in `/speckit-plan` Phase 0)*
