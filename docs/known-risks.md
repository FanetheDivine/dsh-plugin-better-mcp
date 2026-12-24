# 已知风险

## 宿主版本

- `@deepseek-ai/dsh-*` 处于预发布阶段，接口可能在版本间变化。
- 插件依赖的 `dsh-*` 版本应与运行它的 DSH 版本一致；当前固定为 `0.4.0-alpha.1`。
- 实机测试自动解析 `package.json` 锁定的 `@deepseek-ai/dsh-*` 版本，在隔离临时缓存目录独立安装，流程见 [real-device-test](../.dsh/skills/real-device-test/SKILL.md)。
- 仅更新 `package.json` 并运行 `pnpm install` 时，`pnpm-lock.yaml` 可能保留旧版传递 `peerDependencies` 并引发子依赖多版本并存。
- 版本、传递依赖校验与列入规则见[宪章](../.specify/constitution.md)原则 I。

## 安装 rc 依赖

pnpm 的 minimum release age 策略会拒绝发布时间过短的包。

- `@deepseek-ai/dsh-*` 及相关传递依赖未列入 `minimumReleaseAgeExclude` 时，`pnpm install` 失败。
- 列入规则见[宪章](../.specify/constitution.md)原则 I。

## 共享宿主实例

插件运行时使用宿主提供的 cordis、schemastery 与 dsh 服务。

- 这些包被打进 bundle 时会产生第二份实例。
- 保持 external 的规则见 [how-it-works.md](./how-it-works.md#依赖复用)。

## OAuth

- 服务器必须返回标准 `401` 与授权元数据；只支持静态 token 的服务器无法登录。
- 没有动态注册端点时必须手动填写客户端标识、密钥与回调地址。
- 钉死回调地址的服务器占用固定回环端口；端口被占用时授权启动失败。
- 授权启动失败时，默认浏览器显示含原始原因的错误页。
- 成功回调页调用 `window.close()`；浏览器阻止脚本关窗时保留完成提示。
- 刷新令牌失效后需要重新授权。
- Figma 只接受 MCP catalog 中的客户端。插件使用 `Codex` 动态注册完成兼容，授权页显示 Codex 身份；Figma 收紧校验后可能失效，正式接入需要 DSH 加入 catalog。
- 部分厂商的授权服务器声明多种客户端认证方式，实际只实现其中一种；令牌换码失败时面板显示原始错误。
- 借第三方授权时会把该服务的访问权限授予以插件名注册的客户端，可在该服务里撤销。

## 会话可见性

- 隐藏工具依赖宿主的 `tools.restrict` 与 `agent/pre-step`；宿主调整这两个接口后可见性失效。
- 工具归属按 `mcp__<server>__` 前缀判断；其他来源注册了同前缀的工具时也会被隐藏。
- `mcp_manage` 的选择与配置目录通过 `agent.inject` 立即持久化到 Agent 的 `nextStep` 待处理队列。
- `agent.inject` 不唤醒 idle Agent。
- `cancel` 默认可能清除 `pending`，导致待处理目录丢失。
- 已 claim 的输入若被拒绝或取消，可能未成为 `user/message`，随输入注入的目录也可能未进入会话日志。
- 后续 `agent/pre-step` 会按最新目录兜底，但不会恢复未成为 `user/message` 的输入。
- 宿主缺少 `agents` 或 `sessionProjections` 服务时，所有服务器的工具对所有会话可见，模型没有 `mcp_manage`。
- 目录消息占用上下文，长度随服务器数量与简介长度增长。
- 共享服务器 instructions 依赖宿主 `mcp:<serverName>` section 命名、`agent/pre-step` 与 `session.surface.nodes`；宿主调整后需要同步适配。
- instructions 写入表层日志，active 期间占用上下文；压缩移出后由下一步补注入。

## 工作区实例

- active 会等待宿主连接重试预算结束；最终失败或取消时返回错误并恢复 inactive。
- MCP Manager 的全局对账串行执行；其他实例清理缓慢时，当前关闭可能延迟。
- 关闭等待超时不代表进程已退出。`cleanup-unknown` 与清理失败都不能作为删除目录的许可。
- 清理失败会保留 Manager 状态并阻止同名替换；按宿主要求重启 Host 恢复。
- 成功清理只确认插件拥有的直接 stdio 子进程已关闭。分离孙进程、终端、编辑器或其他程序仍可能占用目录。
- Agent-local 代理依赖 `ToolDefinition` 的完整执行与内容投影契约；宿主调整该契约时工具与图片结果需要重新验证。
- 本插件不提供工作区实例的资源读取；共享服务器资源由宿主提供。宿主行停用的影响见 [host-service-dependencies.md](./host-service-dependencies.md)。
- 工作区实例仍由 `mcpManager` 挂载，宿主可能以内部名注册 resource provider；内部名守卫与提示过滤负责隔离，宿主调整资源工具名或提示格式后需要同步适配。
- instructions 过滤依赖 rc.5 的系统提示 section 命名；宿主调整后需要同步适配。
- 工作区缺失在下一步与 active 前检测，不对空闲会话持续轮询目录。

## 面板

- 只有本插件配置的服务器可编辑；外部插件管理的服务器只读。
- 配置被更高层覆盖时保存返回 409，配置保持不变。
- 删除服务器会清除授权与客户端密钥，无法撤销。
- 前端依赖宿主的 `sidebar.footer.action` 与 `plugins.bundle.config` 槽位；宿主调整槽位后入口消失。
- 前端服务可选：缺失服务对应的功能静默跳过。`pluginNavigation` 缺失时侧栏动作不注册，配置页仍可通过其他入口打开。
- `ctx.inject` 回调在服务变化时重跑；回调内未经 `ctx.effect` 登记的资源不会清理，会重复注册。
- 客户端依赖版本与宿主不一致时，槽位或 locale 服务可能不可用。

## 严格配置

配置中出现未知键或非法值时，插件加载失败。

- 用户在 `cordis.patch.yml` 写错键名会导致插件停用。
- 用 `dsh --profile <profile> --dump-config` 检查最终配置。

## 国际化

- 宿主在注册时捕获的文案（如命令描述）保持注册时的语言，切换语言后仍显示旧语言；槽位渲染的文案随切换更新。
- locale 服务只负责选择、持久化、语言匹配、键回退与 `<html lang>`，复数规则与双向布局由语言包自理。
- 元数据或字典缺当前语言时按回退链取值；缺 `meta.title` 与 `meta.description` 时回落 `package.json` 的字段，可能显示英文包名。
- 规范见 [i18n.md](./i18n.md)。

## Windows 长路径

`node_modules` 嵌套很深，路径可能超过 Windows 的 260 字符上限。

- `git worktree remove` 此时报错 `Filename too long`。
- `finish-worktree.sh` 遇到该错误时用 Node.js `rmSync` 删除目录，再运行 `git worktree prune`。