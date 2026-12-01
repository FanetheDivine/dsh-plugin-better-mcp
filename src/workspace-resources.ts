/** 资源工具的内部服务器名守卫；不依赖宿主 MCP 资源服务。 */
import type { PreToolDecision, ToolExecution } from '@deepseek-ai/dsh-tools';

import type { Context } from './types.ts';
import { isWorkspaceInternalName } from './workspace-names.ts';

/** 本插件内部实例不得被直接访问的三个全局资源工具。 */
const RESOURCE_TOOL_NAMES = [
  'list_mcp_resources',
  'list_mcp_resource_templates',
  'read_mcp_resource',
] as const;

type ResourceToolName = (typeof RESOURCE_TOOL_NAMES)[number];

/** tools/pre-execute 监听器：以管理器当前配置名为准拒绝内部服务器。 */
export async function workspaceResourceGuard(
  ctx: Context,
  exec: ToolExecution,
  next: () => Promise<PreToolDecision>,
): Promise<PreToolDecision> {
  const internalNames = ctx.mcpManager
    .list()
    .filter((view) => view.configured)
    .map((view) => view.name);
  return guardWorkspaceResourceCall(exec, internalNames) ?? next();
}

/** 拒绝三个全局资源工具直接访问本插件内部名。 */
export function guardWorkspaceResourceCall(
  exec: Readonly<ToolExecution>,
  internalNames?: Iterable<string>,
): PreToolDecision | undefined {
  if (!RESOURCE_TOOL_NAMES.includes(exec.name as ResourceToolName)) return undefined;
  if (typeof exec.arguments !== 'object' || exec.arguments === null) return undefined;
  const server = (exec.arguments as { server?: unknown }).server;
  if (typeof server !== 'string' || !isWorkspaceInternalName(server)) return undefined;
  if (internalNames !== undefined && ![...internalNames].includes(server)) return undefined;
  return {
    kind: 'deny',
    reason: 'Direct access to workspace-internal MCP resource servers is not allowed.',
  };
}
