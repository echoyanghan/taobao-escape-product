# 逃宝发布与回滚规范

## 1. 分支边界

- `main`：只保存已经完成验收、允许上线的版本。
- `feature/*`：产品功能开发；统计使用固定分支 `feature/analytics`。
- `hotfix/*`：线上核心流程修复，只允许包含恢复所需的最小改动。
- `chore/*`：文档、构建和版本治理，不改变产品行为。
- 禁止直接在 GitHub 网页编辑 `main`。

## 2. 统计功能隔离

- 统计必须使用独立端点或独立 FC，不得修改生产图片识别函数来承载统计。
- 前端统计请求必须异步、短超时、吞掉统计侧错误并支持总开关。
- 统计服务不可用时，页面打开、截图上传、识别、结算和次日确认必须保持正常。
- 合入前必须验证关闭统计开关时不存在任何统计网络请求。

## 3. 发布门禁

每次发布先执行：

```powershell
powershell -ExecutionPolicy Bypass -File scripts/verify-release.ps1
```

该脚本任一步失败都会终止。发布门禁必须依次完成：

1. `node --check app.js`
2. `npm test`
3. FC 包可构建，且包内只有 `fc_handler.mjs`、`recognize-cart.js`、`package.json`
4. 测试 FC 空请求返回预期状态和正确 CORS
5. 固定真实截图在 120 秒内返回结构化商品结果
6. 记录 Git 提交、Pages 发布号、FC 包名、SHA256 和验证时间

缺少任意一项，不得覆盖生产。

## 4. FC 构建

在仓库根目录执行：

```powershell
powershell -ExecutionPolicy Bypass -File scripts/build-fc-package.ps1
```

产物默认写入 `artifacts/build/taobao-escape-fc-提交号.zip`。实验包不得放入 `artifacts/stable/`。

## 5. 发布与标记

- 合并到 `main` 后先等待 Pages 完成，再核对线上 `runtime-config.js`。
- FC 发布必须从同一个 Git 提交构建，不接受来源不明的本地 ZIP。
- 全流程验收通过后创建 `prod-YYYYMMDD-HHMM` 标签。
- 每次生产发布在 `docs/releases/` 新建记录，不覆盖历史记录。

## 6. 回滚

- 上传识别连续两次失败，立即冻结非恢复性改动。
- 10 分钟内无法完成定位和验证时，恢复上一个 `prod-*` 标签及对应稳定 FC 包。
- 回滚后重新执行空请求、CORS 和真实截图三项检查。
- 始终保留当前稳定版和上一个稳定版。
