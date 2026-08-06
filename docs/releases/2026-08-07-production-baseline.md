# 2026-08-07 生产基线

## 当前状态

- 用户链接：`https://echoyanghan.github.io/taobao-escape-product/?v=20260720p`
- GitHub `main`：`4a482f98ca19853ea79cbb8c225e62c3e523481c`
- 正式识别地址：`https://taobao-ognition-tspknrcavq.cn-hangzhou.fcapp.run`
- 正式链路：`GitHub Pages -> 阿里云 FC（杭州）-> 阿里百炼 qwen3-vl-flash`
- FC 函数：`taobao-escape-recognition`
- FC 稳定包：`artifacts/stable/taobao-escape-fc-20260807-baseline-a51fb42e.zip`
- FC 稳定包 SHA256：`A51FB42EEB92A9FE6CB521306335904EF008175E60E919F8E935E23DC90E1489`

## 已完成验证

- GitHub Pages 页面可以打开。
- 线上页面当前加载的 `app.js` 不会向生产 FC 发送统计请求。
- FC 空请求不再返回 502，并返回预期业务错误。
- GitHub Pages 来源的跨域响应头正确。
- 固定真实截图约 14 秒返回 4 条商品记录。

## 已知差异

- GitHub `main` 暂时仍包含未完成的统计代码，但对应 Pages 发布仍在排队，尚未成为当前线上版本。
- 热修复分支 `hotfix/disable-production-analytics`、提交 `2187865` 已撤除该半成品，测试通过，等待按发布流程审阅后合入。
- 因此前没有发布清单，当前线上 Pages 对应的精确提交无法可靠确认；这是建立本记录要解决的问题。

## 本次基线结论

当前可用生产能力以稳定 FC 包及线上实际检查结果为准。在热修复合入、Pages 发布完成并再次验收前，不创建首个 `prod-*` 标签，避免给仓库中尚未实际生效的状态贴上错误的生产标签。
