# Specification: api-connectivity

## ADDED Requirements

### Requirement: 英文語系的 health 頁

`/en/health` SHALL 與 `/health` 使用同一個頁面檔（`nextjs-pickball/app/[locale]/health/page.tsx`），維持 `dynamic = "force-dynamic"` 與 `data-testid="health-status"`、`data-status` 契約。頁面主內容（卡片標題、各欄位標籤、錯誤標籤）MUST 取自翻譯檔的 `health` namespace（伺服器端以 `getTranslations` 取得），英文版 SHALL NOT 出現中日韓字元（含全形標點，例如中文版欄位標籤使用的全形冒號）。中文版的可見文字 MUST 與變更前逐字相同（「API 連線狀態」「service：…」等）。`ok`／`fail` 徽章為狀態值，兩個語系相同。

#### Scenario: 英文 health 頁主內容為英文

- **GIVEN** 前後端兩個 dev server 皆已啟動
- **WHEN** 開啟 `/en/health`
- **THEN** 回應 200、`<html lang="en">`；`data-testid="health-status"` 的元素存在且 `data-status` 為 `ok`；卡片標題為「API connection status」；`main` 的可見文字不含中日韓字元
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「英文 health 頁主內容為英文且不含中日韓字元」

#### Scenario: 中文 health 頁文字不變

- **GIVEN** 前後端兩個 dev server 皆已啟動
- **WHEN** 開啟 `/health`
- **THEN** 卡片標題為「API 連線狀態」，欄位標籤以全形冒號接值（例如「service：hono-pickball」）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「中文 health 頁的標題與欄位標籤維持原文」

## MODIFIED Requirements

### Requirement: `/health` 為內部診斷路由

`/health` SHALL 於每次 request 即時經 `HONO_API` binding 檢查通路，MUST 宣告 `export const dynamic = "force-dynamic"`，SHALL NOT 於 build 期預渲染（屆時無 binding 的 runtime context）。

`/health` MUST 匯出 `metadata` 且 `robots.index` MUST 為 `false` —— 這是內部診斷頁，不應進搜尋索引。此 noindex 要求**只對 `/health` 成立**，`/quiz`、`/scoreboard`、`/tour` 是公開內容頁不得比照（英文版上線前的語系層 noindex 見 `i18n`，與此無關）。

`metadata.title` 在英文版上線前為預設語系（zh-TW）的靜態值，取自 `nextjs-pickball/messages/zh-TW.json` 的 `health.metaTitle`，原始碼 SHALL NOT 寫死該中文字串；改為依語系產生的 `generateMetadata` 屬後續 change。

`/health` SHALL NOT 列入 `SiteNavbar` 的 `NAV_LINKS`。

頁面 MUST 在後端不可用時仍正常 render；`data-testid="health-status"` 與 `data-status` 為 E2E 依賴的對外契約，SHALL NOT 隨意更名。

#### Scenario: 匯出 noindex metadata

- **WHEN** 檢查 `/health` 模組的匯出
- **THEN** `metadata.robots.index === false`，且 `metadata.title` 為非空字串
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
