# Specification: pickleball-guide-page

## ADDED Requirements

### Requirement: 首頁的英文語系呈現

`/en` 首頁 SHALL 以英文呈現 Hero（標章、標題、副標、三項統計、互動體驗 CTA）、目錄列、三個 Part 標題、13 個段落（標籤、標題、散文、表格、提示卡）、結論與頁尾，以及所有無障礙名稱（球場示意圖、價位星級）；英文譯名依 runbook 術語表。段落散文取自 `guide` namespace、Hero 與目錄標籤取自 `home` namespace、列表與表格內容取自英文資料模組。英文版擊球術語卡片只顯示英文名稱與說明，SHALL NOT 顯示中文名稱列。中文首頁 SHALL 與變更前逐字相同（含空白、全形標點、強調範圍與無障礙名稱）。主 spec 其他 Requirement 寫明的中文文案（如 `PriceStars` 的 `aria-label="價位 N／10 顆星"`、擊球術語「畫面上三者皆可見」、Part 03 的 `PartDivider` 標題「技術與實力進階」與好習慣段的標語）指 `zh-TW` 語系，英文依本 Requirement（英文術語卡不顯示中文名稱）。

#### Scenario: 英文首頁不含中日韓字元

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染 `nextjs-pickball/app/[locale]/page.tsx` 的首頁元件
- **THEN** 畫面文字與所有 `aria-label` 皆不含中日韓字元（`tests/cjk.ts`），且可見英文 Part 標題與頁尾
- **驗收**：`nextjs-pickball/app/[locale]/page.en.test.tsx`，it 名稱「英文語系的首頁文字與無障礙名稱不含中日韓字元」與「英文語系的首頁顯示英文的 Part 標題與頁尾」

#### Scenario: 英文 Hero 與目錄

- **GIVEN** 測試語系為 `en`
- **WHEN** 分別渲染 `Hero` 與 `TocBar`
- **THEN** Hero 顯示 `home` namespace 的英文標章、標題、三項統計，CTA 連結名稱為英文且指向 `/tour`；目錄的標籤為英文，13 個連結名稱依序為英文資料模組的標籤、`href` 與中文版相同
- **驗收**：`nextjs-pickball/components/guide/Hero.en.test.tsx`，it 名稱「英文語系的 Hero 顯示英文標章、標題、統計與 CTA」；`nextjs-pickball/components/guide/TocBar.en.test.tsx`，it 名稱「英文語系的目錄列出 13 個英文錨點連結且 href 不變」

#### Scenario: 英文擊球術語卡片不顯示中文名稱列

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染 `ShotTermsSection`
- **THEN** 10 張卡片依序為 Volley～Backspin，各含英文說明，卡片內沒有中文名稱那一列
- **驗收**：`nextjs-pickball/components/guide/sections.en-data.test.tsx`，it 名稱「英文語系的擊球術語卡片不顯示中文名稱列」

#### Scenario: 中文首頁逐字不變

- **GIVEN** 測試語系為 `zh-TW`
- **WHEN** 渲染首頁元件，取出 `textContent`、所有 `aria-label` 與強調片段（`strong` 及標題、段落內 accent `span` 的文字）
- **THEN** 與實作開始前拍下的快照完全相同
- **驗收**：`nextjs-pickball/app/[locale]/page.zh-text.test.tsx`，it 名稱「中文首頁的文字與無障礙名稱與變更前逐字相同」（regression guard，快照於任何產品程式碼變動前提交）

#### Scenario: 英文首頁在瀏覽器中沒有中文與缺漏翻譯

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/en` 並捲到頁尾
- **THEN** Hero 標題、目錄 13 個連結與三個 Part 標題為英文；移除 navbar（`header`、`[role="banner"]`，屬 L2／L9 範圍）與 `script`、`style`、`noscript` 後的 `body` 文字不含中日韓字元；console 沒有 `MISSING_MESSAGE` 錯誤
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「英文首頁的 Hero、目錄與三個 Part 標題為英文」與「英文首頁可見文字不含中日韓字元且沒有缺漏翻譯」（E2E 驗收，合併前 gate）

#### Scenario: 關閉 JavaScript 時英文首頁仍為英文

- **GIVEN** 前後端 dev server 皆已啟動，瀏覽器停用 JavaScript
- **WHEN** 開啟 `/en`
- **THEN** 伺服器輸出的 Hero 標題、目錄標籤與段落標題為英文，畫面上沒有 `home.`、`guide.` 開頭的 key 路徑
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「關閉 JavaScript 時英文首頁的伺服器輸出為英文」（E2E 驗收，合併前 gate）

### Requirement: 指南資料每語系一個模組並以結構一致性綁住

`nextjs-pickball/data/guide/` 的 10 個中文資料模組 SHALL 原地保留、內容與匯出不變；英文版 SHALL 放在同目錄的 `<模組>.en.ts`，匯出名加 `En`，型別只以 `import type` 取自中文模組（可省略中文專屬欄位）。兩語系 SHALL 筆數與順序相同，識別欄位（目錄 id、術語英文名）、星級、推薦標記與數值欄位相同；英文模組 SHALL NOT 含中日韓字元或金額字樣。資料 SHALL 只在 server 端經 `data/guide/guide-data.ts` 的 `getGuideData(locale)` 選取；client 元件 SHALL NOT 匯入指南資料模組，唯一例外是 `TocBar` 匯入兩語系的 `tocItems`。

#### Scenario: 兩語系的筆數、順序與識別欄位一致

- **WHEN** 逐一比對本 change 新增的 9 組中英資料模組（`skillLevels` 由 L5 的 `data/guide/skillLevels.en.test.ts` 綁住，不重複比對）
- **THEN** 每組筆數與順序相同；`tocItems` 的 id、`shotTerms` 的英文名、`brands`／`paddleMaterials`／`twMarketPrices` 的 `priceStars`、各表的 `recommended` 與數值欄位、表頭欄數皆相同；每個英文模組指向中文模組的匯入皆為 `import type`
- **驗收**：`nextjs-pickball/data/guide/bilingual.test.ts`，it 名稱「英文資料模組與中文版的筆數、順序與識別欄位一致」「英文資料模組只以型別匯入中文模組」

#### Scenario: 英文資料模組不含中日韓字元與金額

- **WHEN** 走訪本 change 新增的 9 個英文模組匯出的所有字串；並以既有金額守門掃描 `data/guide` 頂層原始碼（`.en.ts` 與中文模組同層，自動納入）
- **THEN** 沒有字串含中日韓字元；`Kitchen` 一律首字大寫；沒有檔案命中 `/NT\$|US\$|NTD|TWD|USD/`
- **驗收**：`nextjs-pickball/data/guide/bilingual.test.ts`，it 名稱「英文資料模組不含中日韓字元」「英文資料模組的 Kitchen 一律首字大寫」；既有 `nextjs-pickball/data/guide/priceStars.test.ts`，it 名稱「guide 原始碼（資料檔、元件、首頁）不得殘留金額字樣」（既有，不改）

#### Scenario: 依語系選取資料

- **WHEN** 以 `zh-TW` 與 `en` 呼叫 `getGuideData`
- **THEN** 分別回傳中文與英文模組的同一個物件參照（不複製、不轉換）
- **驗收**：`nextjs-pickball/data/guide/guide-data.test.ts`，it 名稱「依語系回傳對應語系的指南資料」

#### Scenario: client 元件不匯入指南資料

- **WHEN** 掃描 `components/guide/**` 與 `components/tour/**` 中以 `"use client"` 開頭的非測試檔
- **THEN** 只有 `components/guide/TocBar.tsx` 以值匯入 `@/data/guide/tocItems` 與 `@/data/guide/tocItems.en`；其他檔案沒有任何以值匯入 `@/data/guide/` 的敘述（`import type` 不計）
- **驗收**：`nextjs-pickball/components/guide/client-data-imports.test.ts`，it 名稱「client 元件不匯入指南資料模組（目錄列除外）」

#### Scenario: 英文段落顯示英文資料

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染品牌、台灣市場、材質、規格、場地、廚房、好習慣、實力分級等資料驅動段落
- **THEN** 列表與表格內容取自英文模組（例如品牌名為 `JNICE`、表頭為英文、該做與不該做各 10 條英文）
- **驗收**：`nextjs-pickball/components/guide/sections.en-data.test.tsx`，it 名稱「英文語系的資料驅動段落顯示英文資料」

#### Scenario: 頁面 HTML 只含當前語系的資料

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求取得 `/` 與 `/en` 的 HTML
- **THEN** `/en` 不含中文 `shotTerms` 第一則的說明；`/` 不含英文 `shotTerms` 第一則的說明
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「首頁 HTML 只含當前語系的指南內容，不含互動體驗的翻譯」（E2E 驗收，合併前 gate）

### Requirement: 英文版的台灣價位標示為台灣行情

台灣市場段與價位星級屬台灣在地內容。英文版 SHALL 明確標示為台灣行情：台灣市場段標題 SHALL 含 `Taiwan` 與 `NT$`；`PriceStars` 的英文無障礙名稱 SHALL 為「Taiwan price level: N/10 stars」；材質表與台灣市場表的價位欄標題 SHALL 含 `Taiwan`；品牌卡的星級同為台灣行情，品牌段標題 SHALL 含 `Taiwan`。星級制度不變，`NT$` 只作幣別標示，翻譯檔與英文資料模組 SHALL NOT 出現任何金額。品牌名保留原文，英文版只保留拉丁字母部分。

#### Scenario: 英文台灣市場段標題標示台灣與幣別

- **WHEN** 讀取兩個翻譯檔的 `guide.twMarket.title`
- **THEN** 英文值含 `Taiwan` 與 `NT$`；中文值仍為「台灣購買管道與價位參考」
- **驗收**：`nextjs-pickball/messages/tw-market-label.test.ts`，it 名稱「英文台灣市場段標題標示 Taiwan 與 NT$，中文標題不變」

#### Scenario: 翻譯檔不含金額

- **WHEN** 掃描兩個翻譯檔的所有值
- **THEN** 沒有值命中「幣別符號或代碼後接數字」（例如 `NT$ 1,000`、`USD 50`）或「數字後接元、塊」
- **驗收**：`nextjs-pickball/messages/tw-market-label.test.ts`，it 名稱「翻譯檔不含金額」

#### Scenario: 英文價位星級的無障礙名稱

- **GIVEN** 測試語系為 `en`
- **WHEN** 以 `stars={7}` 與 `stars={Number.NaN}` 渲染 `PriceStars`
- **THEN** `role="img"` 的名稱分別為「Taiwan price level: 7/10 stars」與「Taiwan price level: 1/10 stars」
- **驗收**：`nextjs-pickball/components/guide/shared/PriceStars.en.test.tsx`，it 名稱「英文語系以 aria-label 表達台灣價位星級」

#### Scenario: 英文品牌段標題標示台灣價位

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染 `BrandsSection`
- **THEN** 品牌段標題（取自 `messages/en.json` 的 `guide.brands.title`）含 `Taiwan`，讓讀者知道品牌卡星級為台灣行情
- **驗收**：`nextjs-pickball/components/guide/sections.en-data.test.tsx`，it 名稱「英文語系的資料驅動段落顯示英文資料」

#### Scenario: 瀏覽器中的英文台灣市場段

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/en` 並捲到 `#tw-market`
- **THEN** 段落標題含 `Taiwan` 與 `NT$`，表格價位欄標題含 `Taiwan`，星級的無障礙名稱以「Taiwan price level」開頭；整段不含數字接幣別的金額
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「英文首頁的台灣市場段標示台灣價格與 NT$」（E2E 驗收，合併前 gate）

### Requirement: 英文首頁在窄螢幕不溢出

英文字串較長。`/en` 首頁在 375px 寬的視窗 SHALL NOT 造成水平捲動；Hero 的標章、標題、統計與 CTA SHALL 完整落在視窗內；目錄列 SHALL 維持單行（可橫向捲動，高度與中文版相同）；球場示意圖的每個 SVG 文字 SHALL 完整落在該 `<svg>` 的外框內。

#### Scenario: 375px 寬時 Hero 與目錄不溢出

- **GIVEN** 視窗寬 375px、高 800px
- **WHEN** 開啟 `/en`，等字型載入完成
- **THEN** `document.documentElement.scrollWidth` 不大於 `clientWidth`；Hero 的標章、`h1`、三項統計與 CTA 的左右緣都在視窗內；目錄列每個連結的高度相同且等於同寬度下 `/` 的目錄連結高度
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「375px 寬時英文首頁的 Hero 與目錄不造成水平捲動」（E2E 驗收，合併前 gate）

#### Scenario: 球場示意圖的文字在圖框內

- **GIVEN** 視窗寬分別為 1280px 與 375px
- **WHEN** 開啟 `/en` 並捲到 `#court`
- **THEN** 示意圖每個 `<text>` 的 `getBoundingClientRect()`（已含旋轉）都在該 `<svg>` 的 `getBoundingClientRect()` 內（容差 1px）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`，test 名稱「英文首頁的球場示意圖文字都在圖框內」（E2E 驗收，合併前 gate）
