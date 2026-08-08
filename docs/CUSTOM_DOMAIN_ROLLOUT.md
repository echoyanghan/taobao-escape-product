# taobye.cn 上线清单

## 目标与回退

- 新入口：`https://taobye.cn`
- 稳定回退入口：`https://echoyanghan.github.io/taobao-escape-product/?v=20260720p`
- 在新入口完成页面、HTTPS、上传和真实截图识别验证前，不修改或停用旧入口。

## DNS 记录

在阿里云 DNS 中为根域名 `@` 添加四条 A 记录：

| 主机记录 | 记录类型 | 记录值 |
| --- | --- | --- |
| `@` | `A` | `185.199.108.153` |
| `@` | `A` | `185.199.109.153` |
| `@` | `A` | `185.199.110.153` |
| `@` | `A` | `185.199.111.153` |

可选：为 `www` 添加 CNAME 到 `echoyanghan.github.io`。GitHub Pages 会在根域名和 `www` 之间做标准重定向；正式入口固定使用根域名 `taobye.cn`。

## GitHub Pages

1. 合入本分支中的根目录 `CNAME` 文件。
2. 在仓库 Settings -> Pages 的 Custom domain 填写 `taobye.cn` 并保存。
3. 等待 GitHub DNS 检查通过，再启用 Enforce HTTPS。
4. 线上读取 `https://taobye.cn/runtime-config.js`，确认仍指向生产图片识别 FC。

## 识别跨域与验收

1. 在生产图片识别 FC 的 CORS 白名单中新增 `https://taobye.cn` 和 `https://www.taobye.cn`，保留 `https://echoyanghan.github.io`。
2. 新域名预检请求应返回 HTTP 204 且允许来源为新域名；空请求应返回受控 HTTP 400。
3. 使用固定购物车截图在 120 秒内完成识别，确认结构化商品结果正常。
4. 分别从新、旧链接验证：页面打开、上传、识别、结算与次日确认。
5. 全部通过后才对外发布新域名；旧链接长期保留。

## 当前状态

域名已购买，等待注册局实名审核完成。审核通过前不添加 DNS 记录，也不修改 GitHub Pages 的 Custom domain 设置。
