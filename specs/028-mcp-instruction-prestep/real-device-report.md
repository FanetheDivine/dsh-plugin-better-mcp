# 实机验证报告：按 pre-step 注入 active MCP instructions

**日期**: 2026-11-29

**宿主**: DSH 0.2.2-rc.5

**Profile**: `rdt-028-instruction-prestep`

**被测产物**: 本 worktree 的 `dist`，以 `link:` 方式安装；宿主 HMR 监听 `dist`。

**测试服务器**: 共享 stdio fixture，`lazy: true`、非 `workspace`、返回 `### MCP server: fixture` 与 `Workspace fixture instructions: <profile>`。

**驱动**: mock provider，独立脚本 `instruction-cases.mjs`。

## 结果

| 用例 | 结果 | 观测 |
| --- | --- | --- |
| I0 服务器连接 | PASS | 全局工具表出现 `mcp__fixture__identity` |
| I1 inactive | PASS | 首个请求 system prompt 2,904 字符，`### MCP server: fixture` 0 次；表层日志 0 条 instruction 消息；工具表 0 个 MCP 工具 |
| I2 active | PASS | 激活后的下一步请求含 1 条 instruction；表层日志 1 条，seq 在 `session.surface.nodes` |
| I3 去重 | PASS | 后续步骤 instruction 消息仍为 1 条；请求中标记出现 1 次 |
| I4 压缩补注入 | PASS | 压缩后可见区不含 instruction；重新激活后的请求补注入 1 条 |

## 请求级证据

`requests.jsonl` 共 63 次请求（inactive 42 次，active 21 次）：

- inactive 请求：system prompt 与实际消息中 `### MCP server: fixture` 均为 0 次，MCP 工具 0 个。
- 全部 63 次请求的 system prompt 中该段出现 0 次。
- active 请求：system prompt 0 次，user 消息 1 次，`source.kind === "better-mcp-instruction"` 1 条，`userMsgs` 数量随对话增长。
- 所有含 instructions 的请求都没有把 instructions 放回 system prompt。

会话日志中的消息形态：

```json
{"type":"user/message","seq":30,"data":{"role":"user","content":[{"type":"text","text":"<system-reminder>\n### MCP server: fixture\n\n..."}],"source":{"kind":"better-mcp-instruction","form":"instruction","serverName":"fixture","hash":"..."}},"surfaceOp":"append"}
```

## 覆盖范围

- 共享服务器 instructions 的拦截、捕获、active 投递、可见性去重与压缩后补注入均在本机真实宿主验证。
- `workspace: true` 服务器沿用现有 system prompt 过滤，未在本变更内；资源访问与 `mcp-resource-servers` 提示未改动。
- desktop profile 的 figma 与 fixture 走同一条宿主 `mcp:<serverName>` 路径；本次用 fixture 复刻该形态，未改动用户 desktop profile。

## 命令

```sh
bash .dsh/skills/real-device-test/scripts/setup-env.sh <repo> rdt-028-instruction-prestep
cd <profile>
node instruction-cases.mjs
```