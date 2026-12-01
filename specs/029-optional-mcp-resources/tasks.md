# Tasks: 移除 MCP 资源服务依赖与宿主行影响文档

**Feature**: `029-optional-mcp-resources` | **Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

**Tests**: 宪章原则 II 要求代码变更同步测试。资源转发测试改为守卫与无服务装配测试。

**Organization**: 每个阶段对应一个 commit。

## Phase 1: 移除依赖与资源转发

**目标**: 会话运行时不再依赖 `mcpResources`；包与锁文件无该依赖；守卫保留。

- [X] T001 [US1] 在 `src/workspace-resources.ts` 删除 provider 转发实现，只导出 `guardWorkspaceResourceCall` 与直接读 `ctx.mcpManager` 的守卫入口；删除 `@deepseek-ai/dsh-mcp-resources` 与 `@deepseek-ai/dsh-scope` 引用
- [X] T002 [US1] 在 `src/index.ts` 把外层 `ctx.inject` 改为 `['agents','sessionProjections','workingDirectory','systemPrompt']`，删除 `WorkspaceResourceRuntime` 构造与 `resources` 传参，改为 `tools/pre-execute` 直接挂守卫
- [X] T003 [US1] 在 `src/visibility.ts` 删除 `resources` 选项、相关同步与释放调用
- [X] T004 [US1] 在 `src/workspace-presentation.ts` 让 `mcp-resource-servers` 只移除内部名，不再注入工作区公开名
- [X] T005 [US1] 在 `src/types.ts` 删除 `@deepseek-ai/dsh-mcp-resources` 类型入口
- [X] T006 [US1] 更新 `tests/helpers.ts`：删除 `mcpResources` 模拟、provider 注册设施与相关类型，保留三个资源工具桩
- [X] T007 [US1] 更新 `tests/workspace-resources.test.ts`：只保留守卫测试；新增提示过滤只留共享名断言
- [X] T008 [US1] 更新 `tests/visibility.test.ts` 与 `tests/plugin.test.ts`：删除 provider 断言，新增「无 `mcpResources` 的 ctx 上仍注册 `mcp_manage`、仍隐藏未激活工具、目录消息照常」与「守卫无需服务即可拒绝内部名」
- [X] T009 [US1] 从 `package.json` 删除 `@deepseek-ai/dsh-mcp-resources` 与 `@deepseek-ai/dsh-scope`，从 `pnpm-workspace.yaml` 删除两条 `minimumReleaseAgeExclude`，运行 `pnpm install`
- [X] T010 [US1] 运行 `pnpm format && pnpm check`

**Checkpoint**: 依赖与转发消失，插件在无该服务的宿主上完整工作。

## Phase 2: 宿主行影响文档

**目标**: 三行的影响、依赖方与处置建议可查。

- [X] T011 [P] [US3] 新增 `docs/host-service-dependencies.md`：三行的提供物、依赖方、运行期位置、处置建议、可选依赖表达方式与停用表现
- [X] T012 [US3] 更新 `docs/how-it-works.md`：注入清单、运行时顺序、资源转发段落改为守卫说明
- [X] T013 [US3] 更新 `docs/known-risks.md`：资源转发条目改为守卫与内部名暴露风险
- [X] T014 [US3] 更新 `docs/development.md` 文件地图与 `README.md` 用户可见描述
- [X] T015 [US3] 在 `AGENTS.md` 文档索引加入新文档条目
- [X] T016 运行 `pnpm format && pnpm check`

**Checkpoint**: 文档覆盖三行，索引可达。

## Phase 3: 真机验收

**目标**: 在独立 profile 上验证停用 `mcp-resources` 行后的行为。

- [X] T017 新建独立 profile，装配本分支构建产物，写入 `mcp-resources` 停用行
- [X] T018 按 [quickstart.md](./quickstart.md) 执行 S1 至 S4 的真机场景，记录工具列表、目录消息与拒绝结果
- [X] T019 写 `specs/029-optional-mcp-resources/real-device-report.md`，确认本机 profile 前后一致
- [X] T020 删除临时 profile

**Checkpoint**: 真机证据齐全，本机配置未被改写。

## Phase 4: 发布

**目标**: 合并并发新版本。

- [ ] T021 更新 `CHANGELOG.md` 与 `changelogs/` 归档
- [ ] T022 运行 `pnpm full-check`
- [ ] T023 执行 worktree finish：同步 `origin/main`、推送、开 PR、等 CI 与合并
- [ ] T024 合并后按 `pnpm release` 流程发新版本并清理 worktree