# 实机验证报告：移除 MCP 资源服务依赖

**日期**: 2026-12-02

**宿主**: DSH 0.2.2-rc.5（全局安装）

**Profile**: `rdt-029-optional-mcp-resources`，由 `setup-env.sh` 新建；本机 desktop profile 未改动，验收前后 `cordis.patch.yml` 的 SHA-256 一致（`47C84E5B…B44D`）。

**被测产物**: 本 worktree 的 `dist`，以 `link:` 方式安装；宿主 HMR 监听 `dist`。

**测试服务器**: 两台 stdio fixture，均指向 `specs/027-workspace-mcp-lifetime/real-device/workspace-fixture.mjs`：

- `fixture`：共享、`lazy: true`，提供 `identity` 工具与 `fixture://workspace/<pid>` 资源。
- `wsfix`：`workspace: true`、`lazy: true`，同一 fixture 脚本。

**驱动**: profile 内 mock provider 与 [resource-cases.mjs](./real-device/resource-cases.mjs)。mock 增加 `MCP_ACTIVE_CALL:<server>:<tool>|<json>` 标记：同一轮内先 `mcp_manage` active，收到成功结果后调用目标工具。Turn 结束会释放可见性，跨轮调用无法命中 active 状态，因此激活与调用必须同轮。

## 运行 A：`mcp-resources` 行停用

profile 补丁写入 `- id: mcp-resources` + `disabled: true`。

| 用例 | 结果 | 观测 |
| --- | --- | --- |
| C0 装载 | PASS | 插件激活，`fixture` 挂载，`mcp_manage` 在场 |
| R1 服务与工具缺席 | PASS | `mcpResources` 服务为 undefined；三个资源工具不在全局工具表 |
| R2 默认隐藏与目录 | PASS | 首个请求 `manage=true`、MCP 工具 0 个；`<mcp_servers>` 目录把 `fixture` 标为 inactive |
| R3 激活与调用 | PASS | active 后请求含 `mcp__fixture__identity`；同轮调用返回含 `pid` 的结果 |
| R4 工作区代理 | PASS | `mcp__wsfix__identity` 可见并可调用，返回含 `cwd`；请求工具表无 `bm_` 内部工具 |

退出码 0。用户报告的失效路径（停用该行后懒加载失效、工具全量暴露）在真实宿主上消失。

## 运行 B：`mcp-resources` 行启用

移除停用条目后重启 profile。

| 用例 | 结果 | 观测 |
| --- | --- | --- |
| C0 装载 | PASS | 同上 |
| R1 服务与工具在场 | PASS | `mcpResources` 服务存在；三个资源工具注册 |
| R2 共享资源 | PASS | `list_mcp_resources` 以 `fixture` 读取，返回 `fixture://workspace/` 资源；由宿主 `dsh-mcp-client` 提供 |
| R3 内部名守卫 | PASS | 以 `bm_wsfix_de227a4c40b1f509` 调用 `read_mcp_resource` 被拒绝，结果含 `workspace-internal`；此时内部实例已挂载 |
| R4 提示隔离 | PASS | 系统提示不含内部名；资源服务器提示段只列 `"fixture"`，未注入 `wsfix` 公开名 |

退出码 0。

## 覆盖范围

- SC-001、SC-002：运行 A 的 R2、R3。
- SC-004：运行 B 的 R3；本插件在两种运行中都没有注册 resource provider（运行 B 的共享资源来自宿主）。
- SC-007：desktop profile 哈希前后一致。
- 工作区服务器的资源读取按设计缺席：运行 B 中模型只能读共享服务器资源，内部名被守卫拒绝。

## 命令

```sh
bash .dsh/skills/real-device-test/scripts/setup-env.sh <repo> rdt-029-optional-mcp-resources
# 在 profile 的 cordis.patch.yml 写入 fixture/wsfix 配置；运行 A 追加 mcp-resources 停用条目
cd <profile>
RDT_REPO=<repo> RDT_RESOURCES=off node resource-cases.mjs
# 移除停用条目
RDT_REPO=<repo> RDT_RESOURCES=on node resource-cases.mjs
```

驱动与扩展 mock 存档在 [real-device/](./real-device/)。setup 脚本默认把插件配置补丁写成 `- id: dsh-plugin-better-mcp`；本插件的行 id 是 `better-mcp`，需改为 `- id: better-mcp` 并带 `name: dsh-plugin-better-mcp`，否则服务器配置不生效。