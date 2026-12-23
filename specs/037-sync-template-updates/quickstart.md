# Quickstart: 验证模板最近两次更新同步

## 1. 验证 release 技能与脚本结构

- 确认 `.specify/scripts/wait-ci-run.sh` 已不存在。
- 确认 `.dsh/skills/release/scripts/wait-ci-run.sh` 与 `.dsh/skills/release/scripts/wait-npm-version.sh` 存在且通过语法检查：

```sh
bash -n .dsh/skills/release/scripts/wait-ci-run.sh .dsh/skills/release/scripts/wait-npm-version.sh
```

## 2. 验证 `wait-npm-version.sh` 自动读取包名与版本

使用临时 mock `NPM_BIN`（结束后自动清理），验证默认读取仓库 `package.json` 的包名 `dsh-plugin-better-mcp` 与版本号并匹配退出码 0：

```sh
tmp_dir="$(mktemp -d)"
cat <<'SH' > "$tmp_dir/npm"
#!/usr/bin/env bash
if [[ "$1" == "view" && "$2" == "dsh-plugin-better-mcp" && "$3" == "version" ]]; then
  node -e 'process.stdout.write(require("./package.json").version + "\n")'
  exit 0
fi
exit 1
SH
chmod +x "$tmp_dir/npm"
NPM_BIN="$tmp_dir/npm" bash .dsh/skills/release/scripts/wait-npm-version.sh --interval 1 --timeout 10
rm -rf "$tmp_dir"
```

预期输出包含 `[wait-npm-version] waiting for dsh-plugin-better-mcp@...` 与 `[wait-npm-version] MATCH: dsh-plugin-better-mcp@...`，退出码为 0。

## 3. 验证全量门禁与构建输出级别

```sh
pnpm format && pnpm run full-check
```

预期退出码为 0，`dist/` 产物与类型声明完整生成且 `test:code`、`test:dist` 全部通过，同时 `tsdown` 不输出常规 info 级日志。
