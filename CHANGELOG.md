# Changelog

## Unreleased

### Changed

- 实机测试 `gui-up.sh` 在期望端口被占用时保持占用进程运行，改由系统分配空闲端口并从启动日志导出实际端口为 `RDT_GUI_PORT`；新增 `tests/gui-up.test.ts`，同步 `real-device-test` skill 的端口说明。
