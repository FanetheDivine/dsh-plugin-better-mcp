# Data Model & Contracts: 迁移模板测试优化、隔离实机脚本、轮询脚本与宪章 v3.0.0

## 1. 测试分层模型

| 层级 | 执行入口 | 运行环境 | 覆盖范围 | 明确边界 |
| --- | --- | --- | --- | --- |
| 函数边界单元测试 | `pnpm test:code` | 纯 Node（Vitest `code` project） | 后端与前端纯函数、后端 `apply` 接线、`tests/support/`、`dependency-versions` | 零 DOM/JSX 渲染、零前端假 `ctx`、零 shell 脚本测试、零静态文案/元数据/CSS 断言、零宿主机探测 |
| 最小发布防线 | `pnpm test:dist` | 纯 Node（Vitest `dist` project） | `package-pack.test.ts` + `assertFreshDist` | 由 `tsdown.config.ts` 与 `package.json` `exports` 单一事实源派生，零 `dist/client.js` 字符串断言 |
| 四重隔离实机测试 | `.dsh/skills/real-device-test/` | 同版本独立 `@deepseek-ai/dsh@0.3.0-rc.1` + Playwright Chrome | `mcp-cases.mjs`（`A1`+`M1`-`M6`）、`visibility-cases.mjs`（`V0`-`V9`）、`mcp-browser-cases.mjs`（`B0`-`B4` + 0 error） | 全程隔离 `~/.dsh` 与项目仓库/worktree |

## 2. 轮询脚本契约（`.specify/scripts/wait-*.sh`）

| 脚本 | 输入 | 启动输出 | 状态变化输出 | 终态输出与退出码 |
| --- | --- | --- | --- | --- |
| `wait-pr-checks.sh` | `[--interval N] [--max-errors N] <PR>` | `[wait-pr-checks] waiting for PR #<PR> checks (interval=<N>s)` | 无检查时打印 1 次等待提示；检查变化时打印 `<pass>/<total> passed, <pending> pending (...)` | 全通过/跳过退出 `0`；任一 `fail`/`cancel` 逐项打印 `FAILED` 与链接并退出 `1`；连续错误达上限退出 `1` |
| `wait-pr-merge.sh` | `[--initial-interval N] [--long-interval N] [--switch-after N] [--max-errors N] <PR>` | stderr 打印基线信息 | stderr 在状态元组变化时打印 1 行 | stdout 打印 `MERGED` / `CLOSED <mergedAt>` / `CONFLICTING` / `FEEDBACK` 退出 `0`；错误超限退出 `1` |
| `wait-ci-run.sh` | `[--interval N] [--max-errors N] <run-id>` | `[wait-ci-run] waiting for run #<id> (interval=<N>s)` | `status` 变化时打印 `<name>: <status>` | `completed` 且 `success`/`skipped`/`neutral` 打印 `PASS` 退出 `0`；其余打印 `FAILED` 退出 `1` |

## 3. 实机测试四重隔离路径拓扑

| 实体 | 路径 | 不变量 |
| --- | --- | --- |
| `IsolatedHostCache` | `${RDT_HOST_CACHE:-<tmpdir>/dsh-rdt-host}/dsh-0.3.0-rc.1` | 不得与 `~/.dsh`、当前 worktree 或主仓库重叠 |
| `IsolatedDshHome` | `${RDT_RUN_ROOT:-<tmpdir>/dsh-rdt-runs/<profile>}/dsh-home` | 不得与 `~/.dsh`、当前 worktree 或主仓库重叠 |
| `IsolatedWorkspace` | `${RDT_RUN_ROOT}/test-workspace` | 不得与当前 worktree 或主仓库重叠 |
| `GuiPidFile` | `<dshHome>/profiles/<profile>/gui.pid` | 纯正整数真实 OS PID，由 `gui-up.sh` 写入、`gui-down.sh` 停止并移除 |

## 4. 文档单一归属映射

| 主题 | 唯一归属文档 |
| --- | --- |
| 依赖锁定、五项测试原则、交付门禁、脚本输出克制与 Spec 阶段门禁 | `.specify/constitution.md` |
| 命令、测试文件清单、worktree 与轮询脚本清单、文件地图 | `docs/development.md` |
| 国际化规范与验证命令 | `docs/i18n.md` |
| 宿主版本与隔离实机风险 | `docs/known-risks.md` |
| 四重隔离实机操作步骤与环境变量 | `.dsh/skills/real-device-test/SKILL.md` |
