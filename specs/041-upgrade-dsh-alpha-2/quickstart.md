# Quickstart: 验证 DSH 0.4.0-alpha.2 升级与兼容修复

## 1. 依赖一致性检查

```sh
pnpm install
pnpm peers check
pnpm dedupe --check
```

预期：全部退出码为 0，锁文件中全部 `@deepseek-ai/dsh-*` 唯一锁定在 `0.4.0-alpha.2`。

## 2. 格式化与全量质量门禁

```sh
pnpm format
pnpm run full-check
```

预期：`typecheck`、`lint`、`test:code`、`build` 与 `test:dist` 全部通过（退出码 0）。

## 3. 四重隔离实机验证（DSH 0.4.0-alpha.2）

```sh
eval "$(.dsh/skills/real-device-test/scripts/setup-env.sh --export)"
(cd "$RDT_PROFILE_DIR" && node run-test.mjs)
eval "$(.dsh/skills/real-device-test/scripts/gui-up.sh)"
node .dsh/skills/real-device-test/scripts/browser-test.mjs
.dsh/skills/real-device-test/scripts/gui-down.sh --clean
```

预期：
- `setup-env.sh` 解析并安装 `@deepseek-ai/dsh@0.4.0-alpha.2` 至隔离缓存目录。
- `run-test.mjs` 用例 A1、B1、B2、B3 全部通过（退出码 0）。
- `browser-test.mjs` 用例 C1–C5 全部通过且控制台报错为 0。
- `gui-down.sh --clean` 正常停止进程树并清理临时目录。
