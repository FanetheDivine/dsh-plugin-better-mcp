# Feature Specification: 移除 MCP 资源服务依赖与宿主行影响文档

**Feature Branch**: `029-optional-mcp-resources`

**Created**: 2026-12-02

**Status**: Draft

**Input**: 用户要求：(1) 修复关闭「MCP 资源工具」停用宿主行 `mcp-resources` 后 better-mcp 懒加载失效、全部 MCP 工具被注入的问题；(2) 完全移除本插件对 `mcpResources` 的依赖，包括 `package.json`；(3) 列出 `harness-dev-context`、`mcp-resources`、`workspace-dependencies` 三个宿主行停用后，其余插件应保持硬依赖还是改为可选依赖或降级；(4) 真机验收在新建的独立 profile 中完成，不改动本机配置；(5) 实现后合并 PR 并发新版本。

## Open Decisions

无。全部决策已答复；两项因需求变更失效，记录在 `Clarifications`。

## Clarifications

### Session 2026-12-02

- [D-001] 影响文档位置 -> 新增 `docs/host-service-dependencies.md`，`AGENTS.md` 文档索引加一行。
- [D-002] 文档覆盖范围 -> 当前 desktop profile 已装第三方插件 + profile 挂载的官方 `@deepseek-ai/*` 包。
- [D-003] `mcpResources` 缺席期间工作区服务器普通工具 -> 照常可用，仅资源读取能力缺席。
- [D-004] 运行期重新启用该行时自动接回资源转发 -> 失效：资源转发整体移除，不再有接回路径。
- [D-005] 降级是否向模型提示 -> 失效：不再存在降级路径；能力缺席由文档说明。
- [D-006] 真机验收方式 -> 用户改判：必须新建独立 profile 校验，不得改动本机 profile。
- [D-007] 其它仓库是否同时改动 -> 本次只改本仓库。
- [R-001] 需求变更 -> 完全移除对 `mcpResources` 的依赖，含 `package.json` 依赖声明、类型引用与运行时装配。
- [R-002] 内部名守卫保留 -> `tools/pre-execute` 守卫不依赖该服务，继续拒绝模型直接访问工作区内部服务器名。

## Review Record

- 2026-12-02 | Decision: Waived | Scope: current full document | Open items: none | Risks: 工作区服务器资源读取能力随依赖一起移除；宿主可能以内部名注册 provider，由守卫拒绝模型访问 | Basis: 用户答复决策并要求「后续自行推进」。

### 探索发现

- 三个宿主行中只有 `mcp-resources` 注册 cordis 服务 `mcpResources`；`harness-dev-context` 是提示段与会话投影的消费者，`workspace-dependencies` 只注册工具 `load_workspace_dependencies`。后两行都不提供服务。
- 全安装扫描（238 个 loader 目标）中依赖该服务的只有 `dsh-plugin-better-mcp`；`@deepseek-ai/dsh-mcp-client` 用嵌套 `ctx.inject(['mcpResources'])` 只包住 provider 注册，是正确写法；`@deepseek-ai/dsh-tool-cordis` 仅在静态 API 目录里提到服务名。
- 当前 cordis 版本没有 `inject: { required, optional }` 对象形式，可选依赖只能靠嵌套 `ctx.inject(...)` 或 `ctx.get(name)` 表达。
- 停用该服务时 better-mcp 仍挂载服务器，`dsh-mcp-client` 全局注册 `mcp__<server>__*` 工具，而 `tools.restrict` 不执行，结果是 `lazy: true` 的服务器工具对全部会话可见（fail-open）。
- 共享服务器（`workspace !== true`）的资源由宿主 `dsh-mcp-client` 注册 provider，与本插件无关。
- `src/visibility.ts` 已把 resources 声明为可选依赖，缺失时调用点均为 `?.`；`tests/helpers.ts` 的 `ctx.inject` 按「全部服务可用才执行回调」模拟，新增「服务缺席」开关即可覆盖缺陷路径。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 停用资源工具后 MCP 管理照常工作 (Priority: P1)

用户在「官方功能开关」里关闭「MCP 资源工具」，宿主行 `mcp-resources` 被停用。之后打开新会话，`mcp_manage` 仍在工具列表中，懒加载的服务器工具仍默认隐藏，激活某台服务器后其工具出现，会话里也能看到 MCP 目录消息。

**Why this priority**: 这是用户报告的失效本身：资源工具是可选能力，关闭它不应连带关闭整个 MCP 管理面板与懒加载。

**Independent Test**: 在新建 profile 中停用该行后启动 DSH，新会话调用 `mcp_manage` 列出服务器并激活 fixture 服务器，检查其 `mcp__<server>__*` 工具从隐藏变为可用，且会话出现目录消息。

**Acceptance Scenarios**:

1. **Given** `mcp-resources` 行已停用，**When** 新会话开始，**Then** `mcp_manage` 出现在该 Agent 的工具列表中。
2. **Given** 一台 `lazy: true` 服务器尚未激活，**When** 检查工具列表，**Then** 该服务器的 `mcp__<server>__*` 工具不可见。
3. **Given** 用户通过 `mcp_manage` 激活该服务器，**When** 下一步开始，**Then** 该服务器工具可见，并收到一条 MCP 目录消息。
4. **Given** 工作区服务器（`workspace: true`）已激活，**When** 用户调用其普通工具，**Then** 调用成功。

---

### User Story 2 - 插件不再依赖资源服务 (Priority: P1)

插件作者与用户都不需要宿主安装 `mcp-resources` 行：插件不声明该包依赖，类型入口不引用它，运行时不注册 provider。工作区服务器的资源读取不再由本插件提供；共享服务器的资源仍由宿主提供。

**Why this priority**: 只有彻底移除依赖，才能保证任何宿主行组合下插件行为一致，不再出现整条运行时被单个服务门禁的情形。

**Independent Test**: 检查 `package.json`、`pnpm-workspace.yaml`、`src/` 中不再出现该包；在停用与启用该行的两个 profile 中，插件启动后的工具列表与目录消息一致。

**Acceptance Scenarios**:

1. **Given** 插件源码与清单，**When** 搜索 `@deepseek-ai/dsh-mcp-resources` 与 `mcpResources`，**Then** 结果为 0。
2. **Given** `mcp-resources` 行启用且工作区服务器 active，**When** 调用三个资源工具，**Then** 本插件不提供该服务器的 provider，资源读取不经过本插件。
3. **Given** 模型用工作区内部名调用资源工具，**Then** 调用被拒绝并说明不允许直接访问内部服务器。

---

### User Story 3 - 三个宿主行的影响可查 (Priority: P2)

用户或插件作者查文档，能知道 `harness-dev-context`、`mcp-resources`、`workspace-dependencies` 各自在宿主里承担什么、提供 cordis 服务还是工具或提示段、哪些插件依赖它、关闭后会怎样、以及应保持硬依赖还是自带降级。

**Why this priority**: 避免同类失效在其它插件重复出现，也是本次调查的交付物。

**Independent Test**: 打开文档，逐行核对每个声明依赖的插件都能在安装目录找到对应声明与使用位置，且「不提供服务」的两行能查到核查依据。

**Acceptance Scenarios**:

1. **Given** 影响文档，**When** 阅读 `mcp-resources` 一节，**Then** 能查到提供方包名、服务名、全部依赖插件与各自处置建议。
2. **Given** 某个插件被标为硬依赖，**When** 查阅其条目，**Then** 文档给出文件位置与降级语义。
3. **Given** `harness-dev-context` 或 `workspace-dependencies`，**When** 查阅其条目，**Then** 文档说明它不注册服务、停用只影响自身贡献，并给出受影响插件与处置建议。

### Edge Cases

- 宿主行启用时，工作区实例仍由 `mcpManager` 挂载，宿主可能以内部名注册 provider：模型直接调用被守卫拒绝；资源服务器提示由 presentation 过滤内部名。
- 共享服务器资源：由宿主提供，行为不因本插件改变。
- 工作区服务器 active 且无资源能力：普通工具调用成功，不产生资源相关错误。
- 仅停用 `harness-dev-context` 或 `workspace-dependencies`：本插件行为不变。
- 既有会话在依赖移除前已使用过公开名资源：新会话不再提供，旧消息不追溯。
- 宿主升级后 `mcpResources` 类型或包名变化：插件无引用，不受影响。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 会话运行时（可见性限制、`mcp_manage` 工具、目录消息、工作区绑定与代理、instructions）MUST NOT 以 `mcpResources` 服务存在为前提。
- **FR-002**: 插件 MUST NOT 注册 MCP resource provider，MUST NOT 引用 `@deepseek-ai/dsh-mcp-resources` 的类型或运行时导出。
- **FR-003**: `package.json` MUST NOT 声明该包；`pnpm-workspace.yaml` MUST 移除对应 `minimumReleaseAgeExclude` 条目；锁文件 MUST 同步更新。
- **FR-004**: 本插件 MUST NOT 提供工作区服务器的资源读取；共享服务器资源仍由宿主提供。
- **FR-005**: 资源工具的 pre-execute 守卫 MUST 保留，拒绝模型以内部服务器名直接调用，且 MUST NOT 依赖该服务。
- **FR-006**: 仓库 MUST 提供三个宿主行的影响文档，逐行覆盖：行 id、提供方包、提供的服务或工具或提示段、依赖插件、运行期使用位置、停用后的表现与处置建议。
- **FR-007**: 文档 MUST 标注每项依赖的强弱（硬依赖、可选依赖、仅文档引用）与降级语义；不提供服务的行 MUST 写明核查依据。
- **FR-008**: 文档 MUST 记录当前 cordis 版本表达可选依赖的方式，并说明本插件已不需要该服务。
- **FR-009**: 资源能力缺席 MUST 视为设计内行为：插件 MUST NOT 因此报错、告警降级或改变其它能力。
- **FR-010**: 真机验收 MUST 在新建的独立 profile 中完成，MUST NOT 改写本机 profile 配置。

### Key Entities

- **宿主行**：profile `cordis.patch.yml` 里可置 `disabled: true` 的 loader 条目，如 `mcp-resources`。
- **服务依赖**：插件 `inject` 声明与 `ctx.inject` 嵌套接入的 cordis 服务，区分硬依赖与可选依赖。
- **内部服务器名**：工作区实例在全局 `mcpManager` 中的注册名，模型不得直接访问。
- **影响文档**：记录三个宿主行的提供物、依赖方与处置建议的开发者文档。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 停用 `mcp-resources` 行的 profile 中，新会话 `mcp_manage` 可调用，未激活服务器的 `mcp__<server>__*` 工具在工具 schema 中出现 0 次。
- **SC-002**: 同一会话激活服务器后，其工具在下一步 schema 中出现，会话中出现 1 条该服务器的目录消息。
- **SC-003**: `package.json`、`pnpm-workspace.yaml`、`src/` 中 `@deepseek-ai/dsh-mcp-resources` 与 `mcpResources` 出现 0 次。
- **SC-004**: 模型以内部名调用三个资源工具时 100% 被拒绝；本插件不再注册任何 resource provider。
- **SC-005**: `pnpm full-check` 通过；测试覆盖「服务缺席」与「守卫不依赖服务」两条路径。
- **SC-006**: 影响文档覆盖三行与全部相关插件，每条依赖给出文件位置；「不提供服务」的两行给出源码核查依据。
- **SC-007**: 真机验收记录使用新建独立 profile，本机 profile 的 `cordis.patch.yml` 前后一致。

## Assumptions

- 宿主版本为当前 Desktop 安装的 0.2.2-rc.5 系列；`ctx.inject` 在服务不可用时保持待命、可用时执行回调。
- `mcp-resources` 行提供 `mcpResources` 服务，并在有 provider 注册时才注册三个同名资源工具。
- `harness-dev-context` 与 `workspace-dependencies` 不注册服务，停用只移除自身提示段、投影或工具。
- 当前 profile 未停用 `mcp-resources`；复现与验收在新建 profile 中进行。
- 工作区实例仍通过 `ctx.mcpManager` 挂载，因此宿主会以内部名注册资源 provider；守卫与提示过滤负责隔离。