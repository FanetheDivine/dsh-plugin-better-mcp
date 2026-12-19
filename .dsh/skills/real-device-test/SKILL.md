---
name: real-device-test
description: 在真实 DSH 宿主上端到端测试本插件，验证插件在 DSH 中的实际表现时使用。
---

# real-device-test

在四重隔离的真实宿主中端到端验证插件装载、MCP 管理、会话可见性、热重载、面板交互与宿主漂移：

1. 使用与 `package.json` 锁定版本一致的独立 `@deepseek-ai/dsh` 包。
2. 使用独立临时 `DSH_HOME`，严禁读写本机 `~/.dsh`。
3. 每次测试建立独立 profile 与独立样本 `test-workspace`。
4. 严禁把插件仓库、worktree 或主仓库作为测试工作区。

用例随功能变化。推导方法与报告结构见 [cases.md](references/cases.md)。

## 阶段 0：准备

1. 在仓库运行 `pnpm format && pnpm run full-check`，确保 `dist/` 新鲜且源码与产物检查全通。
2. 确认本机已安装 Chrome（Playwright 使用 `channel: 'chrome'`）。

## 阶段 1：搭建完全隔离环境

```sh
eval "$(bash .dsh/skills/real-device-test/scripts/setup-env.sh --export "$(pwd)" "rdt-$(date +%Y%m%d-%H%M%S)")"
```

脚本依次完成：

1. 校验四重隔离路径不变量（`DSH_HOME` 与宿主缓存不与 `~/.dsh` 重叠，`test-workspace` 不与仓库、worktree 或主仓库重叠）。
2. 解析 `package.json` 锁定的 `@deepseek-ai/dsh-*` 确切版本，在临时缓存目录（默认 `<tmpdir>/dsh-rdt-host/dsh-<版本>`）独立安装同版本 `@deepseek-ai/dsh`。
3. 检查 `dist/index.mjs` 存在。
4. 在独立 `DSH_HOME` 下创建专用隔离 profile。
5. 以链接方式安装当前插件仓库，写入 `- id: better-mcp`（`servers: {}`）、HMR 监听仓库 `dist` 与 `rdt-mock` provider。
6. 创建预置样本文件的专用 `test-workspace` 并注册到该隔离 profile。

## 阶段 2：后端用例

```sh
(cd "$RDT_PROFILE_DIR" && node mcp-cases.mjs)
```

| 用例 | 断言 |
| --- | --- |
| A1 隔离装载 | 隔离不变量与宿主版本对齐，插件已激活，版本和 `dist/index.mjs` 哈希与仓库一致 |
| M1 激活 | 插件行已激活 |
| M2 工具 | 工具表含 `mcp_manage`，不含 `mcp_servers` 与 `mcp_call` |
| M3 浏览器产物 | 客户端模块图包含本插件 |
| M4 配置 | 默认 `servers` 为空，配置没有 `expose` |
| M5 volatile 写入 | 新增懒加载服务器后 `fiber.uid` 不变，服务器照常挂载 |
| M6 删除定义 | 删除后配置回空，插件实例不变 |

结果写入 `$RDT_PROFILE_DIR/results.json`，全通退出码为 `0`。

可见性用例（需配置至少一台已连接的本插件服务器，如 `RDT_PLUGIN_CONFIG` 写入目标服务器）：

```sh
(cd "$RDT_PROFILE_DIR" && RDT_SERVER=deepwiki node visibility-cases.mjs)
```

| 用例 | 断言 |
| --- | --- |
| V0 服务器就绪 | 全局工具表出现 `mcp__<server>__*` |
| V1 目录提醒 | 首个请求含 `<mcp_servers>` 目录、简介与 `mcp_manage` 用法 |
| V2 默认隐藏 | 懒加载服务器的工具不在请求的工具表里 |
| V3 激活 | `mcp_manage` 后下一步请求带 `mcp__<server>__*`，工具结果说明前缀 |
| V4 会话隔离 | 另一个会话仍看不到 |
| V5 变化提醒 | 写入 `Now active` 与 `mcp__<server>__` 前缀 |
| V6 无变化 | 状态未变的步骤不写新提醒 |
| V7 压缩补写 | 压缩后目录消息离开可见区，下一步重新写入完整目录 |
| V8 停用 | 工具移除，提醒写 `Now inactive` 与禁止调用 |
| V9 无会话 | `mcp_manage` 报错 |

mock provider 的标记见 [mock-provider.mjs](scripts/mock-provider.mjs) 文件头：`MCP_TOOLS`、`MCP_MANAGE:<server>:<cmd>`、`MCP_CALL:<tool>|<json>`。

## 阶段 3：启动隔离 GUI 并执行浏览器用例

```sh
eval "$(bash .dsh/skills/real-device-test/scripts/gui-up.sh "$RDT_PROFILE")"
node .dsh/skills/real-device-test/scripts/mcp-browser-cases.mjs
```

| 用例 | 操作 | 断言 |
| --- | --- | --- |
| B0 页面加载 | 打开 `$RDT_GUI_URL` 并关闭欢迎弹窗 | 页面正常加载 |
| B1 侧栏入口 | 点击 MCP 图标 | 面板出现，含新增入口 |
| B2 新增服务器 | 填写名称与地址并保存 | 面板出现服务器行，profile 补丁写入名称 |
| B3 删除服务器 | 删除刚建的服务器 | 行消失，补丁中的名称被清除 |
| B4 配置页 | 插件页 → 插件详情 → 行「配置」 | 内联面板出现 |
| B5 控制台零报错 | 全程监听 `console.error` 与 `pageerror` | 报错条数为 0 |

结果写入 `$RDT_PROFILE_DIR/mcp-browser-results.json`，截图写入 `$RDT_PROFILE_DIR/shots/`。

## 阶段 4：停止隔离 GUI 并清理

```sh
bash .dsh/skills/real-device-test/scripts/gui-down.sh "$RDT_PROFILE"
```

- `gui-down.sh` 按 `$RDT_PROFILE_DIR/gui.pid` 精确停止本次测试 GUI 进程树并清理 `gui.pid`。
- 留证截图复制到 `.rdt-shots/`，报告写入 `specs/<NNN>-<name>/real-device-report.md`，随后删除本次运行目录：`rm -rf "$RDT_RUN_ROOT"`。

## 迭代与排障

- 实例运行期间修改插件代码后执行 `pnpm build`（或保持 `pnpm dev`），HMR 自动替换插件，无需重装或重启。
- 热更新验证步骤与常见宿主漂移见 [cases.md](references/cases.md) 与 [pitfalls.md](references/pitfalls.md)。

## 环境变量

| 变量 | 默认值 | 用途 |
| --- | --- | --- |
| `DSH_HOME` | 由 `setup-env.sh --export` 设置 | 独立临时 DSH 数据目录 |
| `RDT_HOST_CACHE` | `<tmpdir>/dsh-rdt-host` | 隔离同版本 `@deepseek-ai/dsh` 安装缓存目录 |
| `RDT_RUN_ROOT` | `<tmpdir>/dsh-rdt-runs/<profile>` | 本轮隔离运行根目录（含 `dsh-home` 与 `test-workspace`） |
| `RDT_REPO` | 由 `setup-env.sh --export` 设置 | 插件仓库绝对路径 |
| `RDT_WORKSPACE` | `<RDT_RUN_ROOT>/test-workspace` | 独立隔离测试工作区路径 |
| `RDT_PROFILE` | `rdt-<时间戳>` | 隔离 profile 名 |
| `RDT_PROFILE_DIR` | `<DSH_HOME>/profiles/<profile>` | 隔离 profile 目录 |
| `RDT_DSH_PKG` | 隔离宿主 `package.json` | 隔离 `@deepseek-ai/dsh` 入口路径 |
| `RDT_PLUGIN_CONFIG` | `    servers: {}` | 覆盖 `better-mcp` 行的 `config` YAML 块 |
| `RDT_PLUGIN_TITLE` | `MCP 增强` | 浏览器配置页定位的插件标题 |
| `RDT_GUI_PORT` | `0`（自动分配空闲端口） | 期望 GUI 端口；被占用时自动改由系统分配 |
| `RDT_GUI_WAIT` | `90` | 等待 GUI 启动的秒数 |
| `RDT_GUI_URL` | 由 `gui-up.sh` 导出 | 带 token 的隔离 GUI 地址 |
| `RDT_GUI_PID` | 由 `gui-up.sh` 导出 | 隔离 GUI 真实进程号 |
| `RDT_SHOTS` | `<RDT_PROFILE_DIR>/shots` | 截图目录 |
| `RDT_HEADLESS` | 无头 | 设为 `0` 时显示浏览器 |
