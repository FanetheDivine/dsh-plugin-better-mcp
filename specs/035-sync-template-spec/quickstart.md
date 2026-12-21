# Quickstart: 迁移模板 Spec Kit 流程与全部 Skill

## Prerequisites

- 在特性 worktree（`chore/035-sync-template-spec`）根目录执行。
- `<template-repo>` 指向本地同步的 `dsh-plugin-template` 仓库主分支检出。

## Verification Steps

1. 校验 `.specify/templates/` 与模板零差异：

   ```sh
   diff -rq .specify/templates "<template-repo>/.specify/templates"
   ```

   预期：退出码为 `0`，无任何输出。

2. 校验 `.dsh/skills/` 与模板零差异：

   ```sh
   diff -rq .dsh/skills "<template-repo>/.dsh/skills"
   ```

   预期：退出码为 `0`，无任何输出。

3. 校验无旧流程残留与本机路径泄漏（原则 V）：

   ```sh
   git grep -n "speckit-checklist" -- AGENTS.md docs/development.md .specify/ .dsh/ || true
   ```

   预期：无匹配结果；本次变更文件不含本机盘符或用户主目录绝对路径。

4. 运行完整质量门禁：

   ```sh
   pnpm format && pnpm run full-check
   ```

   预期：退出码为 `0`，类型检查、lint、源码单元测试、构建与产物测试全部通过。
