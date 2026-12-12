# 实机测试报告 `0.1.9` `54da3a1`

## 环境

- 宿主版本：`@deepseek-ai/dsh@0.3.0-rc.1`（本地安装于 `~/.dsh-local/dsh-0.3.0-rc.1`）
- profile：`rdt-030-upgrade`（已清理）
- 浏览器：Headless Chrome（Playwright）

## 后端用例（`mcp-cases.mjs`）

| 用例 | 结果 | 关键断言 |
| --- | --- | --- |
| M1 插件激活 | PASS | `entry.id === "better-mcp"`，插件正常激活 |
| M2 工具可见 | PASS | `app.get('tools').getAll()` 返回 5 个工具 |
| M3 浏览器产物已登记 | PASS | `dist/client.js` 已登记，体积 41849 bytes |
| M4 默认配置与配置服务 | PASS | 配置键包含 `servers` |
| M5 volatile 写入不重挂 | PASS | 配置更新不触发插件重挂 |
| M6 删除定义后配置回空 | PASS | 移除配置后回空 |

## 会话可见性用例（`visibility-cases.mjs`）

| 用例 | 结果 | 关键断言 |
| --- | --- | --- |
| V0 服务器已连接并注册工具 | PASS | 注册 `mcp__deepwiki__read_wiki_structure` |
| V1 目录提醒出现在第一个请求 | PASS | 首轮请求包含 1 条目录条目 |
| V2 懒加载服务器默认不可见 | PASS | 初始可见工具数 `0`，模型可见 `mcp_manage` |
| V3 mcp_manage active 后工具进入工具集 | PASS | 切换后工具列表出现 `mcp__deepwiki__read_wiki_structure` |
| V4 隔离：另一个会话仍看不到 | PASS | 另一会话可见工具数 `0` |
| V5 可见性变化写一条更新提醒 | PASS | 写入 346 字符更新提醒 |
| V6 状态不变的步骤不写提醒 | PASS | 目录提醒条数保持 `1` |
| V7 压缩后补写完整目录 | PASS | `agentPresets.mount` + `commands.execute('/compact')` 压缩后补写 `<mcp_servers>`（`before=1, after=2`） |
| V8 inactive 后工具移除并写提醒 | PASS | 停用后可见工具清空并写入停用提醒 |
| V9 无 Agent 时 mcp_manage 报错 | PASS | 抛出 `/agent session/` 错误 |

## 浏览器流程（`mcp-browser-cases.mjs`）

| 流程 | 结果 | 依据 |
| --- | --- | --- |
| B0 页面加载 | PASS | 标题 `DeepSeek Harness` |
| B1 侧栏入口与面板 | PASS | 点击侧栏 MCP 按钮打开 `better-mcp-panel`（`hasAdd: true`） |
| B2 新增服务器写入配置 | PASS | 表单提交 `ui-smoke` 后条目出现且 `cordis.patch.yml` 更新 |
| B3 删除服务器 | PASS | 删除确认弹窗提交后条目卸载且配置移除 |
| B4 插件页配置入口 | PASS | 插件页点击「配置 MCP 增强」进入配置面板，控制台/页面零报错 |

## 热更新验证

| 项目 | 结果 | 依据 |
| --- | --- | --- |
| 修改 `src/tools.ts` 并重建 `dist` | PASS | 初始报错无 `[hot]` → 重建后报错带 `[hot]` → 还原并重建后恢复原报错；宿主进程 PID（`7616`）保持不变 |

## 实机测试发现并同步修复的问题

1. `.dsh/skills/real-device-test/scripts/mcp-cases.mjs` 与 `visibility-cases.mjs` 调用 `tools.schemas()`，已随 `0.3.0-rc.1` 迁移为 `tools.getAll()`。
2. `0.3.0-rc.1` 将 `compaction-basic` 迁入 `standard` 等 Agent 预设的隔离分组，`visibility-cases.mjs` 的 `create` 与 `V7` 用例已适配挂载默认预设并在无根 `compaction` 时回退调用 `/compact`。
3. `.dsh/skills/real-device-test/scripts/mcp-browser-cases.mjs` 仍按旧版弹窗模式与旧文案编写，已同步为匹配当前行配置面板（`better-mcp-panel`）、`新增 MCP` 按钮及删除确认弹窗，并补充控制台报错断言。
