/**
 * 共享服务器 instructions 的拦截、捕获与 pre-step 投递。
 * 导出 InstructionRuntime、InstructionSource、instructionProjection 与摘要函数。
 */
import { createHash, randomUUID } from 'node:crypto';

import type {
  AssembleContext,
  AssembledSection,
  PromptPresentation,
} from '@deepseek-ai/dsh-system-prompt';

import { INSTRUCTION_SOURCE } from './constants.ts';
import type {
  Agent,
  Context,
  InstructionSource,
  ProjectionDefinition,
  ProjectionHandle,
  SessionEvent,
  UserMessage,
} from './types.ts';
import { isRecord } from './utils.ts';

export type { InstructionSource } from './types.ts';

/** 一台服务器最近一条 instructions 消息的可见位置。 */
export interface InstructionRecord {
  /** 消息所在 seq。 */
  readonly seq: number;
  /** 写入时的 instructions 摘要。 */
  readonly hash: string;
}

/** instructions 投影状态。 */
export interface InstructionState {
  /** 按公开服务器名记录最近一条消息。 */
  readonly messages: Readonly<Record<string, InstructionRecord>>;
}

/** 空投影状态。 */
const EMPTY_STATE: InstructionState = Object.freeze({
  messages: Object.freeze({}),
});

/** 读取一份摘要记录；格式不符时返回 undefined。 */
function readRecord(value: unknown): InstructionRecord | undefined {
  if (!isRecord(value)) return undefined;
  const { seq, hash } = value;
  if (typeof seq !== 'number' || !Number.isInteger(seq) || seq < 0) return undefined;
  if (typeof hash !== 'string' || hash === '') return undefined;
  return { seq, hash };
}

/** 校验持久化的投影状态。 */
export function parseInstructionState(value: unknown): InstructionState {
  if (!isRecord(value) || !isRecord(value.messages)) {
    throw new Error('better-mcp instruction state must contain messages');
  }
  const messages: Record<string, InstructionRecord> = {};
  for (const [serverName, item] of Object.entries(value.messages)) {
    const record = readRecord(item);
    if (record === undefined) {
      throw new Error(`better-mcp instruction state is invalid for '${serverName}'`);
    }
    messages[serverName] = record;
  }
  return { messages };
}

/** 折叠一条会话事件：记录本插件的 instructions 消息。 */
export function applyInstructionEvent(
  state: InstructionState,
  event: SessionEvent,
): InstructionState {
  if (event.type !== 'user/message') return state;
  const source = (event.data as { source?: unknown }).source;
  if (!isRecord(source) || source.kind !== INSTRUCTION_SOURCE) return state;
  const { serverName, hash } = source;
  if (typeof serverName !== 'string' || typeof hash !== 'string') return state;
  if (typeof event.seq !== 'number') return state;
  return {
    messages: { ...state.messages, [serverName]: { seq: event.seq, hash } },
  };
}

/** instructions 投影定义：宿主私有，不进入客户端快照。 */
export const instructionProjection = {
  key: INSTRUCTION_SOURCE,
  stateSchema: {
    parse: parseInstructionState,
  } as unknown as ProjectionDefinition<typeof INSTRUCTION_SOURCE, InstructionState>['stateSchema'],
  stateVersion: 1,
  init: () => EMPTY_STATE,
  apply: applyInstructionEvent,
} satisfies Omit<ProjectionDefinition<typeof INSTRUCTION_SOURCE, InstructionState>, 'wire'>;

/** InstructionRuntime 需要的宿主状态读取。 */
export interface InstructionCallbacks {
  /** 本插件管理的共享服务器名，按名称排序。 */
  readonly sharedServerNames: () => Iterable<string>;
  /** 工作区实例池内部名，用于排除同名实例 section。 */
  readonly internalNames: () => Iterable<string>;
  /** 一台服务器在当前 Agent 是否 active。 */
  readonly isActive: (agent: Agent, serverName: string) => boolean;
}

/** 计算 instructions 文本摘要。 */
export function instructionHash(text: string): string {
  return createHash('sha256').update(text).digest('hex').slice(0, 16);
}

/** 判断 section 是否属于本插件共享服务器。 */
function isSharedSection(
  name: string,
  shared: ReadonlySet<string>,
  internal: ReadonlySet<string>,
): boolean {
  return shared.has(name) && !internal.has(name);
}

/** 递归冻结消息。 */
function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const item of Object.values(value)) deepFreeze(item);
    Object.freeze(value);
  }
  return value;
}

/** 构造一条写入表层日志的 instructions 消息。 */
function instructionMessage(serverName: string, text: string, hash: string): UserMessage {
  return deepFreeze({
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text: `<system-reminder>\n${text}\n</system-reminder>` }],
    source: {
      kind: INSTRUCTION_SOURCE,
      form: 'instruction',
      serverName,
      hash,
    } satisfies InstructionSource,
  }) as unknown as UserMessage;
}

/** 拦截共享服务器 instructions，按 active 状态在 pre-step 投递。 */
export class InstructionRuntime {
  /** 最近一次装配捕获的 instructions，按服务器名索引。 */
  private captured = new Map<string, string>();
  /** 投影句柄。 */
  private projection: ProjectionHandle<InstructionState> | undefined;
  /** 已释放。 */
  private disposed = false;

  constructor(
    private readonly ctx: Context,
    private readonly callbacks: InstructionCallbacks,
  ) {}

  /** 注册 instructions 投影。 */
  async start(): Promise<void> {
    this.projection = await this.ctx.sessionProjections.register(instructionProjection);
  }

  /** 在装配完成后捕获并移除共享服务器 instructions section。 */
  async assemble(
    _presentation: PromptPresentation,
    _context: AssembleContext,
    next: () => Promise<PromptPresentation>,
  ): Promise<PromptPresentation> {
    const assembled = await next();
    const shared = new Set(this.callbacks.sharedServerNames());
    const internal = new Set(this.callbacks.internalNames());
    const captured = new Map<string, string>();
    const sections: AssembledSection[] = [];
    for (const section of assembled.sections) {
      if (section.name.startsWith('mcp:')) {
        const name = section.name.slice('mcp:'.length);
        if (isSharedSection(name, shared, internal)) {
          const text = section.text.trim();
          if (text !== '') captured.set(name, text);
          continue;
        }
      }
      sections.push(section);
    }
    this.captured = captured;
    return { ...assembled, sections };
  }

  /** 本步需要投递的 instructions 消息。 */
  messagesFor(agent: Agent): UserMessage[] {
    if (this.disposed) return [];
    const state = this.stateOf(agent);
    const shared = [...new Set(this.callbacks.sharedServerNames())].sort();
    const messages: UserMessage[] = [];
    for (const serverName of shared) {
      if (!this.callbacks.isActive(agent, serverName)) continue;
      const text = this.captured.get(serverName);
      if (text === undefined || text === '') continue;
      const hash = instructionHash(text);
      const record = state.messages[serverName];
      if (
        record !== undefined &&
        record.hash === hash &&
        agent.session.surface.nodes.includes(record.seq as never)
      ) {
        continue;
      }
      if (this.queued(agent, serverName, hash)) continue;
      messages.push(instructionMessage(serverName, text, hash));
    }
    return messages;
  }

  /** 读取 Agent 会话的 instructions 投影；读取失败时返回空状态。 */
  private stateOf(agent: Agent): InstructionState {
    if (this.projection === undefined) return EMPTY_STATE;
    try {
      return this.projection.stateOf(agent.session);
    } catch (error) {
      this.ctx.logger?.warn?.(`better-mcp: could not read MCP instruction state: ${String(error)}`);
      return EMPTY_STATE;
    }
  }

  /** 下一步队列是否已有同服务器同摘要的 instructions 消息。 */
  private queued(agent: Agent, serverName: string, hash: string): boolean {
    const queue = agent.inbox?.nextStep ?? [];
    return queue.some((message) => {
      const source: unknown = message.source;
      return (
        isRecord(source) &&
        source.kind === INSTRUCTION_SOURCE &&
        source.serverName === serverName &&
        source.hash === hash
      );
    });
  }

  /** 清除捕获并释放投影。 */
  dispose(): void {
    this.disposed = true;
    this.captured.clear();
    void this.projection?.dispose();
  }
}
