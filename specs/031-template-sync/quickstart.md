# Quickstart: 同步模板最新规范与流程

## 验证

1. 运行 `pnpm format && pnpm check`，退出码为 0。
2. 运行 `pnpm full-check`，退出码为 0，`dist` 产物测试通过。
3. 检查 `.specify/` 布局：
   - `git ls-files .specify` 只列出 13 个文件。
   - 在 `specs/` 与 `changelogs/` 之外搜索 `.specify/memory/`、`.specify/extensions/`、`.specify/integrations/`、`.specify/scripts/bash/`，结果为 0。
4. 检查 skill 与文档：
   - `.dsh/skills/` 搜索 `extensions.yml` 与 `hooks.`，结果为 0。
   - `.dsh/skills/speckit-intake/SKILL.md` 存在。
   - `AGENTS.md` 主流程步骤 1 为 `speckit-worktree-create`，表末有 `speckit-intake`。
   - 现行文档中的宪章链接指向 `.specify/constitution.md`。
5. 检查宪章：版本为 `3.2.0`，包含原则 VI（前端 UI 风格）与 README 规则。
6. 检查测试：`pnpm test:code` 全部通过，含 worktree、sync-main、client 可选服务与 tool-schema 用例。
