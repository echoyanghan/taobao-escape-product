# 逃宝每日数据检查 SOP

## 目的

每天用同一套口径查看产品是否有人打开、上传、识别、下单和完成次日确认，同时不影响线上产品服务。

## 固定口径

- 访客数：按 `visitor_id` 去重。
- 有效行为：白名单事件总数，不计 FC 启动、监控和请求生命周期日志。
- 上传人数：按 `screenshot_upload_started` 的访客去重。
- 识别成功人数：按 `recognition_completed` 的访客去重。
- 下单人数：按 `mock_checkout_completed` 的访客去重。
- 次日确认人数：按 `next_day_review_completed` 的访客去重。

## 每日流程

1. 打开 SLS 项目 `serverless-cn-hangzhou-0ee0d8cd-b07a-58a7-9a52-43579437cb2f` 的 `default-logs`。
2. 选择“今天”或“最近 7 天”，只筛选包含 `event_name` 的日志；不要把 `FCInstanceMetrics`、`FCRequestMetrics` 或 `FC Invoke Start/End` 计入产品行为。
3. 记录去重访客、总事件数和六类事件次数，并与前一天快照比较。
4. 如 `recognition_failed` 大于 0，或 `recognition_completed` 明显低于 `screenshot_upload_started`，先核对识别服务状态；不要为了统计调整识别函数。
5. 将当日数字记录在看板快照或日报中。只写汇总指标，不复制用户图片、商品名、价格或原始日志。

## 自动化方案

`analytics-dashboard/` 是静态看板。自动更新时，新增一个独立的只读“汇总函数”：

- 仅授予它读取该 SLS Project/Logstore 的最小权限；不复用 `taobao-escape-recognition`，不写入生产数据。
- 汇总函数只返回日期、去重访客、事件总数和六类事件计数。
- 在 `analytics-dashboard/dashboard-config.js` 中填入汇总端点后，看板会自动读取数据。看板会发送 `from=YYYY-MM-DD` 和 `to=YYYY-MM-DD`，支持今天、昨天、近 7 天、上线至今或任意日期范围；端点失败时只保留上线至今的最近快照，避免误把快照当作指定日期的数据。
- 汇总接口不返回 `visitor_id`、session、图片、商品或任何原始日志。
