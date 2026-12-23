# Research: 同步插件模板仓库最近两次更新

## Repository Findings

- **上游来源**：`dsh-plugin-template` 仓库的最近两个提交：
  - `e139547`（PR #37）：将 `.specify/scripts/wait-ci-run.sh` 移入 `.dsh/skills/release/scripts/wait-ci-run.sh`，新增 `.dsh/skills/release/scripts/wait-npm-version.sh` 轮询 npm registry 版本，更新 `.dsh/skills/release/SKILL.md` 的脚本路径与失败处理表，并从 `docs/development.md` 的「维护 worktree 与轮询脚本」节移除 `wait-ci-run.sh` 条目；同时修订 `CHANGELOG.md` 的 `## Unreleased` 记录。
  - `f6e419f`（PR #38）：在 `package.json` 的 `scripts.dev` 与 `scripts.build` 中为 `tsdown` 增加 `--logLevel warn`，并更新 `CHANGELOG.md` 的 `## Unreleased` 记录。
- **脚本与 skill 差异**：
  - `.specify/scripts/wait-ci-run.sh` 与模板 `.dsh/skills/release/scripts/wait-ci-run.sh` 字节完全一致，文件模式均为 `100644`。
  - `.dsh/skills/release/scripts/wait-npm-version.sh` 通过 `BASH_SOURCE[0]` 向上定位仓库根目录并读取 `package.json` 的 `name` 与 `version`，无需硬编码包名即可在本仓库运行。
  - 本仓库 `.dsh/skills/release/SKILL.md` 第 34 行当前残留 `npm view dsh-plugin-template version`，同步模板后改为调用 `./scripts/wait-npm-version.sh`，将同时消除该残留包名；其余行与模板改动前完全一致。
- **`package.json` 差异**：
  - 本仓库 `package.json` 的 `name`、`version`、`description`、`icon`、`keywords`、`exports`（含 `./icon`）、`files`（含 `icon.svg`）、`dsh.client.inject`、`repository`、`engines` 与 `devDependencies`（`@deepseek-ai/*` `0.3.0-rc.1`、`react` `^19.3.1` 等）为本插件专有配置，必须保留。
  - `scripts.dev`（`tsdown --watch`）与 `scripts.build`（`tsdown && tsc -p tsconfig.build.json && pnpm run test:dist --reporter=minimal --silent=passed-only`）与模板改动前完全一致，可直接追加 `--logLevel warn`。
  - `tsdown.config.ts` 未显式设置 `logLevel`，CLI 参数 `--logLevel warn` 可直接生效，且不影响 `HOST_ENTRIES`、`CLIENT_BUNDLE_FILES` 或产物输出。
- **`docs/development.md` 与 `CHANGELOG.md` 差异**：
  - `docs/development.md` 保留本插件专有的本地加载、前端构建、UI 链接示例、环境要求（Node 24.22.3+ / 26.13.1+）、升级依赖校验、CI、测试表、实机验证与文件地图；仅需在「维护 worktree 与轮询脚本」节移除 `.specify/scripts/wait-ci-run.sh` 说明行。
  - `CHANGELOG.md` 的 `## Unreleased` 中 `### Added` 当前列出 `.specify/scripts/wait-pr-checks.sh`、`wait-pr-merge.sh`、`wait-ci-run.sh`，需将 `wait-ci-run.sh` 从该条移除并在 `### Changed` 补充本次两项同步变更。
- **宪章与测试约束**：
  - 依据 `.specify/constitution.md` 原则 II，禁止针对仓库 shell 脚本编写单元测试；脚本通过语法检查与 CLI 烟雾校验验证，整仓通过 `pnpm format && pnpm run full-check`（含 `typecheck`、`lint`、`test:code`、`build` 与 `test:dist`）验证。
  - 依据原则 V，跟踪文件不得包含任何本机盘符绝对路径。

## Technical Decisions

### Decision 1: 同步边界与差异保留策略

- **Decision**: 仅同步 `e139547` 与 `f6e419f` 的有效变更到对应资产，完整保留 `package.json`、`docs/development.md`、`tsdown.config.ts` 与 `.specify/constitution.md` 中的本仓库专有配置。
- **Rationale**: 本插件拥有独立的包元数据、0.3.0-rc.1 宿主依赖与 React 19 前端构建配置，逐文件照搬模板会破坏插件配置与构建产物契约。
- **Alternatives considered**: 全量覆盖 `package.json` 或 `docs/development.md`；因会丢失插件专有配置与文档而被拒绝。

### Decision 2: `CHANGELOG.md` 条目一致性处理

- **Decision**: 同步模板 `e139547` 对 `CHANGELOG.md` 的修正方式，将 `wait-ci-run.sh` 从 `## Unreleased` 的 `.specify/scripts/` 新增条目中移除，并在 `### Changed` 下记录本次两项同步更新，句末遵循本仓库标点规范使用句号。
- **Rationale**: 避免已发布前草稿清单继续声明 `wait-ci-run.sh` 位于 `.specify/scripts/`，保持文档与实际目录结构一致。
- **Alternatives considered**: 仅追加 `### Changed` 而不修正 `### Added` 行；会导致同一 `Unreleased` 区块内文件路径描述自相矛盾。
