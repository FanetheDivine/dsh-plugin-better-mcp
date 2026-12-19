# Feature Specification: 迁移模板测试优化、隔离实机脚本、轮询脚本与宪章 v3.0.0

**Feature Branch**: `refactor/034-template-tests-scripts-constitution`

**Created**: 2026-12-20

**Status**: Approved

**Input**: User description: "将插件模板 D:\Git\self\dsh-plugin-template 的优化（commit 3658e9f：模板测试优化、隔离实机测试脚本、轮询脚本与宪章 v3.0.0）迁移到本项目，并照此优化项目自身的测试、宪章与脚本等。过往的 spec 不用管；本次任务暂时沿用旧 spec 流程。自行推进到合并 PR（实现、验证、提 PR 并合并）。"

## Open Decisions

<!-- All decisions resolved via codebase exploration and user dispatch directive. -->

## Clarifications

### Session 2026-12-20

- [D-001] Q: 本项目 `tests/client.test.ts` 包含纯函数逻辑测试（`statusParts`、`groupWorkspaceInstances`、`filterWorkspaceInstances`、`startStatusPolling`、`hasPendingAuthorization` 与 `server-form` 校验转换函数）及不合规的 `makeClientCtx`、`renderToStaticMarkup`、`CLIENT_STYLES` 与静态文案断言，如何处置？ -> A: 保留并补强 `tests/client.test.ts` 中的纯前端逻辑函数与异步定时器边界测试，移除 `makeClientCtx`、`renderToStaticMarkup`、CSS 源码字面值、源码字符串检查、静态文案断言与测 mock 自身的用例。
- [D-002] Q: 本项目 `.dsh/skills/real-device-test/` 保留了模板遗留的 `demo_echo` 驱动 `run-test.mjs` 与 `browser-test.mjs`，以及 `setup-env.sh` 中的 `prefix: rdt` 配置，如何处置？ -> A: 移除不适用的模板 `run-test.mjs` 与 `browser-test.mjs`，将 A1 四重隔离/宿主版本/产物哈希断言合入 `mcp-cases.mjs`，并全面改造 `setup-env.sh`（默认配置 `- id: better-mcp`、`servers: {}`）、`register-workspace.mjs`、`gui-up.sh`、`gui-down.sh`、`mock-provider.mjs`、`mcp-cases.mjs`、`visibility-cases.mjs` 与 `mcp-browser-cases.mjs` 强制执行四重隔离。
- [D-003] Q: 宪章升级如何衔接本项目现行 `3.2.0` 的原则 I 传递依赖校验条款？ -> A: 保留本项目原则 I 中针对 `pnpm-lock.yaml` 传递依赖与 `minimumReleaseAgeExclude` 的既有条款并补齐 `peerDependencies` 约束，同时按模板宪章 v3.0.0 重构原则 II、升级原则 IV、新增原则 VII 并在 Governance 增加 Spec 阶段门禁表，版本号按 MAJOR 规则递增为 `4.0.0`。
- [D-004] Q: 本次任务沿用旧 Spec Kit 流程的具体边界？ -> A: 保留现有旧 Spec Kit 技能主体与 `checklists/requirements.md` 机制，仅同步模板 `3658e9f` 中与新测试/门禁/轮询脚本直接相关的更新（`.specify/templates/tasks-template.md`、`.dsh/skills/speckit-tasks/SKILL.md`、`.dsh/skills/speckit-worktree-finish/SKILL.md` 与 `.dsh/skills/release/SKILL.md`）。

## Review Record

- 2026-12-20 | Decision: Approved | Scope: current full document | Open items: none | Risks: none（基于用户派发指令与模板 commit `3658e9f` 自主推进）

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 重构测试体系与最小发布防线 (Priority: P1)

维护者在纯 Node 环境运行 `pnpm test:code` 与 `pnpm run full-check` 时，单元测试仅验证插件自身前后端逻辑的输入输出与边界条件，最小发布防线从单一事实源动态派生全量构建产物并校验 tarball 进出包边界。

**Why this priority**: 仓库现有多个 shell 脚本子进程测试、静态元数据文案测试、`renderToStaticMarkup` 静态 HTML 断言、前端假上下文与 `dist/client.js` 字符串检查，存在失真信号与构建产物清单双写漏检风险。

**Independent Test**: 运行 `pnpm format && pnpm run full-check`，验证不合规测试与桩代码已移除，保留的纯逻辑单测与新增边界测试通过，`test:dist` 从单一事实源校验全量产物与进出包边界。

**Acceptance Scenarios**:

1. **Given** 非插件脚本、静态元数据、产物模拟与前端伪渲染代码（`tests/gui-up.test.ts`、`tests/sync-main.test.ts`、`tests/worktree-extension.test.ts`、`tests/release-archive.test.mjs`、`tests/metadata.test.ts`、`tests/client-bundle.test.ts`、`tests/client.test.ts` 中的 `makeClientCtx` / `renderToStaticMarkup` / `CLIENT_STYLES` / 静态文案段落），**When** 完成清理，**Then** 这些文件、段落及 `tests/helpers.ts` 中的 `makeClientCtx`、`translate`、`textBlock` 全部移出测试套件。 `[Unit: Function I/O]`
2. **Given** 插件后端与前端纯逻辑函数测试（`tests/plugin.test.ts`、`tests/client.test.ts`、`tests/pack-report.test.ts`、`tests/dist-freshness.test.ts` 及现有后端测试），**When** 提供典型输入、空值、非法值、极值与错误分支，**Then** 单元测试精确验证纯函数输出、状态转换与异常处理，且 `vitest.config.ts` 开启 `clearMocks: true` 与 `restoreMocks: true`。 `[Unit: Function I/O]`
3. **Given** 构建产物与依赖版本校验（`tsdown.config.ts`、`tests/support/dist-freshness.ts`、`tests/package-pack.test.ts`、`tests/dependency-versions.test.ts`），**When** 运行 `pnpm run full-check`，**Then** `dist-freshness.ts` 与 `package-pack.test.ts` 从 `tsdown.config.ts` 与 `package.json` `exports` 自动派生全量构建产物（含 `icon.svg` 等静态导出）与进出包边界；`dependency-versions.test.ts` 使用 `yaml` 解析 `pnpm-workspace.yaml` 与 `pnpm-lock.yaml`，校验 `@deepseek-ai/dsh-*` 直接依赖锁定、可选 `peerDependencies` 下界与全部锁定的 `@deepseek-ai/*` 条目在 `minimumReleaseAgeExclude` 中的完整性。 `[Unit: Function I/O]`

---

### User Story 2 - 部署克制输出轮询脚本并修复发版脚本顺序 (Priority: P1)

开发者与 Agent 执行工作流等待 PR CI 检查、等待 PR 合并或跟踪发布 CI 运行时，轮询脚本在非 TTY 后台任务中输出克制且清晰；执行 `pnpm run release` 时先完成格式化与全量质量门禁再递增版本号。

**Why this priority**: `gh pr checks --watch` 与 `gh run watch` 在非 TTY 管道下持续刷新整张检查表，污染日志与上下文；`package.json` 的 `release` 脚本顺序存在格式化后工作区变脏导致 `npm version patch` 失败的隐患。

**Independent Test**: 在非 TTY 管道下以模拟 `WORKTREE_GH` 验证 `.specify/scripts/wait-pr-checks.sh`、`wait-pr-merge.sh` 与 `wait-ci-run.sh` 的启动、状态变化、未变周期零输出、快速失败与重试退出码；核对 `package.json` `release` 脚本顺序。

**Acceptance Scenarios**:

1. **Given** 包含等待中 CI 检查的 PR，**When** 在非 TTY 环境运行 `.specify/scripts/wait-pr-checks.sh "<PR>"`，**Then** 脚本启动时输出 1 行开始等待信息，仅在检查状态集合变化时输出 1 行摘要，重复未变周期输出 0 行，初始无检查窗口输出 1 次等待注册提示，全部通过或跳过时退出 0，任一检查失败或取消时立即输出失败项与链接并退出 1。
2. **Given** 等待评审反馈或合并的 PR，**When** 运行 `.specify/scripts/wait-pr-merge.sh "<PR>"`，**Then** stderr 启动输出 1 行基线信息并在状态变化时输出 1 行，未变化周期输出 0 行，到达终态时向 stdout 输出 `MERGED`、`CLOSED <mergedAt>`、`CONFLICTING` 或 `FEEDBACK`。
3. **Given** 运行中的 GitHub Actions workflow run，**When** 运行 `.specify/scripts/wait-ci-run.sh "<run-id>"`，**Then** 脚本启动输出 1 行、状态变化输出 1 行、终态输出结论与链接，成功/跳过/中立退出 0，失败退出 1，连续查询错误超限退出 1。
4. **Given** 运行 `pnpm run release`，**When** 执行发版流程，**Then** 先运行 `pnpm format && pnpm run full-check`，再运行 `npm version patch && node scripts/release-archive.mjs && git push && git push --tags`。

---

### User Story 3 - 重构本项目实机测试套件为四重隔离 (Priority: P1)

维护者在真实 DSH 宿主上验证 `dsh-plugin-better-mcp` 的装载、`mcp_manage` 会话可见性、目录提醒、压缩补注入、面板增删服务器与行配置页时，全程与本机 `~/.dsh` 及项目仓库/worktree 严格隔离，支持 `--export`、跨平台端口探测与 `gui-down.sh` 精确停服。

**Why this priority**: 现有实机脚本默认读写 `~/.dsh`、回退全局 `dsh`、把插件仓库作为会话工作区、`setup-env.sh` 残留 `prefix: rdt` 配置、且依赖 Windows 专用 `netstat` 与人工查杀进程。

**Independent Test**: 按 `.dsh/skills/real-device-test/SKILL.md` 执行 `setup-env.sh --export`、`mcp-cases.mjs`、`gui-up.sh`、`mcp-browser-cases.mjs`、`gui-down.sh`，验证四项隔离约束生效、后端与浏览器用例全通、控制台报错为 0 且测试 GUI 进程干净退出。

**Acceptance Scenarios**:

1. **Given** 运行 `.dsh/skills/real-device-test/scripts/setup-env.sh --export`，**When** 初始化实机环境，**Then** 从 `package.json` 解析唯一的 `@deepseek-ai/dsh-*` 锁定版本（`0.3.0-rc.1`）并在临时缓存目录独立安装 `@deepseek-ai/dsh`，创建独立 `DSH_HOME`、独立 profile 与预置样本文件的独立 `test-workspace`，硬校验拒绝任何与 `~/.dsh`、当前 worktree 或主仓库重叠的路径，写入 `- id: better-mcp` 与 `servers: {}` 的隔离补丁，安装日志写入文件并在控制台保持克制输出。 `[Real-Device: DSH]`
2. **Given** 隔离环境已初始化，**When** 运行 `mcp-cases.mjs` 与 `visibility-cases.mjs`，**Then** 强制要求 `DSH_HOME`、`RDT_REPO`、`RDT_WORKSPACE` 与 `RDT_DSH_PKG` 且校验不重叠，A1 校验宿主版本与 `dist/index.mjs` 哈希一致，所有会话 `meta.cwd` 使用 `RDT_WORKSPACE`，验证 `M1`-`M6` 与 `V0`-`V9` 全部通过。 `[Real-Device: DSH]`
3. **Given** 隔离环境已初始化，**When** 运行 `gui-up.sh`、`mcp-browser-cases.mjs` 与 `gui-down.sh`，**Then** `gui-up.sh` 校验隔离 `DSH_HOME` 与 `RDT_DSH_PKG`、通过 Node 直接启动隔离 `dsh` 并记录精确 `gui.pid`、跨平台检测端口占用并剥离 ANSI 提取 URL/token；`mcp-browser-cases.mjs` 校验隔离环境变量、验证 `B0`-`B4` 面板增删与配置页并断言 `console.error` 与 `pageerror` 为 0；`gui-down.sh` 按 `gui.pid` 精确停止隔离 GUI 进程树并删除 `gui.pid`。 `[Real-Device: DSH]`

---

### User Story 4 - 升级项目宪章并同步模板、技能与文档 (Priority: P2)

维护者与 Agent 执行开发与 Spec Kit 流程时，宪章、任务模板、交付/发版技能与 `docs/` 形成单一归属的一致治理体系，无失效测试引用或过时实机说明。

**Why this priority**: 现行宪章原则 II 仍强制模拟 `ctx`，原则 IV 仍写 `pnpm check`，`tasks-template.md` 与 `speckit-tasks` 含 `Tests are OPTIONAL` 冲突表述，`docs/` 引用已删除的测试文件与 `~/.dsh-local`。

**Independent Test**: 逐文件核查 `.specify/constitution.md`、`.specify/templates/tasks-template.md`、`.dsh/skills/{speckit-tasks,speckit-worktree-finish,release}/SKILL.md`、`docs/{development,i18n,known-risks}.md` 与 `.dsh/skills/real-device-test/references/`，确认全部口径一致且无失效引用。

**Acceptance Scenarios**:

1. **Given** `.specify/constitution.md`，**When** 升级至 v4.0.0（对齐模板宪章 v3.0.0），**Then** 原则 I 保留传递依赖条款并补齐 `peerDependencies` 约束；原则 II 重定义为五项测试原则（适配本项目的 `icon.svg`、`docs/`、`worktrees/` 打包边界）；原则 IV 明确日常验证为 `pnpm format && pnpm check`、交付与合并门禁为 `pnpm format && pnpm run full-check`；新增原则 VII「脚本输出克制」；Governance 补充「Spec 阶段门禁」表。
2. **Given** `.specify/templates/tasks-template.md`、`.dsh/skills/speckit-tasks/SKILL.md`、`.dsh/skills/speckit-worktree-finish/SKILL.md` 与 `.dsh/skills/release/SKILL.md`，**When** 完成同步，**Then** 清除 `Tests are OPTIONAL` 与按需写测试的冲突表述，交付门禁统一为 `pnpm format && pnpm run full-check`，轮询等待改用 `.specify/scripts/wait-*.sh`，`release/SKILL.md` 包名修正为 `dsh-plugin-better-mcp`。
3. **Given** `docs/development.md`、`docs/i18n.md`、`docs/known-risks.md`、`CHANGELOG.md` 与 `.dsh/skills/real-device-test/references/`，**When** 完成同步，**Then** 清除失效测试文件与 `~/.dsh-local` 引用，更新命令表、测试清单、脚本清单、文件地图与实机隔离排障说明，保留既有旧 Spec Kit 流程说明。

---

### Edge Cases

- 在嵌套 git worktree（如 `worktrees/034-*`）中运行 `setup-env.sh` 时，隔离校验必须同时拒绝与当前 worktree 及主仓库根目录重叠的路径。
- 当 `gui-up.sh` 启动隔离 GUI 失败或超时时，必须自动调用 `gui-down.sh` 回收后台进程与 `gui.pid`。
- 当 PR CI 轮询出现瞬时 `gh` 网络或 JSON 解析错误时，等待脚本应计数重试，成功时清零错误计数，连续错误达到 `--max-errors` 上限时报错退出 `1`。
- 当 `package.json` 未声明 `peerDependencies` 时，`tests/dependency-versions.test.ts` 不得误报失败；当存在 `peerDependencies` 时校验 `>=<锁定版本>`。
- 当隔离测试目录缺少 `src/` 目录时，`tests/support/dist-freshness.ts` 应按空源码文件集处理并正确判定固定配置文件时间戳。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 测试套件 MUST 移除 `tests/gui-up.test.ts`、`tests/sync-main.test.ts`、`tests/worktree-extension.test.ts`、`tests/release-archive.test.mjs`、`tests/metadata.test.ts`与 `tests/client-bundle.test.ts`；`tests/client.test.ts` MUST 移除 `makeClientCtx`、`renderToStaticMarkup`、`CLIENT_STYLES`、源码字符串检查、静态文案断言与测 mock 自身的用例。
- **FR-002**: `tests/helpers.ts` MUST 移除 `makeClientCtx`、`translate`、`textBlock` 与全部客户端桩类型，仅保留后端 `makeCtx`、`makeAgent`、`volatile` 及相关后端类型，并为 `effect()`/`on()` 提供真实注销与逆序 `_dispose()`；`tests/support/primitives.ts` MUST 精简为仅导出 `form-model.ts` 模型与类型。
- **FR-003**: 单元测试（`pnpm test:code`）MUST 保持并补强插件后端与前端纯逻辑函数的输入输出与边界测试（含 `tests/client.test.ts` 中的纯前端逻辑与 `startStatusPolling`、`tests/plugin.test.ts` 与 `src/utils.ts` 纯函数、`tests/pack-report.test.ts` 与 `tests/dist-freshness.test.ts`），并在 `vitest.config.ts` 启用 `clearMocks: true` 与 `restoreMocks: true`。
- **FR-004**: `tsdown.config.ts` MUST 导出 `HOST_ENTRIES` 与 `CLIENT_BUNDLE_FILES`；`tests/support/dist-freshness.ts`、`tests/support/pack-report.ts` 与 `tests/package-pack.test.ts` MUST 从 `tsdown.config.ts` 与 `package.json` `exports` 动态派生全量构建产物与静态导出目标（含 `icon.svg`），校验 tarball 进出包边界（禁止 `src/`、`tests/`、`scripts/`、`specs/`、`docs/`、`worktrees/`、`.specify/`、`.dsh/`），并移除 `dist/client.js` 源码字符串断言。
- **FR-005**: `package.json` MUST 在 `devDependencies` 添加 `yaml`；`tests/dependency-versions.test.ts` MUST 使用 `yaml` 解析 `pnpm-workspace.yaml` 与 `pnpm-lock.yaml`，校验 `@deepseek-ai/dsh-*` 直接依赖锁定同一确切版本、可选 `peerDependencies` 使用 `>=<锁定版本>`、全部直接 `@deepseek-ai/dsh-*` 与锁定的 `@deepseek-ai/*` 包列入 `minimumReleaseAgeExclude` 且无陈旧或版本错配条目。
- **FR-006**: `.specify/scripts/` MUST 新增 `wait-pr-checks.sh`、`wait-pr-merge.sh` 与 `wait-ci-run.sh`，替代 `gh pr checks --watch`、`gh run watch` 与内联轮询，严格满足启动提示、状态变化单行输出、未变周期 0 输出、瞬时错误重试与终态摘要契约。
- **FR-007**: `package.json` 的 `release` 脚本与 `.dsh/skills/release/SKILL.md` MUST 先执行 `pnpm format && pnpm run full-check` 再执行 `npm version patch`，并修正 `release/SKILL.md` 包名为 `dsh-plugin-better-mcp`。
- **FR-008**: `.dsh/skills/real-device-test/` MUST 强制执行四重隔离（同版本独立 `@deepseek-ai/dsh@0.3.0-rc.1`、独立 `DSH_HOME`、独立 profile 与独立 `test-workspace`、禁止触碰 `~/.dsh` 与仓库/worktree），新增 `gui-down.sh`，更新 `setup-env.sh`、`register-workspace.mjs`、`gui-up.sh`、`mock-provider.mjs`、`mcp-cases.mjs`、`visibility-cases.mjs`、`mcp-browser-cases.mjs` 与 `SKILL.md`/`references/`，移除不适用的模板 `run-test.mjs` 与 `browser-test.mjs`。
- **FR-009**: `.specify/constitution.md` MUST 升级至 `4.0.0`（对齐模板宪章 v3.0.0）：保留原则 I 传递依赖规则并补充 `peerDependencies` 规则；重定义原则 II 为五项测试原则；升级原则 IV 交付门禁为 `pnpm format && pnpm run full-check`；新增原则 VII「脚本输出克制」；在 Governance 新增「Spec 阶段门禁」表。
- **FR-010**: `.specify/templates/tasks-template.md`、`.dsh/skills/speckit-tasks/SKILL.md`、`.dsh/skills/speckit-worktree-finish/SKILL.md`、`docs/development.md`、`docs/i18n.md`、`docs/known-risks.md` 与 `CHANGELOG.md` MUST 同步更新，消除规则冲突与失效引用，保持单一文档归属与当前旧 Spec Kit 流程。

### Key Entities

- **函数边界单元测试（`test:code`）**: 纯 Node 环境下的前后端纯逻辑测试、后端 `apply` 接线测试与宿主依赖版本锁定校验。
- **最小发布防线（`test:dist`）**: 基于 `tsdown.config.ts` 与 `package.json` 单一事实源的产物新鲜度与 `npm pack` 进出包回归校验。
- **克制输出轮询脚本（`.specify/scripts/wait-*.sh`）**: 非 TTY 安全的 PR 检查、PR 合并与 Actions run 等待脚本。
- **四重隔离实机测试套件（`real-device-test`）**: 针对 `dsh-plugin-better-mcp` 的隔离宿主安装、独立 `DSH_HOME`、独立 profile 与非仓库 `test-workspace` 端到端验证脚本集。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 测试套件中非插件 shell 脚本测试、静态元数据/文案测试、`renderToStaticMarkup` 静态 HTML 断言、`makeClientCtx` 前端假上下文、CSS 源码字面值断言与 `dist/client.js` 源码字符串断言数量为 `0`。
- **SC-002**: 构建产物新鲜度与 `package-pack` 校验对 `tsdown.config.ts` 及 `package.json` `exports` 声明产物的覆盖率为 `100%`，零硬编码双写。
- **SC-003**: 在非 TTY 管道下运行 `wait-pr-checks.sh`、`wait-pr-merge.sh` 与 `wait-ci-run.sh` 时，刷屏行数为 `0`，状态未变周期输出 `0` 行，启动、状态变化与终态输出简洁单行信息，退出码准确反映通过/失败。
- **SC-004**: 四重隔离实机测试在独立 `DSH_HOME`、独立 `@deepseek-ai/dsh@0.3.0-rc.1` 与非仓库 `test-workspace` 下通过 `mcp-cases.mjs`（`A1` + `M1`–`M6`）与 `mcp-browser-cases.mjs`（`B0`–`B4` + 浏览器零报错），本机 `~/.dsh` 与仓库零污染，`gui-down.sh` 后无残留进程。
- **SC-005**: 宪章、模板、技能与 `docs/` 零规则冲突与失效引用，`pnpm format && pnpm run full-check` 以退出码 `0` 通过。

## Assumptions

- 本次变更不升级 `@deepseek-ai/dsh-*` 锁定版本号（保持 `0.3.0-rc.1`）。
- 单元测试保持纯 Node 环境，不引入任何 DOM 模拟库。
- 本次任务沿用本项目现有的旧 Spec Kit 流程，不批量改造无关 Spec Kit 技能结构。
