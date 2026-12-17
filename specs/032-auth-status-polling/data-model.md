# Data Model: 待鉴权图标与状态轮询

## 侧栏按钮视觉状态

| 状态 | 条件 | `data-attention` | 前景色令牌 | 动画与滤镜 |
| --- | --- | --- | --- | --- |
| 常规 | 无未鉴权 OAuth 服务器 | 未设置 | `--dsw-alias-label-secondary` | 无 |
| 待鉴权 | 存在至少一台未鉴权 OAuth 服务器 | `"true"` | `--dsw-alias-state-warn-primary` | 无 |

## 状态轮询调度参数

| 参数 | 值 | 说明 |
| --- | --- | --- |
| `STATUS_POLL_INTERVAL_MS` | `10_000` | 前一次请求完成后等待下一次读取的毫秒数 |
| 首次读取时机 | 立即 | `startStatusPolling` 启动后立即调用 `refresh()` |
| 调度方式 | 串行 | 上一次 `refresh()` 解决或拒绝后才设置下一次 `setTimeout` |
