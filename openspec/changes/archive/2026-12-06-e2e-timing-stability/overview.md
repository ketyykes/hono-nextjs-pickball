# Overview: e2e-timing-stability

## Scope

修掉合併前 E2E gate 反覆出現的三個計時假失敗：一條多頁導覽的 metadata test 撞 30 秒上限、首頁 CTA 導向 `/tour` 的網址斷言貼近 5 秒預設、取得預期帳號標頭的 `GET /api/session` 偶發 `ECONNRESET`。只改三個測試檔各一行（另加一行 JSDoc 說明），產品零變動。

**Size**: small — 影響 1 個 capability（`dev-workflow`），tasks 少於 8 項實作步驟，無新依賴、無架構變更
**Frontend involved**: no — 只改 E2E 測試與測試 helper，沒有使用者介面或互動變更
**DB schema touched**: no — 不涉及資料表或 migration
**Data migration**: no — 無資料搬移
**Cross-component flow**: no — 不新增或改變跨元件流程

---

## What Changes

- `i18n/metadata.spec.ts` 多頁 test：加 `test.setTimeout(120_000)`
- `specs/tour.spec.ts` CTA test：`toHaveURL` 帶 `{ timeout: 15_000 }`
- `helpers/user-data.ts` `expectedUserHeaders()`：`GET /api/session` 帶 `maxRetries: 1`（Playwright 內建，只重試 `ECONNRESET`）

三項的等待上限與重試前後對照：

```
=== Before ===
metadata test (10 navigations)  limit 30s   full i18n run: 28-32s -> flaky
tour CTA toHaveURL              limit 5s    cold compile 3.8-6.2s -> flaky
GET /api/session                no retry    ECONNRESET -> test fails

=== After ===
metadata test (10 navigations)  limit 120s  (same as seo.spec.ts)
tour CTA toHaveURL              limit 15s   (same as SESSION_TIMEOUT)
GET /api/session                maxRetries 1, ECONNRESET only
                                other errors / non-2xx still fail
```
