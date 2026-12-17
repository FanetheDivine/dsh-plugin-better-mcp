# Quickstart: 待鉴权图标纯警告色与 10 秒状态轮询

## 前提条件

- 已安装 Node.js 24+ 与 pnpm 11。
- 位于特性 worktree `worktrees/032-auth-status-polling`。

## 验证命令

```sh
pnpm format
pnpm full-check
```

## 验收场景与预期结果

1. **侧栏待鉴权样式**：
   - 运行 `tests/client.test.ts` 中的主题样式用例。
   - 预期：`.better-mcp-sidebar-action[data-attention='true']` 设置 `color: var(--dsw-alias-state-warn-primary)`；`CLIENT_STYLES` 不含 `better-mcp-auth-breath` 与 `drop-shadow`。
2. **10 秒串行状态轮询**：
   - 运行 `tests/client.test.ts` 中的状态轮询用例。
   - 预期：启动后立即请求一次；完成后在 `9999 ms` 时未触发第二次请求，到达 `10000 ms` 时触发第二次请求；慢请求、失败续排与停止清理均正常。
3. **全量质量门禁与构建**：
   - 运行 `pnpm full-check`。
   - 预期：类型检查、biome lint、`test:code`、打包构建与 `test:dist` 全部通过。
