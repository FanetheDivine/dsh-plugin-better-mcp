# Changelog

## [0.1.8] - 2026-11-28

## Unreleased

### Fixed

- 共享服务器未激活时不再把宿主注入的 instructions 留在 system prompt，改为 active 后由 agent pre-step 写入表层日志。

### Changed

- instructions 按表层日志可见性去重；压缩移出后由下一步补注入。
