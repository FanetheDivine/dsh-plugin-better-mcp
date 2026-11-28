# Requirements Checklist: 按 pre-step 注入 active MCP instructions

**Purpose**: 检查本规格的需求完整性、可测试性与范围收敛
**Created**: 2026-11-29
**Feature**: [spec.md](../spec.md)

## Scope

- [x] CHK001 变更范围明确为共享服务器，`workspace: true` 实例保持现有行为。
- [x] CHK002 明确不做资源访问收紧与配置开关。
- [x] CHK003 明确 instructions 从 system prompt 移出，进入会话消息流。

## Behavior

- [x] CHK004 inactive 服务器不注入 instructions，验收可观测。
- [x] CHK005 active 服务器在 pre-step 缺失时注入，已有可见消息时不重复。
- [x] CHK006 压缩移除可见消息后能补注入。
- [x] CHK007 外部共享服务器不被拦截或改写。

## Quality

- [x] CHK008 每项需求都有对应的验收场景或成功标准。
- [x] CHK009 宿主契约依赖已写入风险与假设。
- [x] CHK010 规格未包含实现细节或文件路径。

## Notes

- 全部条目在 2026-11-29 的需求审查中确认。