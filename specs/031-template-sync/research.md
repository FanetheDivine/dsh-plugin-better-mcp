# Research: 同步模板最新规范与流程

## R1 模板同步基准

- Decision: 以模板仓库 `D:\Git\self\dsh-plugin-template` 的 `3ecd88a`（PR #31）为基准，覆盖尚未同步的 `014-optional-client-services`、`022`、`023`、`024`、`025`、`028`、`030`、`031`、`032` 变更。
- Rationale: 本仓库上次同步停在模板 `020`/`021` 附近；后续模板变更相互依赖，尤其 `032` 建立在 `028`/`031` 与 `022`/`023` 的脚本和 skill 之上。
- Alternatives considered: 只同步 `032` 与 `030`；会留下旧 `.specify` 路径、旧 worktree 脚本和前端必需服务缺口。

## R2 `.specify/` 布局与脚本

- Decision: 采用模板 `032` 的两层布局，使用 `git mv` 移动宪章、worktree 配置与 6 个脚本；删除 `.specify/scripts/bash/`、`extensions/`、`integrations/`、`workflows/`、`extensions.yml`、`init-options.json`、`integration.json`、`memory/.constitution-template.json` 与 `.specify/.gitignore`。`create-worktree.sh` 改读 `$SCRIPT_DIR/../worktree-config.yml` 并校验 `.specify/scripts/create-worktree.sh`；`finish-worktree.sh` 使用模板含 abandon PR 关闭与远程删除的版本；补入 `sync-main.sh`。
- Rationale: 与模板最新 skill 路径一致，消除上游脚本与 Windows 兼容问题。
- Alternatives considered: 保留旧路径并通过符号链接兼容；会增加双份来源，模板已放弃。

## R3 Skill 与 AGENTS 同步

- Decision: 复制模板最终版 12 个 `speckit-*` skill，front matter 的 `author` 改为 `dsh-plugin-better-mcp`；`AGENTS.md` 采用模板最新主流程（worktree-create 步骤 1、步骤 2–8、表末 intake、issue 说明、提交规则、主工作区可恢复操作），保留本仓库项目说明与文档索引。
- Rationale: 满足模板 `028`、`031`、`032` 的流程规则与单一归属。
- Alternatives considered: 仅追加 intake skill；会留下旧 hook 文案与旧脚本调用。

## R4 宪章

- Decision: 将 `.specify/memory/constitution.md` 移到 `.specify/constitution.md`，保留本仓库原则 I–V 与版本沿革，按模板 `030` 追加原则 VI（前端 UI 风格），按模板 `024` 更新原则 III 的 README 规则，版本 `3.1.0 → 3.2.0`，`Last Amended` 为 `2026-12-17`。
- Rationale: 保留项目专有内容并同步模板规则。
- Alternatives considered: 直接覆盖为模板宪章；会丢失本仓库依赖版本与测试规则。

## R5 前端可选服务

- Decision: 删除 `src/client/index.tsx` 的 `export const inject`，在 `apply` 中分三组调用 `ctx.inject`：字典 `['locale']`、侧栏动作 `['slots','locale','pluginNavigation']`、配置页 `['slots','locale']`。更新 `tests/helpers.ts` 的客户端模拟支持可变服务与 `ctx.inject`，更新 `tests/client.test.ts` 覆盖 8 种组合、晚就绪与撤掉。
- Rationale: 模板 `014` 要求前端服务可选；本仓库没有 `configForms` 依赖，改为 `pluginNavigation`。
- Alternatives considered: 保留必需 `inject`；任一服务缺失整个前端入口不加载，与模板约束不符。

## R6 工具参数无损 JSON

- Decision: 新增 `tests/support/lossless-json.ts` 与 `tests/tool-schema.test.ts`，通过真实注册入口收集全部工具并校验 `parameters` 为无损 JSON；在 `docs/how-it-works.md` 增加「参数声明」小节，说明规则、报错与当前手写声明写法。不引入 zod，因为 `mcp_manage` 使用手写 JSON Schema。
- Rationale: 对齐模板 `025` 的核心约束，避免宿主克隆声明失败终止进程。
- Alternatives considered: 引入 zod 并重写 `mcp_manage` 参数校验；超出模板同步范围且改变运行时行为。
