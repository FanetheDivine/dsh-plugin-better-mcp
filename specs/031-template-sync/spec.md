# Feature Specification: 同步模板最新规范与流程

**Feature Branch**: `refactor/031-template-sync`

**Created**: 2026-12-17

**Status**: Waived

**变更类别**: 模板变更

**Input**: User description: "完全同步模板的 spec 变更，包括前端和移除 `.specify` 上游外壳两个主要部分。完全自行推进，包括合并 PR 和收尾。参考模板仓库 `dsh-plugin-template` 最新变更（PR #31 等）。"

## Open Decisions

- 无待确认决策。

## Clarifications

### Session 2026-12-17

- [D-001] Q: 本次同步的范围是什么？ -> A: 完整同步模板自本仓库上次同步以来未落地的规格变更，包括 `014-optional-client-services`、`022-merge-poll-sync`、`023-abandon-remote-cleanup`、`024-readme-user-facing`、`025-tool-params-lossless-json`、`028-midflow-intake`、`030-frontend-dsh-style`、`031-phase-commit-rules` 与 `032-drop-specify-shell`，按本仓库项目专有内容适配。
- [D-002] Q: 本仓库的宪章如何处理模板原则变更新？ -> A: 保留本仓库自有原则 I–V 与版本沿革，追加模板原则 VI（前端 UI 风格），并按模板 024 更新原则 III 的 README 规则，版本按 MINOR 升至 `3.2.0`。
- [D-003] Q: 前端服务可选如何处理本仓库特有的 `pluginNavigation` 服务？ -> A: 按功能分组：字典依赖 `locale`；侧栏动作依赖 `slots`、`locale`、`pluginNavigation`；配置页依赖 `slots`、`locale`。入口不再导出必需 `inject`。
- [D-004] Q: 模板 025 的 zod 手写声明如何适配本仓库？ -> A: 本仓库 `mcp_manage` 的 `parameters` 已是手写普通 JSON，不引入 zod 运行时；补充无损 JSON 文档与校验测试，验证全部已注册工具声明为无损 JSON。
- [D-005] Q: 模板仓库专属文件是否搬入本仓库？ -> A: `docs/template-conversion.md`、模板示例组件与模板 specs 不搬入；只同步通用流程资产、规则、文档与测试。
- [D-006] Q: 评审与决策如何确认？ -> A: 用户要求完全自行推进，包括创建并合并 PR 与收尾，因此按推荐方案执行并记录为 Waived。

## Review Record

- 2026-12-17 | Decision: Waived | Scope: current full document | Open items: none | Risks: 同步范围覆盖多个模板 spec，历史 specs 与归档保持原样；前端服务改为可选后缺失服务时对应功能静默跳过；无损 JSON 校验仅覆盖测试与文档，不改 `mcp_manage` 运行时参数声明

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 精简 `.specify/` 并运行自有工作流 (Priority: P1)

维护者使用仓库自有的 Spec Kit 流程：`.specify/` 只保留宪章、产物模板、worktree 脚本与配置；各 skill 按当前分支定位 `specs/<NNN>-<name>/` 并直接读取模板与宪章，不再调用上游脚本或检查 hook。

**Why this priority**: 移除上游外壳是本次同步的主体，消除 Windows 脚本报错与双份渲染源维护负担。

**Independent Test**: 检查 `git ls-files .specify` 只列 13 个文件；在符合 `<type>/<NNN>-<name>` 的分支上读取各 skill，确认定位与模板路径均使用新布局。

**Acceptance Scenarios**:

1. **Given** 仓库完成同步，**When** 运行 `git ls-files .specify`，**Then** 只列出 `.specify/constitution.md`、5 个模板、6 个脚本与 `.specify/worktree-config.yml`。
2. **Given** `.dsh/skills/` 中的 `speckit-*` skill，**When** 搜索 `extensions.yml` 或 `hooks.`，**Then** 结果为 0。
3. **Given** 位于特性 worktree，**When** 执行任一需要 feature 目录的 skill，**Then** 它从当前分支推出 `specs/<NNN>-<name>/`，不调用 `.specify/scripts/bash/`。
4. **Given** 不在特性 worktree，**When** 执行 `speckit-specify`，**Then** 停止并指引先执行 `speckit-worktree-create`。

---

### User Story 2 - 同步 worktree 脚本、收尾流程与测试 (Priority: P1)

交付或放弃 worktree 时，脚本按模板最新行为同步主工作区、关闭 PR 并删除远程分支；测试覆盖创建、编号唯一性、清理、主工作区快进与整理。

**Why this priority**: 同步后的 skill 直接依赖这些脚本，行为必须与测试一起落地。

**Independent Test**: 运行 `pnpm test:code`，`tests/worktree-extension.test.ts` 与 `tests/sync-main.test.ts` 全部通过。

**Acceptance Scenarios**:

1. **Given** 放弃模式，**When** 运行 `finish-worktree.sh --abandon`，**Then** 本地清理完成后关闭分支 open PR 并删除远程分支，失败记入 `WARNINGS` 并以 5 退出。
2. **Given** 主工作区 `main` 落后 `origin/main`，**When** 运行 `sync-main.sh --prepare`，**Then** 整理未提交变更、其他分支与未推送提交后快进 `main`。
3. **Given** 脚本路径变化，**When** 运行 worktree 与 sync-main 测试，**Then** 测试从 `.specify/scripts/` 调用脚本并通过。

---

### User Story 3 - 前端 UI 遵循 DSH 原生风格且服务可选 (Priority: P1)

开发者新增或修改前端界面时按宪章原则 VI 保持 DSH 原生风格。前端入口按功能等待服务，任一服务缺失时插件仍能启用。

**Why this priority**: 前端是本次同步的两个主要部分之一，涉及宪章约束与运行时入口行为。

**Independent Test**: 阅读宪章原则 VI 与 `docs/development.md` 链接；在客户端 ctx 模拟中遍历服务可用组合，`apply` 不抛错且注册内容与可用服务一一对应。

**Acceptance Scenarios**:

1. **Given** 宪章，**When** 查阅原则 VI，**Then** 明确 UI MUST 符合 DSH 原生风格，SHOULD 优先在原有组件微调并引用 DSH 组件与 CSS，偏离时在 Complexity Tracking 记录。
2. **Given** `src/client/index.tsx`，**When** 检查导出，**Then** 不再导出必需 `inject`，`apply` 按功能调用 `ctx.inject`。
3. **Given** 宿主缺少 `pluginNavigation` 或 `slots`，**When** 前端启用，**Then** 不抛错，字典、侧栏动作与配置页按依赖可用性注册。
4. **Given** 服务晚就绪或撤掉，**When** 服务变化，**Then** 对应功能自动注册或清理，无重复注册。

---

### User Story 4 - 文档、issue 流程与工具声明规则同步 (Priority: P2)

维护者按更新后的 `AGENTS.md`、`docs/` 与 skill 执行流程：流程途中问题先经 `speckit-intake` 记录，规划文档与实施阶段分离提交，工具参数声明要求为无损 JSON，README 面向插件用户。

**Why this priority**: 规则与文档需要与流程资产一致，避免后续会话按旧规则执行。

**Independent Test**: 核对 `AGENTS.md` 主流程、`docs/development.md` 流程表与维护说明、`docs/how-it-works.md` 参数声明，并运行 `tests/tool-schema.test.ts`。

**Acceptance Scenarios**:

1. **Given** `AGENTS.md`，**When** 阅读开发流程，**Then** 主流程步骤 1 为 `speckit-worktree-create`，步骤 2–8 顺延，表末有 `speckit-intake`，并有 issue 说明与提交规则。
2. **Given** `issues.md`，**When** 执行收尾，**Then** 存在 `Open` issue 时停止并列出编号。
3. **Given** 已注册工具，**When** 运行 `tests/tool-schema.test.ts`，**Then** 全部 `parameters` 通过无损 JSON 校验。
4. **Given** `docs/` 与宪章引用，**When** 搜索 `.specify/` 路径，**Then** 现行文件均指向新布局。

### Edge Cases

- 当前分支为 `main` 或无编号段时，需要 feature 目录的 skill 停止并指引执行 `/speckit-worktree-create`。
- 历史 `specs/` 与 `changelogs/` 中的旧 `.specify/` 路径保持原样。
- 前端三个可选服务全部缺失时插件启用成功且无可见效果。
- `pluginNavigation` 缺失时侧栏动作不注册，配置页与字典仍工作。
- `sync-main.sh` 在主工作区不满足约束时退出 2 并保持原状。
- 宿主缺少可选服务或服务撤掉时，注册资源必须清理。
- 工具声明含不可枚举键或非法值时必须校验失败。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `.specify/` MUST 只保留 `.specify/constitution.md`、5 个产物模板、6 个 worktree 脚本与 `.specify/worktree-config.yml`；删除 `.specify/scripts/bash/`、`extensions/`、`extensions.yml`、`integrations/`、`workflows/`、`init-options.json`、`integration.json`、`memory/.constitution-template.json` 与 `.specify/.gitignore`。
- **FR-002**: `.specify/scripts/` MUST 包含模板最新版 `create-worktree.sh`、`finish-worktree.sh`、`spec-number-lib.sh`、`check-spec-number.sh`、`sync-baseline.sh` 与 `sync-main.sh`；配置路径与 base ref 校验使用新布局。
- **FR-003**: `.dsh/skills/speckit-*` MUST 同步模板最新版：删除 extension hook 检查段，按当前分支定位 feature 目录，直接读取 `.specify/templates/` 与 `.specify/constitution.md`，front matter 标明本仓库维护。
- **FR-004**: 新增 `.dsh/skills/speckit-intake/SKILL.md`，覆盖任意来源 issue 的记录、分类、路由、改判、撤回、豁免与收尾审计。
- **FR-005**: `speckit-plan`、`speckit-tasks`、`speckit-implement` MUST 包含模板的阶段增量演进、冻结已提交阶段、任务 ID 单调递增、issue 过滤与阶段提交规则；`speckit-worktree-create` 与 `speckit-worktree-finish` MUST 指向 `.specify/scripts/` 并移除 hook 文案。
- **FR-006**: `AGENTS.md` MUST 采用模板最新开发流程结构：主流程入口为 `speckit-worktree-create`，步骤 1–8，表末 `speckit-intake`，issue 说明与提交规则，同时保留本仓库项目说明与文档索引。
- **FR-007**: `.specify/constitution.md` MUST 新增原则 VI（前端 UI 风格）与原则 III 的 README 规则，版本升至 `3.2.0` 并更新 Sync Impact Report 与 `Last Amended`。
- **FR-008**: 前端入口 MUST 移除必需 `inject` 导出，按功能用 `ctx.inject` 分组加载；`tests/helpers.ts` 与 `tests/client.test.ts` MUST 覆盖服务组合、晚就绪与撤掉。
- **FR-009**: 前端文档 MUST 说明可选服务的行为与风险，`docs/development.md` MUST 链接宪章原则 VI；所有现行文档中的宪章链接 MUST 指向 `.specify/constitution.md`。
- **FR-010**: `docs/development.md` MUST 更新 Spec Kit 流程表（含 worktree-create、specify、intake）、worktree 脚本维护说明、文件地图与测试表，删除 manifest 哈希与扩展渲染步骤；`docs/how-it-works.md` MUST 增加工具参数声明无损 JSON 小节。
- **FR-011**: 新增 `tests/support/lossless-json.ts` 与 `tests/tool-schema.test.ts`，校验全部已注册工具的 `parameters` 为无损 JSON；`tests/worktree-extension.test.ts` 与 `tests/sync-main.test.ts` MUST 从新路径测试脚本。
- **FR-012**: `.gitignore` MUST 删除 `.specify/extensions/*/.specify-dev/` 条目。
- **FR-013**: `CHANGELOG.md` MUST 增加本次同步条目；现有 `src/` 运行时行为除前端服务可选外保持不变，依赖版本保持不变。
- **FR-014**: 变更 MUST 通过 `pnpm format && pnpm check` 与 `pnpm full-check`。

### Key Entities

- **自有 Spec Kit 资产**：`.specify/` 下的宪章、产物模板、worktree 脚本与配置。
- **前端服务**：客户端 `slots`、`locale`、`pluginNavigation`，按功能可选。
- **工具声明**：`ToolDefinition.parameters`，宿主按无损 JSON 克隆的 JSON Schema。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `git ls-files .specify` 恰好列出 13 个文件。
- **SC-002**: 在 `specs/` 与 `changelogs/` 之外搜索旧 `.specify/` 路径结果为 0；`.dsh/skills/` 搜索 `extensions.yml` 与 `hooks.` 结果为 0。
- **SC-003**: 前端 3 个可选服务的 8 种可用组合下 `apply` 全部不抛错，注册内容与服务可用性一一对应。
- **SC-004**: `pnpm format && pnpm check` 与 `pnpm full-check` 退出码为 0，新增与更新测试全部通过。
- **SC-005**: 宪章版本为 `3.2.0`，包含原则 VI 与 README 规则；现行文档中宪章链接不存在的数量为 0。
- **SC-006**: `tests/tool-schema.test.ts` 校验全部已注册工具声明通过，且非法声明用例按预期失败。

## Assumptions

- 模板仓库参考提交为 `3ecd88a`（PR #31）及更早尚未同步的 PR。
- 本仓库保留自有原则 I–V 与历史 spec、changelog 归档。
- 本仓库 `mcp_manage` 参数声明维持手写 JSON，不引入 zod 运行时校验。
- 用户授权完全自行推进评审、PR 创建与合并。
