# Quickstart: 验证 DSH 0.4.0-alpha.1 升级与实机端到端链路

## 1. 依赖一致性与全量检查

```sh
pnpm install
pnpm peers check
pnpm dedupe --check
pnpm format && pnpm run full-check
```

预期：全部命令退出码为 0，`tests/dependency-versions.test.ts` 与 `tests/package-pack.test.ts` 均通过。

## 2. 隔离实机测试（后端 + 浏览器）

```sh
eval "$(bash .dsh/skills/real-device-test/scripts/setup-env.sh --export "$(pwd)" "rdt-$(date +%Y%m%d-%H%M%S)")"
(cd "$RDT_PROFILE_DIR" && node run-test.mjs)
eval "$(bash .dsh/skills/real-device-test/scripts/gui-up.sh "$RDT_PROFILE")"
node .dsh/skills/real-device-test/scripts/browser-test.mjs
bash .dsh/skills/real-device-test/scripts/gui-down.sh "$RDT_PROFILE"
rm -rf "$RDT_RUN_ROOT"
```

预期：

- 隔离宿主版本为 `@deepseek-ai/dsh@0.4.0-alpha.1`。
- `run-test.mjs` 全部后端用例 `PASS`（退出码 0）。
- `browser-test.mjs` 全部浏览器用例 `PASS`（退出码 0），`consoleErrors` 与 `pageErrors` 均为 0。
