# 逃宝匿名使用统计上线清单

这套统计运行在独立的阿里云 Function Compute 函数 `taobao-escape-analytics`，不可复用图片识别函数或其日志库。

## 收集边界

- 只记录匿名访问标识、会话标识、事件名、时间、页面路径、来源域名、设备类别与少量漏斗字段。
- 不上传购物车截图、商品名称、价格、用户输入内容、原始报错、手机号或账号信息。
- 事件白名单：`page_open`、`screenshot_upload_started`、`recognition_completed`、`recognition_failed`、`mock_checkout_completed`、`next_day_review_completed`。

## 上线步骤

1. 新建独立 FC 服务与函数，名称为 `taobao-escape-analytics`；Node.js 20，入口 `fc_handler.handler`。
2. 执行 `powershell -ExecutionPolicy Bypass -File scripts/build-analytics-fc-package.ps1`，只上传生成的统计函数压缩包。
3. 为该函数单独配置 SLS 日志项目与 Logstore，保留期设为 30 天；不要给图片识别函数增加任何统计逻辑或日志配置。
4. 将函数 HTTP 地址写入 `runtime-config.js` 的 `TAOBAO_ESCAPE_ANALYTICS_ENDPOINT`，并将 `TAOBAO_ESCAPE_ANALYTICS_ENABLED` 改为 `true`。两项必须同一次发布。
5. 在启用前，把正式来源加入函数 CORS 白名单。当前已预置 GitHub Pages、`https://taobye.cn` 与 `https://www.taobye.cn`。
6. 用无痕窗口验证页面打开、上传、识别成功和识别失败各有一条事件；随后人工断开统计端点，确认上传和识别不受影响。

## 指标口径

- 打开人数：去重 `visitor_id` 的 `page_open`。
- 开始使用人数：去重 `visitor_id` 的 `screenshot_upload_started`。
- 成功使用人数：去重 `visitor_id` 的 `recognition_completed`。

未完成上述步骤时，开关必须保持 `false`。
