# Feature Specification: 迁移模板 Spec Kit 流程与全部 Skill

**Feature Branch**: `chore/035-sync-template-spec`

**Created**: 2026-12-21

**Status**: Approved

**Input**: User description: "将插件模板 dsh-plugin-template 的 spec 流程完整迁移到本项目，并把模板 `.dsh/skills` 下的全部 skill 完整复制过来（以模板版本为准，与项目现有 skill 的差异按模板对齐）。自行推进到合并 PR（实现、验证、提 PR 并合并）。"

## Open Decisions

<!-- All decisions resolved via repository inspection and user dispatch directive. -->

## Clarifications

### Session 2026-12-21

- [D-001] Q: 本项目 `.dsh/skills/real-device-test/` 与 `release/` 含有针对本插件的差异化内容，如何处理？ -> A: 按用户明确要求以模板版本为准，完整复制 `https://github.com/FanetheDivine/dsh-plugin-template` 的 `.dsh/skills/` 全部 13 个目录并移除模板中不存在的文件，使 `.dsh/skills/` 与模板逐文件一致。
- [D-002] Q: 本项目 `.specify/constitution.md`（v4.0.0）、`.github/workflows/ci.yml` 与 `.gitignore` 中的项目专有配置如何处理？ -> A: 保留本项目自有宪章（其 Spec 阶段门禁表已与模板一致）、已启用的 npm 发布工作流及 `.gitignore` 规则，仅同步 Spec Kit 流程资产、模板文件与流程文档。
- [D-003] Q: 历史 `specs/012` 至 `specs/034` 的归档文档是否按新模板改写？ -> A: 历史 spec 目录保持原样，新流程与模板自本次变更起生效。

## Review Record

- 2026-12-21 | Decision: Approved | Scope: current full document | Open items: none | Risks: `.dsh/skills/real-device-test` 与 `release` 对齐模板后将不再保留插件专有实机脚本与包名，符合用户「以模板版本为准」的显式指令（基于自主推进授权确认）

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 迁移模板 Spec Kit 流程与产物模板 (Priority: P1)

维护者在仓库内执行 Spec Kit 流程时，`.specify/templates/`、`AGENTS.md` 与 `docs/development.md` 均使用模板最新流程：主流程包含 7 个有序步骤，`speckit-clarify` 作为 `speckit-specify` 与 `speckit-plan` 引用的通用提问规则，`research.md` 模板与 `references/` 缓存规则就绪。

**Why this priority**: 流程模板与仓库入口文档决定后续所有需求的执行路径与门禁口径。

**Independent Test**: 逐一比对 `.specify/templates/` 文件集合与内容、`AGENTS.md` 开发流程章节及 `docs/development.md` 的 Spec Kit 章节，确认与模板最新流程一致。

**Acceptance Scenarios**:

1. **Given** `.specify/templates/` 目录，**When** 完成模板迁移，**Then** 存在 `constitution-template.md`、`plan-template.md`、`research-template.md`、`spec-template.md` 与 `tasks-template.md` 共 5 个文件，且与模板仓库完全一致；`checklist-template.md` 已移除。 `[Unit: Function I/O]`
2. **Given** `AGENTS.md`，**When** 查阅「开发流程」章节，**Then** 主流程表格按 1–7 列出 `speckit-worktree-create`、`speckit-specify`、`speckit-plan`、`speckit-tasks`、`speckit-analyze`、`speckit-implement`、`speckit-worktree-finish`，保留 `issue` 说明并采用每步提交、每阶段提交与禁止历史抹除的提交规则。 `[Unit: Function I/O]`
3. **Given** `docs/development.md`，**When** 查阅「Spec Kit 流程」「维护 Spec Kit 流程」与「文件地图」，**Then** 命令表、产出说明、职责链接及 `.specify/templates/` 描述与模板最新流程完全一致。 `[Unit: Function I/O]`

---

### User Story 2 - 完整复制并对齐模板 `.dsh/skills/` 全部 Skill (Priority: P1)

仓库 `.dsh/skills/` 目录下的全部 skill 与模板仓库 `.dsh/skills/` 逐文件对齐，使本地加载的 Agent 技能与模板最新版完全一致。

**Why this priority**: 用户要求以模板版本为准完整复制全部 skill，消除旧版流程护栏缺失与 skill 漂移。

**Independent Test**: 在 `.dsh/skills/` 与模板 `.dsh/skills/` 之间执行递归目录比对（`diff -rq`），差异文件数为 0。

**Acceptance Scenarios**:

1. **Given** 模板仓库 `.dsh/skills/` 下的 13 个 skill 目录，**When** 复制并对齐至本项目 `.dsh/skills/`，**Then** `real-device-test`、`release` 及全部 11 个 `speckit-*` skill 的文件清单与内容与模板完全一致。 `[Unit: Function I/O]`
2. **Given** 模板已移除的 `speckit-checklist` 与仅本项目旧版持有的实机脚本，**When** 完成对齐，**Then** `.dsh/skills/speckit-checklist/`、`mcp-cases.mjs`、`visibility-cases.mjs` 与 `mcp-browser-cases.mjs` 已从 `.dsh/skills/` 移除。 `[Unit: Function I/O]`
3. **Given** 同步完成后执行质量门禁，**When** 运行 `pnpm format && pnpm run full-check`，**Then** 退出码为 `0`，且 `package-pack` 校验确认 `.dsh/`、`.specify/` 与 `specs/` 均被排除在 npm 发布包外。 `[Unit: Function I/O]`

### Edge Cases

- 本仓库自有资产（`.specify/constitution.md`、`.github/workflows/ci.yml`、`.gitignore`、`src/`、`tests/` 与历史 `specs/`）保持原状，避免被模板占位符覆盖。
- 实机验证脚本位于 `.dsh/skills/real-device-test/scripts/`，不纳入 `pnpm test:code` 单元测试与 `dist` 构建包中；本次变更仅涉及流程资产与文档，不触发运行实机测试。
- 仓库内所有新增或修改的跟踪文件均不得包含本机绝对路径（遵循宪章原则 V）。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `.specify/templates/` MUST 与模板仓库 `dsh-plugin-template` 完全对齐：移除 `checklist-template.md`，新增 `research-template.md`，更新 `spec-template.md` 与 `plan-template.md`，保持 `constitution-template.md` 与 `tasks-template.md` 与模板一致。
- **FR-002**: `.dsh/skills/` MUST 与模板仓库 `dsh-plugin-template/.dsh/skills/` 逐文件完全一致：复制全部 13 个 skill 目录及其子文件，删除模板中不存在的 `speckit-checklist/` 与旧实机脚本（`mcp-cases.mjs`、`visibility-cases.mjs`、`mcp-browser-cases.mjs`）。
- **FR-003**: `AGENTS.md` MUST 保留本仓库项目说明、文档索引、主工作区与写作规范，并将「开发流程」章节对齐模板最新的 7 步主流程、`issue` 说明与提交规则。
- **FR-004**: `docs/development.md` MUST 将「Spec Kit 流程」「维护 Spec Kit 流程」与「文件地图」的 `.specify/templates/` 说明对齐模板最新流程，保留本仓库专有构建、依赖与测试文档。
- **FR-005**: `CHANGELOG.md` MUST 在 `## Unreleased` 下记录本次模板 Spec 流程与全部 skill 对齐条目。
- **FR-006**: 仓库全部跟踪文件 MUST 遵守宪章原则 V，不包含本机绝对路径，并通过 `pnpm format && pnpm run full-check`。

### Key Entities

- **Spec Kit 模板资产**：`.specify/templates/` 下的 5 个 Markdown 模板，定义需求、调研、方案、任务与宪章格式。
- **Agent Skill 集合**：`.dsh/skills/` 下的 13 个技能目录（11 个 `speckit-*`、`real-device-test` 与 `release`）。
- **流程文档**：`AGENTS.md` 与 `docs/development.md` 中描述 Spec Kit 主流程、维护规则与提交规范的章节。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `.dsh/skills/` 与模板仓库 `.dsh/skills/` 的递归文件比对差异数为 `0`。
- **SC-002**: `.specify/templates/` 与模板仓库 `.specify/templates/` 的递归文件比对差异数为 `0`。
- **SC-003**: `AGENTS.md` 与 `docs/development.md` 的 Spec Kit 流程表、维护说明与文件地图不含已删除的 `speckit-checklist` 或旧 8 步流程残留。
- **SC-004**: `pnpm format && pnpm run full-check` 退出码为 `0`。

## Assumptions

- 本次变更仅涉及 `.specify/templates/`、`.dsh/skills/`、`AGENTS.md`、`docs/development.md`、`CHANGELOG.md` 与本次 `specs/035-sync-template-spec/`，不修改 `src/` 与 `tests/`。
- `.specify/scripts/` 与 `.specify/worktree-config.yml` 在当前基线已与模板一致，经校验后保持不变。
- 用户已授权自主完成需求确认、计划、实现、验证、提 PR 与合并全流程。
