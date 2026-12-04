# Specification: pickleball-guide-page

## ADDED Requirements

### Requirement: 字型保留三套並由 nextjs-pickball/app/fonts.ts 以 next/font/google 載入

系統 SHALL 在 `nextjs-pickball/app/fonts.ts` 使用 `next/font/google` 匯入 Noto Sans TC、Bebas Neue、Outfit 三家族（`variable` 依序為 `--font-noto-sans-tc`、`--font-bebas-neue`、`--font-outfit`），由 `nextjs-pickball/app/site-document.tsx`（`app/[locale]/layout.tsx` 與 `app/global-not-found.tsx` 共用的文件外殼）附加到 `<html>` 的 `className`。元件 SHALL 透過 Tailwind utility class（如 `font-bebas`、`font-outfit`）套用。`<html lang>` 依語系決定（中文為 `zh-Hant`，見 `i18n`）；全站預設 metadata 由 `app/[locale]/layout.tsx` 的 `generateMetadata` 產生，中文值與變更前逐字相同。

#### Scenario: nextjs-pickball/app/fonts.ts 使用 next/font/google 載入三家族
- **GIVEN** 完成實作
- **WHEN** 檢查 `nextjs-pickball/app/fonts.ts` 與 `nextjs-pickball/app/site-document.tsx`
- **THEN** `fonts.ts` 匯入 `Noto_Sans_TC`、`Bebas_Neue`、`Outfit`，各自指定 `variable`；`site-document.tsx` 把三者的 `variable` 附加到 `<html>` 的 `className`

#### Scenario: HTML lang 與 metadata title 已設定
- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/`
- **THEN** `<html>` 的 `lang` 屬性為 `zh-Hant`，文件 `<title>` 為「匹克球新手完全入門：規則與球拍選購一次搞懂」（內含「匹克球新手完全入門」）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「英文首頁回應 200 且 html lang 為 en，中文首頁維持 zh-Hant」與「英文首頁的標題與描述為英文，中文首頁維持原文」

## REMOVED Requirements

### Requirement: 字型保留三套並由 nextjs-pickball/app/layout.tsx 以 next/font/google 載入

**Reason**: 頁面與 layout 搬進 `app/[locale]/` 後，`<html>` 由 `[locale]/layout.tsx` 與 `global-not-found.tsx` 共用的 `app/site-document.tsx` 輸出，字型宣告移到 `app/fonts.ts`，`lang` 改為依語系決定；原 Requirement 的檔案路徑與「`lang` 固定為 `zh-Hant`」皆不再成立，且它的 Scenario 標題含舊路徑，無法以 MODIFIED 改寫。

**Migration**: 由本 delta 的 ADDED「字型保留三套並由 nextjs-pickball/app/fonts.ts 以 next/font/google 載入」取代：三套字型、CSS variable 名稱與 Tailwind utility 用法不變；中文版 `lang` 仍為 `zh-Hant`、`title` 仍含「匹克球新手完全入門」。

## MODIFIED Requirements

### Requirement: 拆檔結構符合 components / data / hooks 三層

系統 SHALL 將實作拆成下列檔案結構：

- `nextjs-pickball/app/[locale]/page.tsx`：純組合，不含資料宣告
- `nextjs-pickball/components/guide/`：頂層至少包含 13 個 `*Section`（`CourtSection`、`ServeSection`、`ScoringSection`、`FoulsSection`、`KitchenSection`、`MaterialsSection`、`SpecsSection`、`BrandsSection`、`TwMarketSection`、`StarterSection`、`ShotTermsSection`、`PlayHabitsSection`、`SkillLevelsSection`）與 `Hero`、`TocBar`、`PartDivider`、`Conclusion`、`CourtDiagram`；另有 `HeroTourCta`，其行為由 tour-experience capability 規範
- `nextjs-pickball/components/guide/shared/`：7 個共用元件（`BrandCard`、`TipCard`、`HighlightBox`、`MythRow`、`Section`、`ComparisonTable`、`PriceStars`）
- `nextjs-pickball/data/guide/`：10 個資料檔（tocItems、courtComparison、paddleMaterials、paddleWeights、brands、twMarketPrices、kitchenMyths、shotTerms、playHabits、skillLevels）
- `nextjs-pickball/hooks/`：本 capability 擁有 3 支（useScrollShadow、useScrollSpy、useScrolledPast）+ 各自 `.test.ts`；目錄下另有歸屬其他 capability 的 hook，清單見「互動行為由三支 hooks 提供且各有 smoke test」Requirement。該數量會隨其他 capability 增修而變動，SHALL NOT 於此寫死

驗收 SHALL 以「必要檔案是否存在」表述，SHALL NOT 使用「恰好 N 個檔」的數量斷言 —— 後者會在其他 capability 於同目錄新增檔案時誤報。

#### Scenario: HomePage 不含資料宣告

- **GIVEN** 完成實作
- **WHEN** 檢查 `nextjs-pickball/app/[locale]/page.tsx`
- **THEN** 檔案不含品牌資料、表格資料、myth/fact 資料、擊球術語、該做／不該做條目或實力分級的 inline 陣列；所有 list-driven 內容由對應 `nextjs-pickball/data/guide/*.ts` 匯入

#### Scenario: 每個 data 檔以 named export 提供常數

- **GIVEN** 完成實作
- **WHEN** 檢查 `nextjs-pickball/data/guide/` 下任一檔案
- **THEN** 提供至少一個具型別標註的 named export 常數，可被 section 元件 import

#### Scenario: shared 目錄含全部必要共用元件

- **GIVEN** 完成實作
- **WHEN** 列出 `nextjs-pickball/components/guide/shared/` 下的 `.tsx` 檔（不含 `*.test.tsx`）
- **THEN** `BrandCard.tsx`、`TipCard.tsx`、`HighlightBox.tsx`、`MythRow.tsx`、`Section.tsx`、`ComparisonTable.tsx`、`PriceStars.tsx` 皆存在

#### Scenario: guide 目錄頂層含全部必要元件檔

- **GIVEN** 完成實作
- **WHEN** 列出 `nextjs-pickball/components/guide/` 下的 `.tsx` 檔（不含 `shared/` 與 `*.test.tsx`）
- **THEN** 13 個 `*Section.tsx` 與 `Hero.tsx`、`TocBar.tsx`、`PartDivider.tsx`、`Conclusion.tsx`、`CourtDiagram.tsx` 皆存在


### Requirement: HomePage 移除 starter 樣板內容

系統 SHALL 從 `nextjs-pickball/app/[locale]/page.tsx` 移除既有的 starter Card / Button import 與「React + Express Template」歡迎內容。

#### Scenario: HomePage 不再 import starter 用 Card / Button
- **GIVEN** 完成實作
- **WHEN** 檢查 `nextjs-pickball/app/[locale]/page.tsx`
- **THEN** 不存在 `import ... from "@/components/ui/card"` 或 `import ... from "@/components/ui/button"` 用於展示「React + Express Template」歡迎卡片之用法


### Requirement: 價位以 1~10 星級呈現，不揭露實際金額

系統 SHALL 以 1~10 顆星表達 guide 內的所有價位資訊，SHALL NOT 於 guide 的資料檔、元件與首頁原始碼中出現實際金額字樣。理由：金額具時效性，寫死金額會使內容隨市場與匯率變動而過期；星級表達的是**相對價位帶**，不因幣值調整而失效。

`nextjs-pickball/data/guide/` 的 `brands`、`paddleMaterials`、`twMarketPrices` SHALL 各自以 `priceStars` 欄位承載價位，其值 SHALL 為 1（最平價）至 10（頂級）的整數。

系統 SHALL 提供共用元件 `nextjs-pickball/components/guide/shared/PriceStars.tsx`：接受 `stars: number`，一律渲染 10 顆星形元素，實心星數為 `clamp(round(stars), 1, 10)`；`stars` 為非有限數（`NaN`、`Infinity`）時 SHALL 收斂至最小值 1，SHALL NOT 產生含 `NaN` 的標籤。元件 SHALL 以 `role="img"` 搭配 `aria-label="價位 N／10 顆星"` 提供輔助科技語意，個別星形元素 SHALL 標記 `aria-hidden` 並以 `data-star="filled" | "empty"` 區分。

金額字樣的守門範圍 SHALL 涵蓋 `nextjs-pickball/data/guide/`、`nextjs-pickball/components/guide/`、`nextjs-pickball/components/guide/shared/` 與 `nextjs-pickball/app/`（各目錄下的 `.ts` / `.tsx`，不含 `*.test.*`），比對 pattern SHALL 為 `/NT\$|US\$|NTD|TWD|USD/`。

> ⚠️ `nextjs-pickball/app/` **不屬本 capability 的專屬領地**（`app/[locale]/layout.tsx`、`app/[locale]/tour/`、`app/[locale]/quiz/`、`app/global-not-found.tsx` 等歸其他 capability；守門範圍為 `app/` 整棵目錄，頁面搬進 `app/[locale]/` 後仍涵蓋）。其他 capability 於該目錄寫入金額字樣同樣會使本守門測試轉紅 —— 這是刻意的跨檔耦合，與 `data/guide/tocItems.ts` 的 id 守衛同一性質，故在此明寫，避免對方看到一個沒頭沒尾的失敗。

#### Scenario: PriceStars 以 aria-label 表達星級語意

- **GIVEN** 以 `stars={7}` 渲染 `PriceStars`
- **WHEN** 以 `role="img"` 查詢該元素
- **THEN** 其 accessible name 為「價位 7／10 顆星」
- **驗收**：`nextjs-pickball/components/guide/shared/PriceStars.test.tsx`，it 名稱「以 aria-label 表達 1~10 星的價位語意」

#### Scenario: 一律渲染 10 顆星且實心數等於 stars

- **GIVEN** 以 `stars={4}` 渲染 `PriceStars`
- **WHEN** 計算 `[data-star='filled']` 與 `[data-star='empty']` 的元素數
- **THEN** 實心 4 顆、空心 6 顆，總數恆為 10
- **驗收**：`nextjs-pickball/components/guide/shared/PriceStars.test.tsx`，it 名稱「渲染 10 顆星，其中實心星數量等於 stars」

#### Scenario: 超出 1~10 範圍的 stars 收斂至邊界

- **GIVEN** 分別以 `stars={12}` 與 `stars={0}` 渲染 `PriceStars`
- **WHEN** 計算實心星數
- **THEN** 分別為 10 與 1，不會出現 12 顆星或 0 顆星
- **驗收**：`nextjs-pickball/components/guide/shared/PriceStars.test.tsx`，it 名稱「stars 超出範圍時收斂至 1~10 的邊界」

#### Scenario: 非有限數不產生 NaN 標籤

- **GIVEN** 以 `stars={Number.NaN}` 渲染 `PriceStars`
- **WHEN** 以 `role="img"` 查詢該元素
- **THEN** accessible name 為「價位 1／10 顆星」，不含 `NaN` 字樣
- **驗收**：`nextjs-pickball/components/guide/shared/PriceStars.test.tsx`，it 名稱「stars 為 NaN 時仍收斂至最小值，不產生 NaN 標籤」

#### Scenario: 三個資料檔的 priceStars 皆為 1~10 整數

- **GIVEN** `brands`、`paddleMaterials`、`twMarketPrices` 三個資料檔
- **WHEN** 逐筆檢查 `priceStars`
- **THEN** 每筆皆為整數且落在 1~10 之間
- **驗收**：`nextjs-pickball/data/guide/priceStars.test.ts`，it 名稱「每筆資料的 priceStars 都是 1~10 的整數」

#### Scenario: guide 與 app 原始碼不得殘留金額字樣

- **GIVEN** `data/guide`、`components/guide`、`components/guide/shared`、`app` 四個目錄下的 `.ts` / `.tsx`（不含 `*.test.*`）
- **WHEN** 以 pattern `/NT\$|US\$|NTD|TWD|USD/` 掃描檔案內容
- **THEN** 命中檔案清單為空陣列（改單邊即靜默失效的跨檔耦合，需有測試守住）
- **驗收**：`nextjs-pickball/data/guide/priceStars.test.ts`，it 名稱「guide 原始碼（資料檔、元件、首頁）不得殘留金額字樣」
