# 快速验证：无资源服务依赖的 better-mcp

## 前置

- Node ≥ 24.9，pnpm 11。在 worktree 根目录执行 `pnpm install`。
- 真机验收需要可启动的 DSH Desktop 安装；不修改本机 profile。

## 静态检查

```sh
pnpm format
pnpm check
```

`pnpm check` 覆盖 typecheck、biome 与 `test:code`。

## 依赖移除核对

```sh
rg "dsh-mcp-resources|mcpResources" package.json pnpm-workspace.yaml src tests
```

期望：无输出。

```sh
rg "dsh-scope" package.json pnpm-workspace.yaml src tests
```

期望：无输出。

## 自动化场景

| 场景 | 步骤 | 期望 |
| --- | --- | --- |
| S1 无资源服务的装配 | 用不含 `mcpResources` 的模拟 ctx 运行 `apply` | 注册 `mcp_manage`；未激活服务器的工具被 `restrict` 隐藏；目录消息写入 |
| S2 守卫独立于服务 | 在无 `mcpResources` 的 ctx 上以内部名触发 `tools/pre-execute` | 返回 `deny`，`next` 不被调用 |
| S3 共享名放行 | 同一 ctx 以 `shared` 或不存在的内部名触发 | 走 `next()` |
| S4 资源服务器提示 | 组装含 `mcp-resource-servers` 的提示，含内部名与共享名 | 内部名被移除，公开名不再注入 |

```sh
pnpm test:code -- tests/plugin.test.ts tests/workspace-resources.test.ts
```

## 构建与产物

```sh
pnpm full-check
```

`build` 会运行 `test:dist`，校验产物新鲜度与打包内容。

## 真机验收（独立 profile）

1. 新建独立 profile 目录，例如 `<profile>`；复制本机 profile 的 `package.json` 与 `pnpm-workspace.yaml` 作为起点，但只安装本分支构建出的插件版本。
2. 在 `<profile>/cordis.patch.yml` 中把 `mcp-resources` 行写为 `disabled: true`。
3. 以该 profile 启动 DSH，新建会话。
4. 调用 `mcp_manage` 列服务器，确认可调用；确认未激活服务器的 `mcp__<server>__*` 未出现在工具列表。
5. 激活一台 fixture 服务器，确认下一步工具可见且收到一条目录消息。
6. 以工作区内部名调用 `read_mcp_resource`，确认被拒绝。
7. 记录验收结果到 [real-device-report.md](./real-device-report.md)，使用 `<profile>` 占位，不写本机绝对路径。

验收结束删除临时 profile；本机 profile 的 `cordis.patch.yml` 保持验收前后一致。