# Specification: api-connectivity

## MODIFIED Requirements

### Requirement: `/health` 為內部診斷路由

`/health` SHALL 每次 request 經 `HONO_API` binding 即時檢查通路（MUST 宣告 `dynamic = "force-dynamic"`，SHALL NOT 於 build 期預渲染），SHALL NOT 列入 `SiteNavbar` 的 `NAV_LINKS`。

依語系的 `generateMetadata` MUST 回傳 `robots.index: false`（內部診斷頁），公開內容頁（`/quiz`、`/scoreboard`、`/tour`）不得比照；`title` 經 `i18n/page-metadata.ts` 取 `health.metaTitle`（中文「API 連線狀態 | 匹克球指南」、英文「API Connection Status | Pickleball Guide」），SHALL NOT 寫死或匯入整份翻譯檔。

後端不可用時 MUST 仍正常 render；`data-testid="health-status"` 與 `data-status` 為 E2E 依賴的契約，SHALL NOT 隨意更名。

#### Scenario: 匯出 noindex metadata

- **WHEN** 以 `params` 為 `{ locale: "zh-TW" }` 呼叫 `/health` 模組匯出的 `generateMetadata`
- **THEN** 回傳值的 `robots.index === false`，且 `title` 為非空字串
- **驗收**：`nextjs-pickball/app/[locale]/health/page.test.ts`，it 名稱「/health 匯出 metadata 且 robots.index 為 false」與「/health metadata 具備可辨識的 title」

#### Scenario: 不於 build 期預渲染

- **WHEN** 檢查 `/health` 模組的匯出
- **THEN** `dynamic === "force-dynamic"`
- **驗收**：`nextjs-pickball/app/[locale]/health/page.test.ts`，it 名稱「/health 維持 dynamic = force-dynamic（不得於 build 期預渲染）」

#### Scenario: 端到端通路可用

- **GIVEN** 前後端兩個 dev server 皆已啟動（service binding 需兩者同時運行才通）
- **WHEN** Playwright 開啟 `/health`
- **THEN** `data-testid="health-status"` 的元素存在且 `data-status` 為 `ok`
- **驗收**：`nextjs-pickball/tests/e2e/specs/api-health.spec.ts`
