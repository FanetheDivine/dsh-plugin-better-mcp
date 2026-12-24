# Changelog

## [0.1.12] - 2026-12-24

## Unreleased

### Added

- `.specify/scripts/wait-pr-checks.sh`、`wait-pr-merge.sh`：非 TTY 安全的克制输出轮询脚本，替代 `gh pr checks --watch` 与 `gh run watch`。
- `.dsh/skills/real-device-test/scripts/gui-down.sh`：按 `gui.pid` 精确停止隔离实机 GUI 进程树。
- `tests/dependency-versions.test.ts`、`tests/pack-report.test.ts` 与 `tests/support/pack-report.ts`：校验 `@deepseek-ai/dsh-*` 及传递依赖锁定与 `npm pack --json` 多形态报告解析边界。

### Changed

- `pnpm build` 与 `pnpm dev` 为 `tsdown` 传入 `--logLevel warn`，抑制正常构建与热重建的 info 级冗余输出，保留警告与错误。
- 新增 `.dsh/skills/release/scripts/wait-npm-version.sh` 轮询 npm 上的包版本直到与 `package.json` 一致；`wait-ci-run.sh` 移入 `.dsh/skills/release/scripts/`，`release` skill 通过相对路径 `./scripts/` 调用两个脚本。

- 迁移模板仓库的 Spec Kit 流程与全部 `.dsh/skills/` 技能：对齐 `.specify/templates/`（移除 `checklist-template.md`，新增 `research-template.md`，更新 `spec-template.md` 与 `plan-template.md`），同步 `AGENTS.md` 与 `docs/development.md` 的 7 步主流程、提问规则与提交规范，并将 `.dsh/skills/` 全部 13 个 skill 目录逐文件对齐至模板版本。
- 升级项目宪章至 v4.0.0（对齐模板 v3.0.0）：重定义原则 II（五项测试原则）、原则 IV 交付门禁统一为 `pnpm format && pnpm run full-check`、新增原则 VII（脚本输出克制）并在 Governance 补充 Spec 阶段门禁表，同步更新模板、技能与文档。
- 重构测试套件：移除 `gui-up`、`sync-main`、`worktree-extension`、`release-archive`、`metadata`、`client-bundle` 测试，精简 `tests/client.test.ts` 为纯前端逻辑与轮询边界测试，清理 `tests/helpers.ts` 中的 `makeClientCtx` 与死代码，由 `tsdown.config.ts` 与 `package.json` `exports` 单一事实源派生全量构建产物并回归 `package-pack`。
- 重构 `.dsh/skills/real-device-test/` 强制四重隔离（同版本独立 `@deepseek-ai/dsh`、独立 `DSH_HOME`、独立 profile 与独立非仓库 `test-workspace`），修复 `setup-env.sh` 残留配置并适配 `mcp-cases.mjs`、`visibility-cases.mjs` 与 `mcp-browser-cases.mjs`。
- 调整 `package.json` 的 `release` 脚本顺序为先 `pnpm format && pnpm run full-check` 再 `npm version patch`。
- 实机测试 `gui-up.sh` 在期望端口被占用时保持占用进程运行，改由系统分配空闲端口并从启动日志导出实际端口为 `RDT_GUI_PORT`；新增 `tests/gui-up.test.ts`，同步 `real-device-test` skill 的端口说明。
- 升级宿主与 vendored 依赖至 `0.4.0-alpha.1`（同步更新 `pnpm-workspace.yaml` 与 `pnpm-lock.yaml`）；客户端配置页迁至公开的 `plugins.bundle.config` 槽位与 `ctx.pluginNavigation.openBundle`，并适配隔离实机测试脚本与技术文档。
