# Data Model: 迁移模板 Spec Kit 流程与全部 Skill

## Artifact Entities

| Entity | Path Scope | Alignment Rule | Invariants |
| --- | --- | --- | --- |
| `SpecTemplates` | `.specify/templates/` | 逐文件对齐模板仓库 | 仅含 `constitution-template.md`、`plan-template.md`、`research-template.md`、`spec-template.md`、`tasks-template.md`；无 `checklist-template.md` |
| `AgentSkills` | `.dsh/skills/` | 逐文件对齐模板仓库 | 仅含模板 13 个 skill 目录；无 `speckit-checklist/`、`mcp-cases.mjs`、`visibility-cases.mjs`、`mcp-browser-cases.mjs` |
| `WorkflowGuide` | `AGENTS.md` | 章节对齐 | 保留项目说明、文档索引、主工作区、写作规范；「开发流程」为 7 步主流程、`issue` 说明与每步/每阶段提交规则 |
| `DeveloperGuide` | `docs/development.md` | 章节对齐 | 保留本插件构建/依赖/测试说明；「Spec Kit 流程」「维护 Spec Kit 流程」与文件地图 `.specify/templates/` 注释对齐模板 |
| `ChangelogEntry` | `CHANGELOG.md` | 增量追加 | 在 `## Unreleased` 下追加本次同步条目 |
