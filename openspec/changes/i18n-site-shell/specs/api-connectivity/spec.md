# Specification: api-connectivity

## MODIFIED Requirements

### Requirement: `/health` 為內部診斷路由

`/health` SHALL 於每次 request 即時經 `HONO_API` binding 檢查通路，MUST 宣告 `export const dynamic = "force-dynamic"`，SHALL NOT 於 build 期預渲染（屆時無 binding 的 runtime context）。

`/health` MUST 匯出依語系的 `generateMetadata`，回傳的 `robots.index` MUST 為 `false` —— 這是內部診斷頁，不應進搜尋索引。此 noindex 要求**只對 `/health` 成立**，`/quiz`、`/scoreboard`、`/tour` 是公開內容頁不得比照（英文版上線前的語系層 noindex 見 `i18n`，與此無關）。

`title` 依語系取自翻譯檔的 `health.metaTitle`（中文「API 連線狀態 | 匹克球指南」、英文「API Connection Status | Pickleball Guide」，經 `nextjs-pickball/i18n/page-metadata.ts`），原始碼 SHALL NOT 寫死，也 SHALL NOT 以匯入整份翻譯檔的方式取靜態值。

`/health` SHALL NOT 列入 `SiteNavbar` 的 `NAV_LINKS`。

頁面 MUST 在後端不可用時仍正常 render；`data-testid="health-status"` 與 `data-status` 為 E2E 依賴的對外契約，SHALL NOT 隨意更名。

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
