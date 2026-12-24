# Implementation Plan: 升级 DSH 宿主到 0.4.0-alpha.1 并改用正规配置槽位写法

**Branch**: `chore/038-upgrade-dsh-0-4-0` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)

## Summary

将 `dsh-plugin-better-mcp` 的宿主与 vendored 依赖升级至 npm 最新 `@deepseek-ai/dsh@0.4.0-alpha.1`（对齐 `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`），把客户端配置页从 `plugins.row.config` 迁移为 `plugins.bundle.config` 并用 `ctx.pluginNavigation.openBundle` 取代对 `ui-plugin-manager` 私有 `store` 的访问，更新对应技术文档与隔离实机测试脚本后执行完整质量门禁与隔离实机端到端验证。

## Technical Context

**Language/Version**: TypeScript / Node.js `^24.22.3 || >=26.13.1`（ESM + CJS browser bundle）  
**Primary Dependencies**: `@deepseek-ai/dsh-*@0.4.0-alpha.1`、`@deepseek-ai/cordis@~4.2.2-alpha.3`、`@deepseek-ai/cordis-plugin-loader@~1.2.2-alpha.3`、`@deepseek-ai/schemastery@~3.20.2-alpha.3`（全部为宿主外部提供的 `devDependencies`；浏览器侧通过 `PLATFORM_MODULES` external）  
**Storage**: N/A（配置文件与凭据沿用现有方案）  
**Testing**: Vitest（`test:code` 与 `test:dist`）、`pnpm peers check`、`pnpm dedupe --check`、四重隔离实机测试（Node + Playwright Chrome）  
**Target Platform**: DSH Web / Desktop Host (`0.4.0-alpha.1`) + 浏览器客户端  
**Project Type**: DSH 插件（单包，含宿主与浏览器两侧）  
**Performance Goals**: 不引入额外轮询或阻塞；导航直达配置页无多余跳转  
**Constraints**: 严格遵守 `.specify/constitution.md` 原则 I–VII 与四重实机隔离约束  
**Scale/Scope**: 涉及 `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`、`src/client/{index.tsx,locales.ts,ui.tsx}`、`tests/client.test.ts`、`docs/{how-it-works.md,known-risks.md}` 与 `.dsh/skills/real-device-test/`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 检查结果 | 说明 |
| --- | --- | --- |
| I. 宿主依赖版本 | PASS | 全部 `@deepseek-ai/dsh-*` 锁定 `0.4.0-alpha.1`，cordis/loader/schemastery 与宿主一致，通过 `pnpm peers check`、`pnpm dedupe --check` 与 `tests/dependency-versions.test.ts` 验证唯一性与 `minimumReleaseAgeExclude` |
| II-1. 范围 | PASS | 测试限于插件函数逻辑、`package-pack` 与 `dependency-versions`，不测静态文案、README、shell 脚本或已删旧功能名 |
| II-2. 单元测试 | PASS | 在 `tests/client.test.ts` 为 `openPluginConfig`（依赖注入 `pluginNavigation.openBundle`）等纯逻辑补充边界断言；不用假 DOM 或 `renderToStaticMarkup` |
| II-3. 确定性 | PASS | 全部 `test:code` 用例不探测本机软件，通过依赖注入确定性执行 |
| II-4. 实机验证 | PASS | 使用隔离临时缓存安装 `@deepseek-ai/dsh@0.4.0-alpha.1`，独立 `DSH_HOME`、独立 profile 与工作区，执行后端 + Playwright 浏览器全流程 |
| II-5. 发布回归与升级提醒 | PASS | 执行 `pnpm run full-check`（含 `package-pack` 与产物新鲜度），并在最终汇报提醒实机结论与目标版本 `0.4.0-alpha.1` |
| III. 文档结构 | PASS | 同步更新归属文档 `docs/how-it-works.md` 与 `docs/known-risks.md`（不复述，保持单归属；遵循写作规范） |
| IV. 质量门禁 | PASS | 交付前通过 `pnpm format && pnpm run full-check` |
| V. 公开引用 | PASS | 所有提交文件仅含公网 URL 与仓库相对路径 |
| VI. 前端 UI 风格 | PASS | 复用现有 `McpPanel`、`ClientStyles` 与 `--dsw-*` 主题令牌，且采用宿主标准 `plugins.bundle.config` 槽位嵌入包详情页 |
| VII. 脚本输出克制 | PASS | `.dsh/skills/real-device-test/` 脚本保持阶段摘要与日志文件输出，非 TTY 安全，不刷新全表 |

## 函数边界与实机场景清单

### 函数边界清单

- `openPluginConfig(ctx)`：仅调用 `ctx.pluginNavigation.openBundle(PACKAGE_NAME)`；当 `pluginNavigation.openBundle` 抛出或未返回时保持直接透传，不访问 `ctx.slots.entries('main')`。
- `apply(ctx)`（`src/client/index.tsx`）：`locale` 注册字典、`plugins.bundle.config` 以 `PACKAGE_NAME` 为 key 直接渲染 `<McpPanel t={t} variant="page" />`、`sidebar.footer.action` 在 `slots` + `locale` + `pluginNavigation` 齐备时注册侧栏按钮。
- `zh` / `en`（`src/client/locales.ts`）：清理未用的 `summary` 键，保持两套键集严格一致。
- `tests/dependency-versions.test.ts`：对齐 `0.4.0-alpha.1` 后所有 `@deepseek-ai/*` 直接依赖与锁文件条目均精确匹配 `minimumReleaseAgeExclude`。

### 隔离实机场景

1. **A1 隔离装载与版本对齐**：独立缓存目录安装 `@deepseek-ai/dsh@0.4.0-alpha.1`，链接安装本插件并激活，`dist/index.mjs` 哈希与仓库一致。
2. **B1 热更新挂载与工具声明**：通过 `entry.update` 更新 `servers`（stdio/http 配置），`mcpManager` 正常注册，工具声明与 `mcp_manage` 可用。
3. **B2 懒加载会话可见性**：`lazy: true` 服务器初始不出现在模型请求工具列表中；调用 `mcp_manage` 设为 `active` 后工具进入请求；Turn 结束后恢复 `inactive`。
4. **C1 侧栏入口直达配置面板**：在隔离浏览器中点击侧栏底部 MCP 图标，验证页面跳转至插件页 `dsh-plugin-better-mcp` 详情并直接渲染配置面板，控制台/页面零报错。
5. **C2 插件页开关与面板增删改**：打开插件页确认插件已列出且启用，在配置面板新增、保存并删除一台测试服务器，验证写入 `cordis.patch.yml` 并同步状态，控制台/页面零报错。
6. **C3 对话工具卡片**：在独立工作区会话中触发 `mcp_manage` 调用并核对回复与工具卡片渲染，控制台零报错。

## Project Structure

### Documentation (this feature)

```text
specs/038-upgrade-dsh-0-4-0/
├── spec.md              # 功能规格
├── research.md          # 调研与技术决策
├── plan.md              # 本实现计划
├── quickstart.md        # 实机验证步骤与验收命令
├── contracts/
│   └── ui.md            # 客户端槽位与导航契约说明
└── tasks.md             # 任务拆分
```

### Source Code (repository root)

```text
package.json                                 # 升级 @deepseek-ai/* devDependencies
pnpm-workspace.yaml                          # 同步 minimumReleaseAgeExclude
pnpm-lock.yaml                               # 锁定唯一 @deepseek-ai/* 依赖树
src/client/
├── index.tsx                                # 迁至 plugins.bundle.config + openBundle
├── locales.ts                               # 移除未用的 summary 键
└── ui.tsx                                   # 移除未用的 .better-mcp-summary 样式
tests/
└── client.test.ts                           # 补充 openPluginConfig 边界单测
docs/
├── how-it-works.md                          # 更新浏览器运行时配置页槽位描述
└── known-risks.md                           # 更新宿主版本与前端槽位说明
.dsh/skills/real-device-test/
├── SKILL.md                                 # 更新适配 better-mcp 的阶段表格
└── scripts/
    ├── setup-env.sh                         # 移除模板 prefix: rdt，保留四重隔离
    ├── mock-provider.mjs                    # 适配 mcp_manage 实机用例脚本
    ├── run-test.mjs                         # 适配 better-mcp 后端用例
    └── browser-test.mjs                     # 适配侧栏直达与 bundle 配置面板浏览器用例
```

**Structure Decision**: 沿用现有单包前后端分离结构，不新增运行时依赖或新源文件。

## Complexity Tracking

无偏离宪章之处。
