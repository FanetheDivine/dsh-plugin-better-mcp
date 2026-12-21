# Research: 迁移模板 Spec Kit 流程与全部 Skill

## External References

| Source | Public URL | Notes |
| --- | --- | --- |
| `dsh-plugin-template` | https://github.com/FanetheDivine/dsh-plugin-template | 参考 commit：`1b35c59`、`00b66b6`、`3658e9f`、`be1267f` |

## Repository Findings

- `.specify/scripts/` 与 `.specify/worktree-config.yml` 在当前基线与模板仓库完全一致，无需改动。
- `.specify/constitution.md`（v4.0.0）已包含原则 I–VII 与 Spec 阶段门禁表，保留本仓库专有规则。
- `.specify/templates/` 与模板差异如下：
  - 本项目多出 `checklist-template.md`（模板已移除）。
  - 模板新增 `research-template.md`（本项目缺失）。
  - `spec-template.md` 与 `plan-template.md` 仍包含旧版 `Open Decisions`、`Clarifications`、`Review Record` 等审查区块。
  - `constitution-template.md` 与 `tasks-template.md` 与模板一致。
- `.dsh/skills/` 与模板差异如下：
  - 本项目多出 `speckit-checklist/`（模板已移除）。
  - 11 个现存 `speckit-*` skill 在模板中已重构为精简版：移除 `metadata` 与冗长区块，统一从分支末段推导 `specs/<segment>/`，`speckit-clarify` 改为通用提问规则，`speckit-specify` 与 `speckit-plan` 负责探索、外部引用缓存（遵守原则 V）与澄清，`speckit-implement` 增加 `.env*`/密钥提交排查护栏，`speckit-worktree-finish` 支持交付重启时复用已有 PR。
  - `real-device-test/` 在本项目保留了 `mcp-cases.mjs`、`visibility-cases.mjs`、`mcp-browser-cases.mjs` 及 `better-mcp` 定制配置；模板版本使用 `run-test.mjs`、`browser-test.mjs` 与 `demo_echo` 用例。
  - `release/SKILL.md` 仅包名查询命令与模板存在差异（`dsh-plugin-better-mcp` vs `dsh-plugin-template`）。
- `AGENTS.md` 需保留本仓库项目说明、文档索引、主工作区与写作规范，将「开发流程」对齐模板 7 步主流程、`issue` 说明与每步/每阶段提交规则。
- `docs/development.md` 需保留本仓库本地加载、构建组、依赖校验、测试清单等专有内容，将「Spec Kit 流程」「维护 Spec Kit 流程」及文件地图中的 `.specify/templates/` 说明对齐模板。
- `.github/workflows/ci.yml` 与 `.gitignore` 为本插件真实发布与运行配置，不在本次同步覆盖范围内。

## Technical Decisions

### Decision 1: `.dsh/skills/` 完整复制与差异对齐方式

- **Decision**: 以模板仓库 `.dsh/skills/` 为唯一基准，移除本项目多余文件与目录（`speckit-checklist/` 及旧版 `real-device-test/scripts/` 脚本），完整复制模板全部 13 个 skill 目录，保证 `diff -rq` 零差异。
- **Rationale**: 用户明确指令「把模板 `.dsh/skills` 下的全部 skill 完整复制过来（以模板版本为准，与项目现有 skill 的差异按模板对齐）」。
- **Alternatives considered**: 仅同步 `speckit-*` 并保留 `real-device-test`/`release` 插件定制，但与用户「全部 skill」「以模板版本为准」的指令冲突，故采用完整对齐。

### Decision 2: 文档与模板精确合并边界

- **Decision**: `.specify/templates/` 与模板逐文件对齐；`AGENTS.md` 与 `docs/development.md` 仅更新 Spec Kit 流程相关章节及文件地图描述，保留其余项目专有段落。
- **Rationale**: 既完成 Spec 流程完整迁移，又避免引入模板的 `template-conversion.md` 或覆盖本插件的架构与命令文档。
- **Alternatives considered**: 整文件覆盖 `AGENTS.md` 与 `docs/development.md`，会丢失 `dsh-plugin-better-mcp` 项目说明、配置文档索引与后端测试表，因此不采用。
