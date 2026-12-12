# Research: 升级 DSH 依赖至 0.3.0-rc.1

## 目标版本与依赖对齐

- **Decision**: 将全部 `@deepseek-ai/dsh-*` 依赖从 `0.2.2-rc.5` 升级到 `0.3.0-rc.1`（npm `next` 标签，当前最新版本），并将配套 `@deepseek-ai/*` 与 React 依赖对齐到 `@deepseek-ai/dsh@0.3.0-rc.1` 声明版本。
- **Rationale**: 宪章原则 I 要求全部 `@deepseek-ai/dsh-*` 锁定同一确切版本，其他 `@deepseek-ai/*` 依赖使用宿主 `dependencies` 声明版本，全部 `dsh-*` 包以 `<包名>@<版本>` 列入 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude`。
- **Alternatives Considered**: 保持 `0.2.2-rc.5`（`latest` 标签）无法满足升级到最新版本的用户要求；选择 `0.3.0-alpha.1` 早于 `0.3.0-rc.1`。

### 依赖版本对照

| 依赖 | 当前版本 | 目标版本 | 依据 |
| --- | --- | --- | --- |
| `@deepseek-ai/dsh-*`（20 个包） | `0.2.2-rc.5` | `0.3.0-rc.1` | 宿主最新 RC 版本 |
| `@deepseek-ai/cordis` | `~4.1.0` | `~4.2.0` | `dsh@0.3.0-rc.1` `dependencies` |
| `@deepseek-ai/cordis-plugin-loader` | `~1.1.0` | `~1.2.0` | `dsh@0.3.0-rc.1` `dependencies` |
| `@deepseek-ai/schemastery` | `~3.19.0` | `~3.20.0` | `dsh@0.3.0-rc.1` `dependencies` |
| `zod` | `4.6.6` | `4.6.6` | `dsh-agent@0.3.0-rc.1` `dependencies` |
| `react` / `react-dom` | `^18.3.1` | `^19.3.1` | `v0.2.3-alpha.2/react-19-client-runtime` |
| `@types/react` / `@types/react-dom` | `~18.3.1` / `~18.3.0` | `~19.3.0` | `v0.2.3-alpha.2/react-19-client-runtime` |

## 宿主破坏性变更核查

核查 `@deepseek-ai/dsh@0.3.0-rc.1` 内置 `docs/upgrade-guide/` 及相关包源码与类型声明，影响本插件的变更如下。

1. **工具注册表重构（`v0.2.3-alpha.2/tool-registry-roots`）**:
   - **Decision**: 将 `src/visibility.ts` 的 `ctx.tools.schemas()` 与 `src/workspace-proxy.ts` 的 `ctx.tools.definitions()` 替换为安全的 `ctx.tools.getAll()` 读取；同时捕获 `ToolRegistryUnavailableError`（`code === 'TOOL_REGISTRY_UNAVAILABLE'`）并回退为空数组，待根注册表挂载后由 `tools/change` 触发重算。
   - **Rationale**: `0.3.0-rc.1` 移除 `schemas()` 与 `definitions()`，改由选中的根注册表通过 `getAll()` / `get()` 暴露条目；在默认 `NativeToolRegistry` 下，`ctx.tools.getAll()` 返回全部可见 `ToolDefinition`。
   - **Alternatives Considered**: 若未处理 `ToolRegistryUnavailableError`，在无根注册表的初始化间隙或精简测试环境下会直接抛错。
   - **Testing Impact**: `tests/helpers.ts`、`tests/visibility.test.ts`、`tests/workspace-proxy.test.ts` 以及实机测试脚本 `.dsh/skills/real-device-test/scripts/mcp-cases.mjs` 与 `visibility-cases.mjs` 需从 `schemas()`/`definitions()` 迁移到 `getAll()`。

2. **客户端 React 19 升级（`v0.2.3-alpha.2/react-19-client-runtime`）**:
   - **Decision**: 升级 `react`、`react-dom`、`@types/react`、`@types/react-dom` 至 19.3 系列；将 `src/client/*.tsx` 中的全局 `JSX.Element` 改为 `React.JSX.Element`（导入 `type { JSX } from 'react'` 或 `ReactNode`），保持 `useRef` 带显式初始值（如 `useRef<T>(null)`）。
   - **Rationale**: React 19 类型移除全局 `JSX` 命名空间。
   - **Alternatives Considered**: 无。

3. **动态客户端包与 Slot 标准 props（`v0.2.3-alpha.2/client-packages-dynamic-plugins`、`responsive-standard-props`、`theme-standard-prop`）**:
   - **Decision**: 将 `src/client/` 与 `tests/` 中对 `@deepseek-ai/dsh-client-ui-slots` 的导入统一至 `@deepseek-ai/dsh-client-ui-slots/client`（包括 `declare module '@deepseek-ai/dsh-client-ui-slots/client'`）。本插件客户端组件未使用 `useMediaQuery`/`useMobile`/`useTheme`，但需验证 `SlotComponent` 类型与 `tests/client.test.ts` 构造的 props 兼容性。
   - **Rationale**: 宿主发布包推荐 `<包名>/client` 写法；根入口在 Node 中改为空的 Host 入口。

4. **Session 投影与状态分离（`v0.2.3-alpha.4/session-state-map` 等）**:
   - **Decision**: 核查 `ctx.sessionProjections.register(catalogProjection)` 与 `instructionProjection` 的类型与运行契约；`tests/helpers.ts` 保持对 `sessionProjections` 的兼容模拟。
   - **Rationale**: `0.3.0-rc.1` 保留 `ctx.sessionProjections.register()` 与 `ProjectionHandle.stateOf(session)` 接口，仅内部状态归属调整到 `ctx.sessionData`。

5. **Node.js 版本要求（`v0.2.3-alpha.1/node-24-22-3`）**:
   - **Decision**: 核查本地 `pnpm install` 在当前 Node `v24.9.0` 下的表现；同步评估 `package.json` `engines.node` 与 `docs/development.md` 的 Node 版本说明。
   - **Rationale**: DSH `0.3.0-rc.1` 将 `engines.node` 提升至 `^24.22.3 || >=26.13.1`。若项目不开启 `engine-strict`，当前环境仍可执行安装与测试，需在文档与风险中如实记录。

6. **文档与实机测试脚本**:
   - **Decision**: 更新 `docs/host-service-dependencies.md`、`docs/known-risks.md`、`docs/development.md` 与 `CHANGELOG.md` 中过时的 `0.2.2-rc.5` / `rc.5` 描述；同步更新 `.dsh/skills/real-device-test/scripts/` 中过时的 `.schemas()` 调用并完成 `0.3.0-rc.1` 实机验证。
