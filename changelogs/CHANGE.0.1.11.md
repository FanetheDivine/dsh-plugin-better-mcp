# Changelog

## [0.1.11] - 2026-12-17

## Unreleased

### Changed

- 侧栏存在待鉴权服务器时图标直接显示纯警告色，移除呼吸动画与投影效果。
- 面板与侧栏的状态轮询间隔调整为 10 秒。
- 精简 `.specify/`：只保留宪章、5 个产物模板、6 个 worktree 脚本与 `worktree-config.yml`，布局改为 `constitution.md`、`worktree-config.yml`、`templates/`、`scripts/`；删除 hook 配置、上游 bash 脚本、integration 清单、workflow 与 `init-options.json`。
- `.dsh/skills/speckit-*` 删除 extension hook 检查段，改由当前分支定位 `specs/<NNN>-<name>/` 并直接读取模板与宪章；新增 `speckit-intake`，同步阶段提交、冻结已提交阶段与任务过滤规则。
- `AGENTS.md` 主流程以 `speckit-worktree-create` 为步骤 1，新增 issue 说明与提交规则，主工作区允许可恢复操作。
- 宪章升到 v3.2.0：新增原则 VI（前端 UI 风格），原则 III 增加 README 规则。
- 前端入口不再导出必需 `inject`，`locale`、`slots`、`pluginNavigation` 按功能用 `ctx.inject` 分组加载，缺失时跳过对应功能。
- `/speckit-worktree-finish` 放弃模式关闭分支的 open PR 并删除远程分支；`sync-main.sh --prepare` 在交付与放弃前整理主工作区并快进 `main`。
- `docs/development.md` 更新 Spec Kit 流程、worktree 脚本维护与文件地图；`docs/how-it-works.md` 增加工具参数声明无损 JSON 小节。

### Added

- `.specify/scripts/sync-main.sh`：检查主工作区并快进 `main` 到 `origin/main`。
- `tests/sync-main.test.ts`、`tests/tool-schema.test.ts` 与 `tests/support/lossless-json.ts`。
