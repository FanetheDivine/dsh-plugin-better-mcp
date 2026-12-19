# Research: 迁移模板测试优化、隔离实机脚本、轮询脚本与宪章 v3.0.0

## External References

- 参考基线：`D:\Git\self\dsh-plugin-template` commit `3658e9f`（`refactor: optimize template tests, isolated real-device scripts, polling scripts, and constitution v3.0.0`）。

## Repository Findings

### 1. 测试体系现状（`tests/`）

| 文件 | 现状 | 处置 |
| --- | --- | --- |
| `tests/gui-up.test.ts` | 使用 `PATH` 桩测 `gui-up.sh` shell 脚本 | 删除 |
| `tests/sync-main.test.ts` | 测试 `sync-main.sh` shell 脚本 | 删除 |
| `tests/worktree-extension.test.ts` | 测试 worktree shell 脚本 | 删除 |
| `tests/release-archive.test.mjs` | 测试 `scripts/release-archive.mjs` | 删除 |
| `tests/metadata.test.ts` | 校验 `locale/*.json` 静态键集、换行、描述原文与禁用字符 | 删除 |
| `tests/client-bundle.test.ts` | 读取 `dist/client.js` 断言注册片段与字符串 | 删除 |
| `tests/client.test.ts` | 混合前端纯逻辑函数测试（`hasPendingAuthorization`、`statusParts`、`groupWorkspaceInstances`、`filterWorkspaceInstances`、`startStatusPolling`、`server-form` 解析校验转换）与不合规的 `makeClientCtx`、`renderToStaticMarkup`、`CLIENT_STYLES`、静态文案、`readFileSync` 及 `openPluginConfig` mock 测试 | 保留并补强纯前端逻辑与定时边界测试，移除其余不合规段落 |
| `tests/helpers.ts` | 含 `makeCtx`/`makeAgent`/`volatile` 及已废弃的 `makeClientCtx`/`translate`/`textBlock` | 清理客户端桩与死代码；改进 `effect()`/`on()` 真实注销与逆序 `_dispose()` |
| `tests/support/primitives.ts` | 导出 JSX 组件与 `form-model.ts` | 仅保留 `form-model.ts` 导出 |
| `tests/support/dist-freshness.ts` | 硬编码 4 个 `BUILD_PRODUCTS` | 从 `tsdown.config.ts` 与 `package.json` `exports` 动态派生全量产物清单，保留 `src/` 缺失容错 |
| `tests/dist-freshness.test.ts` | 硬编码 `PRODUCT_FILES` | 改用 `expectedBuildProducts()` 并补强 `exportDistTargets`、嵌套源码与固定配置文件过期测试 |
| `tests/package-pack.test.ts` | 内联报告解析、含 `dist/client.js` 字符串断言、硬编码产物列表 | 改用 `expectedBuildProducts`、`declaredStaticExportPaths` 与 `packedFilePaths`，校验进出包边界（含 `icon.svg`、禁止 `docs/`/`worktrees/` 等内部目录） |
| `tests/support/pack-report.ts` & `tests/pack-report.test.ts` | 缺失 | 从模板迁入并覆写边界用例 |
| `tests/dependency-versions.test.ts` | 缺失 | 从模板迁入，用 `yaml` 解析 `pnpm-workspace.yaml` 与 `pnpm-lock.yaml`，并加严校验全部锁定的 `@deepseek-ai/*` 传递依赖均列入 `minimumReleaseAgeExclude` |
| `tests/plugin.test.ts` | 覆盖 `apply` 接线、热重载与资源守卫 | 补强 `src/utils.ts` 纯函数（`isRecord`、`asString`、`asNumber`、`isPositiveInteger`、`isValidServerName`、`isLoopbackHttpUrl`、`grantId`、`escapeHtml`）输入输出与边界 |

### 2. 实机测试脚本现状（`.dsh/skills/real-device-test/`）

- `setup-env.sh`：当前默认写 `~/.dsh`、复用全局 `dsh`、把 `$REPO` 注册为工作区、无 `--export` 且残留 `prefix: rdt` 配置块。需全面对齐模板四重隔离，并写入 `- id: better-mcp` 与 `servers: {}`，同时复制 `mcp-cases.mjs`、`visibility-cases.mjs`、`mcp-browser-cases.mjs`、`mock-provider.mjs`。
- `run-test.mjs` & `browser-test.mjs`：模板遗留 `demo_echo` 脚本，在本项目不可运行。移除该两份遗留文件，将 A1（四重隔离校验、锁版本对齐、`dist/index.mjs` SHA-256 哈希一致）合入 `mcp-cases.mjs`。
- `mcp-cases.mjs` & `visibility-cases.mjs`：补充强制 env 校验（`DSH_HOME`、`RDT_REPO`、`RDT_WORKSPACE`、`RDT_DSH_PKG`）与路径重叠守卫，会话 `meta.cwd` 改用 `RDT_WORKSPACE`，不再回退全局 `dsh`。
- `mcp-browser-cases.mjs`：补充隔离 env 校验与路径重叠守卫；保持 `B0`-`B4` 面板增删与插件行配置页验证及 `console.error` / `pageerror` 零报错断言。
- `gui-up.sh` & `gui-down.sh`：迁入模板跨平台端口探测、Node detached 启动精确 OS `gui.pid`、ANSI 剥离与失败清理机制。

### 3. 宪章、轮询脚本与旧 Spec 流程边界

- 现行 `.specify/constitution.md` 为 `3.2.0`：原则 I 已包含 `pnpm-lock.yaml` 传递依赖约束（与模板 v3.0.0 互补）。升级至 `4.0.0` 时保留原则 I 传递依赖条款并补齐 `peerDependencies` 下界条款，原则 II、IV、VII 与 Governance 门禁表对齐模板 v3.0.0。
- 用户指定本次任务沿用旧 spec 流程：保留 `.dsh/skills/speckit-{specify,clarify,plan,analyze,converge,implement,intake,checklist}/SKILL.md` 及 `checklists/requirements.md` 主体结构，仅更新 `.specify/templates/tasks-template.md`、`.dsh/skills/speckit-tasks/SKILL.md`、`.dsh/skills/speckit-worktree-finish/SKILL.md` 与 `.dsh/skills/release/SKILL.md`。
