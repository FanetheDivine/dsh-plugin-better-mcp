// 工具声明测试：全部已注册工具的 parameters 必须是宿主可克隆的无损 JSON。
// 宿主在枚举工具声明时克隆 parameters，克隆失败会抛错并终止进程；写法见 docs/how-it-works.md。
import { describe, expect, it, vi } from 'vitest';

import { apply } from '../src/index.ts';
import { makeCtx, volatile } from './helpers.ts';
import { assertLosslessJson, LosslessJsonError } from './support/lossless-json.ts';

/** 取出声明里的 parameters 字段。 */
function parametersOf(tool: unknown): Record<string, unknown> {
  const definition = tool as { name?: string; parameters?: Record<string, unknown> };
  if (definition.parameters === undefined) {
    throw new Error(`工具 ${definition.name ?? '<unknown>'} 缺少 parameters`);
  }
  return definition.parameters;
}

describe('已注册工具的声明', () => {
  it('经真实注册入口收集到工具，全部声明都是无损 JSON', async () => {
    const config = { servers: volatile({}) };
    const ctx = makeCtx({ config });
    apply(ctx, config);
    await vi.waitFor(() =>
      expect(ctx._registeredTools.some((tool) => tool.name === 'mcp_manage')).toBe(true),
    );
    expect(ctx._registeredTools.length).toBeGreaterThan(0);
    for (const tool of ctx._registeredTools) {
      expect(() => assertLosslessJson(parametersOf(tool)), String(tool.name)).not.toThrow();
    }
    ctx._dispose();
  });

  it('声明是对象根且不含 $schema 与 ~standard', async () => {
    const config = { servers: volatile({}) };
    const ctx = makeCtx({ config });
    apply(ctx, config);
    await vi.waitFor(() =>
      expect(ctx._registeredTools.some((tool) => tool.name === 'mcp_manage')).toBe(true),
    );
    for (const tool of ctx._registeredTools) {
      const parameters = parametersOf(tool);
      expect(parameters.type).toBe('object');
      expect(Object.hasOwn(parameters, '$schema')).toBe(false);
      expect(Object.hasOwn(parameters, '~standard')).toBe(false);
    }
    ctx._dispose();
  });
});

describe('无损 JSON 校验', () => {
  it('通过时返回深拷贝，副本与原始互不影响', () => {
    const source = {
      type: 'object',
      properties: { server: { type: 'string' } },
    };
    const copy = assertLosslessJson(source) as typeof source;
    expect(copy).toEqual(source);
    expect(copy).not.toBe(source);
    expect(copy.properties).not.toBe(source.properties);
    copy.properties.server.type = 'number';
    expect(source.properties.server.type).toBe('string');
  });

  it('拒绝不可枚举键', () => {
    const value = { type: 'object' };
    Object.defineProperty(value, 'hidden', { value: 1, enumerable: false });
    expect(() => assertLosslessJson(value)).toThrow(LosslessJsonError);
    expect(() => assertLosslessJson(value)).toThrow(/hidden/);
  });

  it('拒绝嵌套的不可枚举键', () => {
    const inner = { type: 'string' };
    Object.defineProperty(inner, 'hidden', { value: 1, enumerable: false });
    expect(() => assertLosslessJson({ properties: { server: inner } })).toThrow(/hidden/);
  });

  it('拒绝符号键', () => {
    expect(() => assertLosslessJson({ [Symbol('k')]: 1 })).toThrow(/符号键/);
  });

  it('拒绝 NaN、Infinity 与 -0', () => {
    expect(() => assertLosslessJson({ v: Number.NaN })).toThrow(/有限数字/);
    expect(() => assertLosslessJson({ v: Number.POSITIVE_INFINITY })).toThrow(/有限数字/);
    expect(() => assertLosslessJson({ v: -0 })).toThrow(/有限数字/);
  });

  it('拒绝循环引用', () => {
    const value: Record<string, unknown> = { type: 'object' };
    value.self = value;
    expect(() => assertLosslessJson(value)).toThrow(/循环引用/);
  });

  it('拒绝类实例', () => {
    class Custom {
      type = 'object';
    }
    expect(() => assertLosslessJson(new Custom())).toThrow(/原型/);
  });

  it('拒绝稀疏数组', () => {
    // biome-ignore lint/suspicious/noSparseArray: 构造稀疏数组是本用例的目的
    const sparse = [1, , 3];
    expect(() => assertLosslessJson(sparse)).toThrow(/连续下标/);
  });

  it('拒绝数组附加属性', () => {
    const list = [1, 2] as number[] & { extra?: number };
    list.extra = 3;
    expect(() => assertLosslessJson(list)).toThrow(/连续下标/);
  });

  it('接受 null、布尔、字符串与有限数字', () => {
    expect(assertLosslessJson(null)).toBeNull();
    expect(assertLosslessJson(true)).toBe(true);
    expect(assertLosslessJson('x')).toBe('x');
    expect(assertLosslessJson(0)).toBe(0);
  });
});
