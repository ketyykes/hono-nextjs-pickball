# Design: i18n-guide-tour

## Context

- **現況**（propose 時 `main@56dcc98`，L1～L3 已合併封存）：`/en`、`/en/tour` 的 navbar 與 `<title>` 已為英文（L2），頁面本體仍全為中文。首頁由 `app/[locale]/page.tsx`（async server component，已 `setRequestLocale`）組合 19 個 `components/guide/*` 元件，**全部標 `"use client"`**（`HeroTourCta` 沒有標，但只被 client 的 `Hero` 匯入，實際也是 client）；段落直接 `import` `data/guide/*.ts` 的中文資料，所以中文資料目前在首頁的 client bundle 內。`/tour` 的 `page.tsx` 已用 `pageMetadata(locale, "tour")`（L2），六個 stage 皆為 client（motion＋hook）。
- **允許清單**：`app/[locale]/page.tsx`、`components/guide/`、`components/tour/`、`data/guide/` 四項 `removeIn: "i18n-guide-tour"`。`app/[locale]/tour/page.tsx`、`data/tour/playerGrowth.ts` 已無漢字（不在清單）。
- **慣例**（`nextjs-pickball/CLAUDE.md` 多語系段，L1～L3 定案）：`CLIENT_NAMESPACES`＋`pickMessages` 巢狀 provider、`setRequestLocale`、`generateMetadata`／`pageMetadata`、翻譯檔 key 深度 ≤ 3 且值必為非空字串（不能放陣列）、`tests/zh-text/<模組>.ts`、測試替身 `onError`（缺 key 或缺 ICU 參數即丟錯）、`hardcodedHan` 允許清單只減不增（以涵蓋範圍判定，可收窄為逐檔項目）。
- **runbook 基線**：「長篇內容與 UI 字串分開放：UI 字串與元件內的散文進 messages；`data/**` 的結構化內容採每語系一個資料模組，由 server component 依 locale 選好……避免兩種語系的長文同時打進 client bundle」；使用者定案 2（台灣價格 MUST 標示為台灣行情、NT$）。
- **相依**：`data/guide/skillLevels.en.ts` 的 `skillLevelsEn` 由 L5 `i18n-matchmaker-play`（與本棒同波 propose）建立——參賽者頁的「快速帶入」名稱要與分級表同分數的名稱一致，L5 必須先有英文分級表。**本棒依賴 L5 已合併的 `skillLevelsEn`，不重建、不改匯出名與 `level` 序列**（L5 design「實力分級英文資料模組的形狀（給 L7）」）；L5 合併後的實際形狀列入 tasks 1.2「對齊 main」。
- **同波的資料模組慣例**：L5 與 L8 `i18n-quiz` propose 都採「同目錄、`.en.ts` 後綴、匯出名加 `En`、只以 `import type` 取中文模組的型別」（`skillLevels.en.ts`／`skillLevelsEn`、`questions.en.ts`／`QUESTION_BANK_EN`），選取器為 kebab-case 檔名的 `get*(locale)`（L8 `question-bank.ts` 的 `getQuestionBank`）。本棒照同一套。
- **量測**：本棒範圍內非測試檔的漢字介面文字共 **334 行**（`hardcodedHan` 同款 AST 掃描）：元件 161 行（guide 130、tour 31）、首頁 5 行、中文資料模組 141 行（原地保留）；中文 UTF-8 約 9.4 KB 在元件內、5.6 KB 在資料模組。

## Goals

- `/en`、`/en/tour` 的主內容全部為英文，無障礙名稱與 SVG 圖中文字亦同；`/`、`/tour` 逐字不變。
- 定下「結構化內容資料每語系一個模組＋server 端選取＋結構一致性測試」的實際寫法（L8 題庫照抄）。
- 英文版台灣在地內容明確標示 Taiwan／NT$，且不引入任何金額。
- 首頁 client bundle 不再帶中文指南資料、client 需解析執行的 JS 變少；HTML＋JS 的總傳輸量與變更前持平（HTML 增加約與 JS 減少抵銷，實測見 Risks／Trade-offs）。
- 既有測試檔 0 變動；`hardcodedHan` 允許清單移除本棒四項。

## Non-Goals

- 語系切換鈕、移除 `/en` 的 noindex、`og:locale`（L9）。
- **方向性過場（View Transition）在 `main` 上從未觸發**（runbook「後續候選」，L1 8.10 以 CDP 實測）：本棒不修、也不以 E2E 斷言動畫；新 E2E 只驗網址與語系。
- **`tests/e2e/specs/tour.spec.ts:31` 的既有計時問題**（WebKit 系 shard 3 偶發）：需動既有測試，不在本棒；gate 若遇到照 L3 前例隔離重跑並記錄。
- 指南內容的勘誤（見 Open Questions 第 4 點）。
- `data/tour/playerGrowth.ts`（純數字，無需翻譯）、`kitchenScene.ts`／`closingScene.ts`（純座標函式）。
- 英文版的數字格式化改用 `useFormatter`（統計數字「140K+」等為固定文案，直接寫在翻譯檔）。

## Decisions

### Decision: 結構化資料「每語系一個模組」——中文原地、英文為同目錄的 `.en.ts`

**Choice**：`data/guide/` 的 10 個中文模組**原地保留、內容與匯出逐字不變**；新增 9 個 `data/guide/<模組>.en.ts`，匯出名為中文匯出名加 `En`（`tocItemsEn`、`courtComparisonHeadersEn`、`courtComparisonRowsEn`、`kitchenMythsEn`、`paddleMaterialsHeadersEn`、`paddleMaterialsEn`、`paddleWeightsHeadersEn`、`paddleWeightsEn`、`brandsEn`、`twMarketHeadersEn`、`twMarketPricesEn`、`shotTermsEn`、`playHabitsEn`），型別只以 `import type` 取自中文模組（`shotTerms` 例外，見下）。`skillLevelsEn` 沿用 L5。新增 server 端選取器 `data/guide/guide-data.ts`（檔頭繁中註解寫明「只在 server 端呼叫」）：

```ts
import type { Locale } from "@/i18n/routing";
export interface GuideData { tocItems; courtComparison: { headers; rows }; kitchenMyths; paddleMaterials: { headers; rows }; paddleWeights: { headers; rows }; brands; twMarket: { headers; rows }; shotTerms; playHabits; skillLevels }
const GUIDE_DATA: Record<Locale, GuideData> = { "zh-TW": { …中文模組 }, en: { …英文模組 } };
export function getGuideData(locale: Locale): GuideData { return GUIDE_DATA[locale]; }
```

`Record<Locale, …>` 讓日後新增語系時 tsc 直接指出缺漏。表頭常數的中文版是 `as const` 字面量 tuple，`GuideData` 以 `readonly string[]` 收。本 change 新增的 9 組以 `data/guide/bilingual.test.ts` 綁住：筆數與順序、`tocItems.id`、`shotTerms.english`、`priceStars`、`recommended`、數值欄位（`courtComparison.values`、`paddleMaterials.weight`、`paddleWeights.range`）、表頭欄數；英文字串不含中日韓字元（`tests/cjk.ts`）、`Kitchen` 首字大寫、指向中文模組的匯入皆 `isTypeOnly`（TypeScript AST，寫法照 `lib/sync/sync-status.keys.test.ts`，與 L5、L8 相同）。`skillLevelsEn` 由 L5 的 `skillLevels.en.test.ts` 綁住，不重複比對。金額守門不必另寫：`.en.ts` 與中文模組同在 `data/guide` 頂層，既有 `priceStars.test.ts` 的掃描自動涵蓋。

`shotTerms` 的英文型別為 `Omit<ShotTerm, "chinese">`：英文版沒有「中文名稱」這一欄，`ShotTermsSection` 以 `"chinese" in term` 判斷是否渲染那一列（中文版照舊三者皆可見）。品牌名英文版只留拉丁字母部分（`JNICE 久奈司` → `JNICE`、`MARC 馬克匹克球` → `MARC`），結構一致性測試以「英文名為中文名的前綴」比對。

**Rationale**：既有 6 個測試檔（`shotTerms`、`skillLevels`、`tocItems`、`playHabits`、`priceStars` 的測試與 `app/emojiFree.test.ts`、`PlayerForm.test.tsx`）以 `./<模組>` 匯入中文常數並逐字比對中文——原地保留就**零改動**。翻譯檔只能放字串（`messages.test.ts`「每個值都是非空字串」），陣列與物件資料放不進去。同目錄 `.en.ts`＋`En` 匯出名與 L5、L8 一致，選取器檔不必取別名；`import type` 在 `verbatimModuleSyntax` 下整句抹除，英文模組不會把中文資料拖進任何 bundle。

**Alternatives considered**：
- 搬進 messages（`t.raw` 取陣列）：違反「值必為非空字串」，要改既有一致性測試；且資料的型別與欄位（`priceStars`、`recommended`）不屬翻譯。
- 兩語系都搬進 `data/guide/{zh-TW,en}/`：對稱但要改 6 個既有測試檔的匯入路徑，且 `zh-TW/` 會變成新的允許清單目錄項目。
- 英文放子目錄 `data/guide/en/<同名>.ts`、匯出同名（本 design 初稿）：與 L5、L8 的 `.en.ts` 慣例不一致，選取器要取別名，且子目錄不在既有金額守門的掃描範圍。
- 單一模組內含 `{ "zh-TW": …, en: … }`：client 匯入時兩語系一起打包；L5 的 `PlayerForm`（client）若匯入就會帶整份英文分級說明。

### Decision: 段落改為 server component，散文以 `useTranslations("guide")` 在 server 端翻譯

**Choice**：下列元件移除 `"use client"`，成為 server component（皆無 hook、無事件處理）：13 個 `*Section`、`Conclusion`、`CourtDiagram`、`shared/{BrandCard,MythRow,PriceStars}`。它們以 `useTranslations("guide")`（next-intl 同步 server component 的寫法，Context7 已確認）取散文、以 `getGuideData(useLocale())` 取資料。仍為 client 的：`Hero`（motion）、`HeroTourCta`（被 `Hero` 匯入）、`TocBar`（scroll hooks）、`PartDivider`（motion，標題由 server 以 props 傳入）、`shared/Section`（motion＋`useReducedMotion`，`tag`／`title` 由 server 以 props 傳入）、`shared/{ComparisonTable,HighlightBox,TipCard}`（只收 props，不翻譯，不動）。server 段落把 server 渲染的節點以 `children`／props 交給這些 client 外框，屬 RSC 的標準組合方式。

**Rationale**：
1. **指南全文不進 client**：若段落維持 client，就得把整份 `guide` namespace（中文約 8 KB）序列化進首頁 HTML 給 provider，畫面文字等於送兩次；資料也得從 page 以 props 傳下（序列化一次）或在 client 匯入（兩語系打包）。改成 server 後，散文與資料只以渲染結果出現（HTML 本體與內嵌的 RSC flight data，畫面文字在 HTML 內仍是兩份），翻譯只多送 `home` namespace（約 1 KB）；原本在首頁 client bundle 的中文資料一併移出，client JS 減少約 12 KB（gzip）。HTML 因此增加，總傳輸量與變更前持平，取捨與實測見 Risks／Trade-offs。
2. **符合主 spec**：`pickleball-guide-page`「拆檔結構」要求 `page.tsx` 為純組合、資料檔「可被 section 元件 import」——段落自己經 `getGuideData` 取資料，`page.tsx` 不需傳資料。
3. 既有測試不受影響：`Conclusion.test.tsx`、`MythRow.test.tsx`、`PriceStars.test.tsx` 直接 `render(<X />)`，同步 server component 在 testing-library 下就是一般函式元件，`useTranslations`／`useLocale` 由全域替身提供（預設 `zh-TW`）。

`client-data-imports.test.ts` 以 TypeScript AST 守住：`components/guide/**`、`components/tour/**` 中 `"use client"` 開頭的非測試檔不得匯入 `@/data/guide/`，唯一例外是 `TocBar`（下一節）。

**server 化逐檔審查**（propose 時於 `main@084a76e` 逐檔讀原始碼確認）：

| 元件 | hook／事件／motion／瀏覽器 API | 渲染的 client 元件與跨界 props | 結論 |
|---|---|---|---|
| 13 個 `*Section` | 皆無（無 `use*`、無 `on*=`、無 `window`／`document`、無 `motion`） | `shared/Section`（`id`、`tag`、`title` 字串＋`children`）、`TipCard`／`HighlightBox`（字串＋`children`）、`ComparisonTable`（`headers` 字串陣列、`rows` 為 `ReactNode[][]`）、`ui/badge`（只有 `className`，不用 `asChild`）、`BrandCard`、`MythRow`、`PriceStars`、`CourtDiagram`；`PlayHabitsSection` 另用 lucide `Check`／`X` | 可改 server：跨界 props 只有字串、數字與 React 元素，沒有函式或元件參照 |
| `Conclusion` | 無 | `@/components/icons` 的三個圖示（無 `"use client"`、無 hook）；`icon: ComponentType` 只在元件內使用，不跨界傳遞 | 可改 server |
| `CourtDiagram` | 無（純 SVG） | — | 可改 server |
| `shared/{BrandCard,MythRow,PriceStars}` | 無 | `ui/card`（client，只收 `className`＋`children`）、lucide 圖示 | 可改 server；三者只被上列段落匯入（`grep` 確認 `components/guide/` 以外無匯入者） |

`ui/{badge,card,table}` 與 `shared/{Section,TipCard,HighlightBox,ComparisonTable}` 本身是 `"use client"`，server 段落渲染它們屬標準組合，不需改動。段落都不使用 `@/i18n/navigation` 的 `Link`，不觸及 `nextjs-pickball/CLAUDE.md`「server component 內不要用 `Button asChild` 包 `Link`」的限制。段落的錨點 MUST 維持 `id="<id>"` 字面屬性（既有 `data/guide/tocItems.test.ts` 以 regex 掃 `components/guide/*.tsx` 的 `id="…"`）。

**不受影響的既有行為**：
- **View Transition**：`<ViewTransition>` 在 `app/site-document.tsx` 包住路由內容；首頁與 `/tour` 新增的巢狀 `NextIntlClientProvider` 不產生 DOM 節點，過場對應的宿主元素不變。`HeroTourCta` 的 `transitionTypes={["nav-forward"]}`、`TourSkipButton` 的 `nav-back` 都留在 client 元件、寫法不動（方向性過場在 `main` 本來就沒觸發，見 Non-Goals）。
- **捲動監聽**：`TocBar` 的 `useScrollSpy`／`useScrolledPast` 依各段 `Section` 的 `id` 查 DOM；`Section` 仍是 client、`id` 不變，server 化只改變文字的產生位置。`/tour` 的 `ScrollTimelineProvider`、`useStageProgress` 在 `TourShell` 內，provider 包在 `TourShell` 外層，stage 仍全為 client，不受影響。
- 兩者由既有 `TocBar.test.tsx`（零修改）、§2 中文快照與合併前 gate 的既有 `tour.spec.ts`、`navbar-*` E2E 驗收。

**Alternatives considered**：
- 段落維持 client、登記 `CLIENT_NAMESPACES.home = ["home", "guide"]`：最少改動，但首頁 HTML 多約 8 KB 原始翻譯（gzip 約 3～4 KB，相對 `/` 的 21.6 KB 約 +16%），且資料仍需另外處理。此估算只算 HTML、未計 client JS（段落、資料與其程式碼仍在 bundle 內），與採用方案以 HTML＋JS 實測的結果不可直接比較（見 Risks／Trade-offs）。
- 由 `page.tsx` 呼叫 `getTranslations` 把每段散文翻好以 props 傳入：`page.tsx` 會塞滿上百個 key，違反「純組合」。

### Decision: `TocBar` 例外——client 端依 `useLocale()` 在兩語系 `tocItems` 間選取

**Choice**：`TocBar` 以值匯入 `@/data/guide/tocItems` 的 `tocItems` 與 `@/data/guide/tocItems.en` 的 `tocItemsEn`，以 `useLocale()` 選；`useScrollSpy` 用的 id 清單仍由中文模組在模組層計算（兩語系 id 相同，由一致性測試守住）。目錄標籤「目錄」取自 `home.tocLabel`。

**Rationale**：既有 `TocBar.test.tsx` 以 `render(<TocBar />)`（無 props）並以中文連結名稱查元素；若改由 page 傳 `items` prop，就必須改既有測試或給一個預設中文值（漏傳時英文頁默默變中文）。13 個短標籤兩語系合計不到 400 bytes，一起打包可以接受。

**Alternatives considered**：`items` prop 由 server 傳入（需改既有測試）；標籤搬進 `home.toc.<id>`（中文模組的 `label` 變成只剩測試在用的重複資料）。

### Decision: `skillLevels` 沿用 L5 的雙語模組

**Choice**：本棒不建立 skillLevels 的英文模組；`guide-data.ts` 以值匯入 L5 的 `skillLevelsEn`（`data/guide/skillLevels.en.ts`，`readonly SkillLevel[]`，10 筆含名稱與說明，由 L5 的 `skillLevels.en.test.ts` 綁住筆數、`level` 與不含中日韓字元）。L5 建議的 `getSkillLevels(locale)` 不另建，由 `getGuideData(locale).skillLevels` 涵蓋（單一選取入口）；`SkillLevelsSection` 為 server component，直接呼叫 `getGuideData`，不經 props。分級名稱沿用 L5 譯名（Beginner、Novice、Advanced Beginner、Lower Intermediate、Intermediate、Advanced、Elite、Semi-Pro、Pro），本棒 SHALL NOT 改 `skillLevelsEn` 的匯出名、`level` 序列與 `name`（改 `name` 會讓 L5 的 `PlayerForm.en.test.tsx` 轉紅）。
tasks 1.2 對齊 `main` 時確認：① L5 已合併、檔案與匯出名如上；② 型別仍為 `SkillLevel`、含說明；③ 允許清單中 `data/guide/skillLevels.ts` 仍由 `data/guide/` 目錄項目涵蓋（L5 不動，見 L5 design「允許清單的最終狀態」）。與上述不同時停下回報 coordinator，不得另建第二份。

**Rationale**：同一份資料兩棒各建一份會分岔；L5 的 `PlayerForm` 快速帶入名稱必須與分級表同分數的名稱一致，來源只能有一個。

### Decision: 台灣在地內容的標示——`NT$` 只出現在翻譯檔的標題

**Choice**：
- 英文 `guide.twMarket.title` = `Where to Buy in Taiwan: Taiwan Market Prices (NT$)`；`guide.twMarket.tag` = `Taiwan Market`。
- `PriceStars` 的無障礙名稱改取 `guide.common.priceStars`：中文 `價位 {stars}／10 顆星`（與現行逐字相同）、英文 `Taiwan price level: {stars}/10 stars`。三處星級（品牌、材質、台灣市場）都依台灣可入手的產品線定位，英文一律標 Taiwan。
- 英文表頭：材質表與台灣市場表的價位欄皆為 `Taiwan price level`（資料模組內，不含 `NT$`；材質表原為 `Price (Taiwan)`，verify 第 1 輪 S4 統一）。
- 結論與 Hero 的台灣內容英文同樣寫明 Taiwan（`active players in Taiwan`、`In the Taiwan market…`）；互動體驗 stage 2 的玩家人數英文為 `140,000 players in Taiwan`。
- **不引入金額**：`messages/tw-market-label.test.ts` 掃兩個翻譯檔，任何值都不得命中「幣別符號或代碼後接數字」或「數字後接元、塊」。既有 `priceStars.test.ts` 的金額守門（`/NT\$|US\$|NTD|TWD|USD/`，掃 `data/guide`、`components/guide`、`components/guide/shared`、`app` 四個目錄的頂層檔）不動，且自動涵蓋同在 `data/guide` 頂層的 `.en.ts`；`messages/` 不在其掃描範圍，所以 `NT$` 只能放翻譯檔。
- 品牌名保留原文（英文版只留拉丁字母部分）；通路名用官方英文（`momo shop`、`Shopee`、`Decathlon`、`JellySport`、`HEAD Taiwan`）；查無官方英文名的「匹克日俱樂部」改寫為 `other specialist venues`（見新譯名表與 Open Questions）。

**Rationale**：主 spec「價位以 1~10 星級呈現，不揭露實際金額」的理由是金額會過期；`NT$` 作為幣別標示不會過期，且使用者定案 2 明示「幣別寫 NT$」。把它放在翻譯檔（不在既有守門掃描範圍）就不必修改既有 Requirement 與既有測試；守門語意（不得有金額）由新測試以更精確的 pattern 延伸到翻譯檔。

**Alternatives considered**：在英文段落加一段「星級為台灣行情」的說明——翻譯檔要求兩語系 key 一致，中文頁就得多一段或在中文渲染時隱藏，違反「中文逐字不變」或引入語系分支；表頭寫 `Price (NT$)` 放在英文資料模組——會命中既有金額守門。

### Decision: namespace 與 client 範圍

**Choice**：
- `guide`（**server 專用**，不登記）：段落的 `tag`／`title`／散文／提示卡、球場示意圖文字、Part 標題、頁尾、結論與三張卡、`common.{recommended,priceStars,mythLabel,factLabel}`。
- `home`（client，`CLIENT_NAMESPACES.home = ["home"]`）：Hero 的標章、標題、副標、三組統計、CTA 提示與 CTA、`tocLabel`。
- `tour`（client，`CLIENT_NAMESPACES.tour = ["tour"]`）：既有 `metaTitle`／`metaDescription`（L2）加上六個 stage、進度條、跳過按鈕的文案。`metaTitle`／`metaDescription` 隨範圍一起送到前端，量小，比照 L2 對 `scoreboard` 的取捨。
- `app/[locale]/page.tsx`：`const messages = await getMessages();` 以 `<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.home)}>` 包住整頁內容；Part 標題與頁尾以 `getTranslations("guide")` 取得。`app/[locale]/tour/page.tsx` 同樣以 `CLIENT_NAMESPACES.tour` 包住 `TourShell`。寫法照抄 `app/[locale]/matchmaker/layout.tsx`。navbar 與 `LocalFallbackBanner` 在 `site-document.tsx`，不在巢狀 provider 內，不受影響。
- **主 spec MODIFIED**：`i18n`「client 元件只收到所需的 namespace」本文已 498 字，逐項加範圍會超過 `validate --strict` 的 500 字上限。本棒提出的結構——**本文只寫原則、範圍清單放 Scenario「登記的範圍」**——經 coordinator 裁定為 Wave 3 全波標準（runbook「Wave 3 交叉檢查與裁定」）：**第一個合併的 L4 改寫本文並建立該 Scenario**，之後各棒只在該 Scenario 追加自己的範圍、另加自己的 Scenario。本棒在 L4、L5、L6 之後合併，apply 時（tasks 1.2）**以 L6 封存後的主 spec 原文重寫 delta**：本文不改；Scenario「登記的範圍」只追加 `home`、`tour` 兩個範圍與「`guide` 為 server 專用」一句（驗收句各棒逐字相同，不改）；最後加「首頁與互動體驗頁的範圍」（含 `guide` 不登記的 it）「首頁與互動體驗頁的 HTML 只含該頁的翻譯」兩個 Scenario；其餘逐字相同（python difflib 比對）。目前 delta 已以 L4～L6 propose 版本的預期合併結果為底（Wave 3 交叉檢查對齊，本文 415 字），以 1.2 重寫的版本為準。

**Rationale**：巢狀 provider 整包取代上層，所以 `home`／`tour` 範圍必須列齊該頁 client 元件用到的全部 namespace——兩頁的 client 元件都只用自己那一個。`guide` 不登記，首頁 HTML 不含整份散文翻譯。

**Alternatives considered**：把 Hero 的文字也放 `guide` 並登記（整份散文進 HTML，見上一節）；不 MODIFY 而另 ADDED 一條 Requirement（與既有本文「範圍清單」矛盾）。

### Decision: rich text 寫法

**Choice**：
- 散文內的 `<strong>` 以 `t.rich(key, { strong: (chunks) => <strong>{chunks}</strong> })`；標題內帶顏色的片段以 `<accent>`，處理函式回傳原本的 `<span className="…">`（各元件沿用自己的 class）。中英兩語系同一 key 的標籤集合 MUST 相同（`messages/rich-tags.test.ts`）。
- 原本以 `<br />` 分行的段落**拆成多個 key**、在 JSX 保留 `<br />`（`guide.fouls.serveFaults`／`returnFaults`／`otherFaults`、`guide.scoring.calloutDoubles`／`calloutExample`、`tour.kitchenCaption`／`volleyDefinition`），不在翻譯檔放 `<br>` 標籤。
- 翻譯值不得含字面 `<`（會被當成標籤開頭）；`< 207g` 這類字串留在資料模組。英文撇號不得緊接在 `{`、`}`、`<` 之前（ICU 跳脫規則）。
- **中文值 = 現行 DOM 文字**，不是原始碼字面：JSX 跨行的文字會以一個空白相接、只有空白與換行的片段會被刪除（例：「面積\n880 平方英尺」→「面積 880 平方英尺」；「位於場地兩端；\n<strong>」→「位於場地兩端；<strong>」；`{" "}` → 一個空白；`4&quot;` → `4"`）。下表的中文值依此規則整理，**以 §2 拍下的中文快照為準**。

**Rationale**：`t.rich` 在 server 與 client 元件都可用（Context7 已確認）；拆 key 比自訂 `<br></br>` 標籤單純，也不必查 next-intl 對自閉合標籤的支援。

### Decision: 中文逐字守門——實作前拍下整頁快照

**Choice**：§2 第一個 task（任何產品程式碼變動之前）新增 `app/[locale]/page.zh-text.test.tsx` 與 `app/[locale]/tour/page.zh-text.test.tsx`：在 `zh-TW` 下 `render(await HomePage({ params: Promise.resolve({ locale: "zh-TW" }) }))`（tour 同），把 `{ text, ariaLabels, emphasis }`——`text` 為 `container.textContent`、`ariaLabels` 為所有 `[aria-label]` 的值、`emphasis` 為所有符合選擇器 `strong, h1 span, h2 span, p span` 的元素的 `textContent`（皆依文件順序）——以 `toMatchSnapshot()` 存入 `__snapshots__/`，與測試檔同一個 commit 提交。之後**任何人 SHALL NOT 以 `-u` 更新這兩份快照**；快照不符代表中文被改動。

**Rationale**：中文值要「與 DOM 逐字相同」而 JSX 空白規則容易出錯；逐條人工比對 150 多個 key 不可靠。快照一次涵蓋 textContent（含 SVG `<text>`）與無障礙名稱，任何空白、全形標點的差異都會轉紅。`textContent` 看不出強調範圍的位置（`<strong>` 往後移一個字時全文不變），所以另記 `emphasis`：散文的 `<strong>`、Hero 與 stage 標題的 `<accent>`（渲染為 `h1`／`h2` 內的 `<span>`）、`tour.kitchenCaption` 的 `<accent>`（`<p>` 內的 `<span>`）各自涵蓋的文字，rich text 標籤放錯位置也會轉紅。它是 regression guard（加入即綠），誠實標註。
**風險**：整頁在 happy-dom 渲染可能因 motion 的 `whileInView` 或 `IntersectionObserver` 出錯——tasks 2.1 先試；不可行時改為逐元件渲染（19 個 guide 元件＋6 個 stage），同樣在產品變動前提交，記入 Open Questions。

### Decision: SVG 與窄螢幕版面

**Choice**：
- **犯規印章**（`KitchenViolationStage`）：印章框寬 156、左側 ✕ 圖示占到 x = −32，文字可用寬度約 100。中文「犯規」32px 剛好；英文 `FAULT` 以相同字級約 125px 會超框。依 `useLocale()` 為英文時縮小字級與字距（例如 24px、letterSpacing 2，實作時以 E2E 的外框斷言為準），比照 L2 navbar 依語系加 `max-sm:text-xs` 的先例。
- **球場對比圖**（`CourtSizeStage`）：匹克球場框寬 170、文字自 x = 225 起，英文 `Pickleball court` 以 18px 約 150px，貼近右緣；英文時同樣以 `useLocale()` 縮小字級，或改用 `tour.pickleballCourtShort`（中文同為「匹克球場」）。以 E2E「名稱外框在 `<rect>` 外框內」驗收。
- **球場示意圖**（`CourtDiagram`）：英文 `Right service court`（11px）約 105px，在半場 170px 內；`Net` 自 x = 380 起約 19px，在 400 的 `viewBox` 內（中文「球網」本來就貼到 402，屬既有狀況，不在英文驗收）。
- **Hero、目錄、stage 標題**：Hero 標題 `clamp(2.4rem,6vw,4.5rem)` 在 375px 約 38px，`Pickleball` 一字約 220px，可容；標章為 `inline-block` 可換行；目錄列已是 `whitespace-nowrap`＋橫向捲動，只需維持單行；stage 標題 `text-center` 會自動換行。
- 驗收全部走 i18n project 的 E2E（375px）；量測前 `await page.evaluate(() => document.fonts.ready)`；`<text>` 的外框用 `getBoundingClientRect()`（已含 `rotate` 變換），不用 `getBBox()`。

### Decision: `hardcodedHan` 允許清單的收窄步驟

**Choice**：
1. §2：`data/guide/` 目錄項目換成 10 個中文資料模組的**逐檔永久項目**（`removeIn: null`，`reason`：`zh-TW guide data module; each locale has its own module (English: <模組>.en.ts)`，措辭照 L8 的 `questions.ts` 項目）；`components/guide/`、`components/tour/` 兩個目錄項目先收窄為「目前含漢字的逐檔項目」（guide 20 檔、tour 8 檔，`removeIn` 仍為 `i18n-guide-tour`），讓後面各組能逐檔移除。`hardcodedHan.test.ts` 維持綠（涵蓋範圍只縮不增）。
2. §4～§7 各組的 RED commit 刪除該組負責的逐檔項目（§4：`Hero`、`HeroTourCta`、`TocBar`；§5：Part 01 七檔；§6：其餘 guide 十檔與 `app/[locale]/page.tsx`；§7：tour 八檔）（`hardcodedHan` 轉紅），GREEN 搬完字串轉綠；刪項目與搬字串 MUST 在同一組完成（只搬不刪會讓過期檢查轉紅）。
3. §7 結束時清單內沒有任何 `removeIn: "i18n-guide-tour"` 項目（`hardcoded-han-guide.test.ts` 第二條 it）。

**Rationale**：整批完成判準 3 已把「中文版資料模組」列為正當的永久項目；主 spec「寫死漢字的允許清單只減不增」允許負責的 change 在 design 寫明理由後把收窄後的項目設為永久（本節即理由）。先收窄再逐組移除，避免一個 RED 橫跨三組。

### Decision: TDD 的紅燈來源

| 測試檔 | 紅燈原因（實作前） |
|---|---|
| `i18n/client-namespaces-guide-tour.test.ts` | `CLIENT_NAMESPACES.home`／`tour` 不存在 |
| `i18n/hardcoded-han-guide.test.ts` | 第一條 it：`data/guide/` 仍為目錄項目（§2，RED）。第二條 it（7.3 加入）與刪除最後三個 tour 逐檔項目在同一個 RED commit，加入時清單已無 `removeIn: "i18n-guide-tour"` 項目，**屬 regression guard**（加入即綠，誠實標註）；7.3 的紅燈來自 `tour/page.en.test.tsx` 與既有 `hardcodedHan.test.ts` |
| `messages/rich-tags.test.ts` | `home.heroTitle` 尚不存在（非空轉錨點指定本棒的 key，兩語系都須含 `accent`；§4 與 `home.heroTitle` 同組）。「各 key 標籤集合一致」本身在 L5 合併後已有含標籤的值（`players.form.levelsHint`，兩語系同為 `link`、`srOnly`），單獨看會加入即綠，不以它當紅燈來源 |
| `data/guide/bilingual.test.ts` | `data/guide/*.en.ts`（L5 的 `skillLevels.en.ts` 除外）不存在 |
| `data/guide/guide-data.test.ts` | `guide-data.ts` 不存在 |
| `components/guide/{Hero,TocBar}.en.test.tsx` | 畫面為中文 |
| `components/guide/client-data-imports.test.ts` | 段落為 `"use client"` 且匯入資料 |
| `components/guide/sections.en-data.test.tsx` | 段落顯示中文資料、擊球術語有中文名稱列 |
| `app/[locale]/page.en.test.tsx`、`shared/PriceStars.en.test.tsx`、`messages/tw-market-label.test.ts` | 畫面與 key 為中文或不存在 |
| `app/[locale]/tour/page.en.test.tsx` | stage 為中文 |
| `hardcodedHan.test.ts`（既有） | 各組刪除逐檔項目後，該檔漢字未在清單內（§5、7.1 只以此為紅燈來源，英文呈現由後續組的整頁測試涵蓋） |
| `app/[locale]/{,tour/}page.zh-text.test.tsx` | **regression guard**（加入即綠，誠實標註） |

### Decision: E2E 與執行時機

新增 `tests/e2e/i18n/guide.spec.ts`（7 條）與 `tests/e2e/i18n/tour.spec.ts`（5 條），只放 `i18n` project（chromium）；既有五個瀏覽器 project 的 `tour.spec.ts`（`STAGE_ARIAS` 以中文 aria-label 定位）、`guide-skills.spec.ts` 維持中文、零修改。英文期望值以 `import en from "@/messages/en.json"` 與英文資料模組取得；中日韓判定匯入 `tests/cjk.ts`；「可見文字不含中日韓字元」兩條 MUST 先移除 `header`、`[role="banner"]`、`script`、`style`、`noscript` 再取 `body` 文字（navbar 屬 L2／L9 範圍，L9 的語系切換鈕顯示「繁體中文」，斷言整個 `document.body.innerText` 會在 L9 合併後轉紅；寫法同 L8）；SHALL NOT 用 `waitForTimeout`；`MISSING_MESSAGE` 以 `page.on("console")` 收集。實作期間只做 tsc 與 `playwright test --list`，**不執行**；執行集中在合併前全瀏覽器 gate（tasks 10.x）。

## 檔案 → 行數 → namespace／資料模組

行數為 `hardcodedHan` 同款 AST 掃描的「含漢字介面文字行」（propose 時於 `main@56dcc98` 實測）。

| 檔案（`nextjs-pickball/` 下） | 行數 | 去向 | client／server（變更後） |
|---|---:|---|---|
| `app/[locale]/page.tsx` | 5 | `guide.part01Title`～`part03Title`、`guide.footer`；巢狀 provider（`home`） | server |
| `components/guide/Hero.tsx` | 6 | `home.heroBadge`、`heroTitle`、`heroSubtitle`、`stat*` | client |
| `components/guide/HeroTourCta.tsx` | 2 | `home.tourCtaPrompt`、`home.tourCta` | client（經 `Hero`） |
| `components/guide/TocBar.tsx` | 1 | `home.tocLabel`；`tocItems`（兩語系） | client |
| `components/guide/CourtSection.tsx` | 14 | `guide.court.*`；`courtComparison` | server |
| `components/guide/CourtDiagram.tsx` | 10 | `guide.court.diagram*` | server |
| `components/guide/ServeSection.tsx` | 11 | `guide.serve.*` | server |
| `components/guide/ScoringSection.tsx` | 15 | `guide.scoring.*` | server |
| `components/guide/FoulsSection.tsx` | 10 | `guide.fouls.*` | server |
| `components/guide/KitchenSection.tsx` | 8 | `guide.kitchen.*`；`kitchenMyths` | server |
| `components/guide/MaterialsSection.tsx` | 6 | `guide.materials.*`、`guide.common.recommended`；`paddleMaterials` | server |
| `components/guide/SpecsSection.tsx` | 7 | `guide.specs.*`、`guide.common.recommended`；`paddleWeights` | server |
| `components/guide/BrandsSection.tsx` | 1 | `guide.brands.*`；`brands` | server |
| `components/guide/TwMarketSection.tsx` | 10 | `guide.twMarket.*`、`guide.common.recommended`；`twMarketPrices` | server |
| `components/guide/StarterSection.tsx` | 8 | `guide.starter.*` | server |
| `components/guide/ShotTermsSection.tsx` | 2 | `guide.shots.*`；`shotTerms` | server |
| `components/guide/PlayHabitsSection.tsx` | 5 | `guide.habits.*`；`playHabits` | server |
| `components/guide/SkillLevelsSection.tsx` | 3 | `guide.levels.*`；`skillLevels`（英文為 L5 的 `skillLevelsEn`） | server |
| `components/guide/Conclusion.tsx` | 8 | `guide.conclusion.*` | server |
| `components/guide/shared/MythRow.tsx` | 2 | `guide.common.mythLabel`、`factLabel` | server |
| `components/guide/shared/PriceStars.tsx` | 1 | `guide.common.priceStars`（ICU `{stars}`） | server |
| `components/guide/shared/BrandCard.tsx` | 0 | 只移除 `"use client"`（否則其內的 `PriceStars` 會變成 client） | server |
| `components/guide/{PartDivider,shared/Section,shared/ComparisonTable,shared/HighlightBox,shared/TipCard}.tsx` | 0 | 不動（文字皆由 props 傳入） | client |
| `components/tour/TourProgressRail.tsx` | 1 | `tour.progressLabel` | client |
| `components/tour/TourSkipButton.tsx` | 1 | `tour.skip` | client |
| `components/tour/stages/CourtSizeStage.tsx` | 6 | `tour.courtSize*`、`tennisCourt`、`pickleballCourt` | client |
| `components/tour/stages/PlayerGrowthStage.tsx` | 3 | `tour.players*` | client |
| `components/tour/stages/TwoBounceStage.tsx` | 2 | `tour.twoBounce*` | client |
| `components/tour/stages/KitchenViolationStage.tsx` | 10 | `tour.kitchen*`、`net`、`notBounced`、`fault`、`volleyDefinition` | client |
| `components/tour/stages/MaterialsSpectrumStage.tsx` | 5 | `tour.materials*`、`fiberglass*`、`carbon*`、`kevlar*`（元件內 `cards` 常數只留 id 與顏色） | client |
| `components/tour/stages/ClosingStage.tsx` | 3 | `tour.closing*`、`backToGuide` | client |
| `components/tour/{TourShell,TourStage}.tsx`、`shared/ScrollTimelineProvider.tsx`、`stages/{kitchen,closing}Scene.ts` | 0 | 不動 | client |
| `app/[locale]/tour/page.tsx` | 0 | 巢狀 provider（`tour`） | server |
| `data/guide/{brands,courtComparison,kitchenMyths,paddleMaterials,paddleWeights,playHabits,shotTerms,skillLevels,tocItems,twMarketPrices}.ts` | 14／8／8／14／13／20／20／20／13／11（共 141） | **原地保留**（逐檔永久允許項目）；英文版為同目錄 `<模組>.en.ts` | server（`TocBar` 例外） |
| `data/tour/playerGrowth.ts` | 0 | 不動 | — |

合計：元件 161 行＋首頁 5 行搬進翻譯檔；資料 141 行原地保留。

## 翻譯檔 key（中文值＝現行 DOM 文字；以 §2 快照為準）

`<strong>`、`<accent>` 為 rich text 標籤。英文譯名依 runbook 術語表；表內沒有者見下一節。

### `home`（client）

| key | zh-TW | en |
|---|---|---|
| `heroBadge` | 完全入門指南 | The Complete Beginner's Guide |
| `heroTitle` | 匹克球<accent>新手</accent>完全入門 | Pickleball for <accent>Beginners</accent> |
| `heroSubtitle` | 從規則到球拍選購，零基礎也能一次看懂的匹克球百科 | From the rules to choosing a paddle: a pickleball guide that even complete beginners can understand in one read |
| `statPlayersValue` | 14萬+ | 140K+ |
| `statPlayersLabel` | 台灣活躍玩家 | active players in Taiwan |
| `statCourtValue` | ¼ | ¼ |
| `statCourtLabel` | 僅網球場 1/4 大 | a quarter the size of a tennis court |
| `statPointsValue` | 11 | 11 |
| `statPointsLabel` | 分即可拿下一局 | points to win a game |
| `tourCtaPrompt` | 想用「動」的方式快速看完？ | Want the quick, animated version? |
| `tourCta` | 進入完整體驗 → | Start the Tour → |
| `tocLabel` | 目錄 | Contents |

### `guide`（server 專用）

| key | zh-TW | en |
|---|---|---|
| `part01Title` | 比賽規則完整說明 | The Rules, Explained |
| `part02Title` | 球拍選購指南與市場分析 | Paddle Buying Guide and Market Overview |
| `part03Title` | 技術與實力進階 | Shots, Habits and Skill Levels |
| `footer` | 本指南僅供參考，市場資訊與規則可能隨時間變動。建議以 USA Pickleball 官方規則書與各品牌官網為準。 | This guide is for reference only; market information and rules may change over time. Always check the official USA Pickleball rulebook and each brand's website. |
| `common.recommended` | 推薦 | Recommended |
| `common.priceStars` | 價位 {stars}／10 顆星 | Taiwan price level: {stars}/10 stars |
| `common.mythLabel` | 常見迷思 | Myth |
| `common.factLabel` | 正確規則 | The rule |
| `court.tag` | 場地與球網 | Court and Net |
| `court.title` | 場地只有網球場的四分之一，卻跟羽球場一模一樣 | A quarter the size of a tennis court, and exactly the size of a badminton court |
| `court.p1` | 匹克球的標準場地尺寸為<strong>長 44 英尺（13.41 公尺）× 寬 20 英尺（6.10 公尺）</strong>，面積 880 平方英尺，恰好與羽球雙打場地完全相同。單打與雙打都使用同一塊場地。一個標準網球場可以劃出四塊匹克球場地，這也是它能迅速在社區、學校普及的關鍵之一。 | A standard pickleball court measures <strong>44 feet (13.41 m) long × 20 feet (6.10 m) wide</strong>, or 880 square feet, exactly the size of a badminton doubles court. Singles and doubles are played on the same court. One standard tennis court fits four pickleball courts, a big reason the sport spread so quickly through neighborhoods and schools. |
| `court.p2` | 場地的核心標線包括：<strong>底線</strong>位於場地兩端；<strong>邊線</strong>為場地兩側；<strong>中線</strong>從非截擊區線延伸到底線，將每一側分為左右兩個發球區（各 10×15 英尺）；而最關鍵的<strong>非截擊區線（Kitchen Line）</strong>則在距球網 7 英尺（2.13 公尺）處，劃出了匹克球最具特色的「廚房」區域。所有標線寬度為 2 英吋，壓線球通常算界內（發球觸碰廚房線除外）。 | The key lines are the <strong>baselines</strong> at each end, the <strong>sidelines</strong> along each side, and the <strong>centerline</strong>, which runs from the non-volley line to the baseline and splits each side into left and right service courts (10 × 15 feet each). Most important of all is the <strong>Kitchen line (non-volley line)</strong>, 7 feet (2.13 m) from the net, which marks off pickleball's signature area: the Kitchen (Non-Volley Zone). All lines are 2 inches wide, and a ball on the line is generally in (except a serve that touches the Kitchen line). |
| `court.p3` | 球網兩側邊線處高度為 <strong>36 英吋（91.44 公分）</strong>，中心最低點為 <strong>34 英吋（86.36 公分）</strong>，比網球網略矮。 | The net is <strong>36 inches (91.44 cm)</strong> high at the sidelines and <strong>34 inches (86.36 cm)</strong> at the center, slightly lower than a tennis net. |
| `court.diagramLabel` | 標準匹克球場地俯視圖 | Top-down view of a standard pickleball court |
| `court.diagramNet` | 球網 | Net |
| `court.diagramKitchen` | 廚房 (NVZ) | Kitchen (NVZ) |
| `court.diagramLeftServiceCourt` | 左發球區 | Left service court |
| `court.diagramRightServiceCourt` | 右發球區 | Right service court |
| `court.diagramBaseline` | 底線 | Baseline |
| `court.diagramCaption` | ▲ 標準匹克球場地俯視圖（綠色區域為非截擊區 / 廚房） | ▲ Top-down view of a standard pickleball court (the green areas are the Kitchen, or Non-Volley Zone) |
| `serve.tag` | 發球規則 | Serving Rules |
| `serve.title` | 發球必須「由下往上」，而且只有一次機會 | Serve underhand, and you get only one try |
| `serve.p1` | 匹克球的發球必須以<strong>下手方式（underhand）</strong>進行，且只有一次發球機會——沒有「第二發」。標準凌空發球有三項限制：手臂揮動必須呈向上弧線、擊球點必須低於腰部、擊球瞬間球拍頭必須低於手腕最高處。 | Every pickleball serve must be hit <strong>underhand</strong>, and you get only one attempt; there is no second serve. A standard volley serve has three requirements: the arm must swing in an upward arc, contact must be below the waist, and the paddle head must be below the highest part of the wrist at contact. |
| `serve.p2` | 發球時至少一隻腳須在底線後方，雙腳不得觸碰底線或踏出邊線及中線的延長線外。發球必須打向<strong>斜對角的對方發球區</strong>，且不可落在廚房內或觸碰廚房線。 | When serving, at least one foot must be behind the baseline, and neither foot may touch the baseline or step outside the imaginary extensions of the sideline and centerline. The serve must go to the <strong>diagonally opposite service court</strong> and may not land in the Kitchen or touch the Kitchen line. |
| `serve.tipLabel` | 新手友善選項 | Beginner-friendly option |
| `serve.tip` | <strong>落地發球（Drop Serve）</strong>現已成為永久合法選項。你只需將球自然釋放讓球落地彈跳一次後再擊球，上述三項揮拍限制全部免除，大幅降低初學者的發球門檻。 | The <strong>drop serve</strong> is now a permanent legal option. Just drop the ball, let it bounce once, then hit it; none of the three swing requirements above apply, which makes serving much easier for beginners. |
| `serve.p3` | <strong>雙打發球輪轉</strong>是許多新手最困惑的部分：每場比賽開始時，先發球的隊伍只有一人可以發球（視為第二發球員），比分從 0-0-2 開始唱報。此後每次拿回發球權，隊伍兩位球員都有機會依序發球。第一位從右側開始，得分後雙方互換左右位置。 | <strong>Doubles serving rotation</strong> confuses many beginners. At the start of each game, only one player on the first serving team gets to serve (counted as the second server), so the score is called starting at 0-0-2. After that, each time a team wins back the serve, both partners serve in turn. The first server starts on the right, and partners swap left and right positions after each point they win. |
| `serve.p4` | <strong>單打</strong>則單純得多：自己的分數是偶數從右側發球，奇數從左側發球。 | <strong>Singles</strong> is much simpler: serve from the right when your score is even and from the left when it is odd. |
| `scoring.tag` | 計分方式 | Scoring |
| `scoring.title` | 「只有發球方能得分」是匹克球最核心的計分邏輯 | "Only the serving side can score" is the heart of pickleball scoring |
| `scoring.p1` | 匹克球採用<strong>邊際計分制（Side-Out Scoring）</strong>：只有發球方能得分。接球方即使贏得該回合，也只是拿回發球權而已，不會得到任何分數。 | Pickleball uses <strong>traditional (side-out) scoring</strong>: only the serving side can score. If the receiving side wins the rally, it only wins back the serve and scores nothing. |
| `scoring.calloutTitle` | 比分唱報方式 | Calling the score |
| `scoring.calloutDoubles` | <strong>雙打</strong>使用三個數字：「發球隊分數—接球隊分數—發球員編號（1 或 2）」 | <strong>Doubles</strong> uses three numbers: "serving team's score, receiving team's score, server number (1 or 2)" |
| `scoring.calloutExample` | 例如「3-5-2」＝ 發球隊 3 分、接球隊 5 分、目前第二號發球員 | For example, "3-5-2" means the serving team has 3, the receiving team has 5, and the second server is serving |
| `scoring.calloutSingles` | <strong>單打</strong>只需兩個數字：「發球者分數—接球者分數」 | <strong>Singles</strong> needs only two numbers: "server's score, receiver's score" |
| `scoring.calloutRule` | 比賽必須在發球前唱報比分，未唱報即發球屬於犯規。 | The score must be called before every serve; serving without calling it is a fault. |
| `scoring.p2` | 標準比賽打到 <strong>11 分</strong>，且必須<strong>領先對手 2 分</strong>才能獲勝。錦標賽可能設定為 15 或 21 分，但同樣須領先 2 分。沒有固定分數上限——雙方打到 10-10 時比賽持續到某一方領先 2 分為止。 | A standard game is played to <strong>11 points</strong>, and you must <strong>win by 2</strong>. Tournaments may play to 15 or 21 points, but you must still win by 2. There is no point cap: at 10-10, play continues until one side leads by 2. |
| `scoring.tipLabel` | 新增規則 | New rule |
| `scoring.tip` | 新增了<strong>拉力計分法（Rally Scoring）</strong>作為選擇性規則，每回合勝方皆可得分，但決勝分仍須由發球方取得。此制度目前僅限部分錦標賽使用。 | <strong>Rally scoring</strong> has been added as an optional rule: the winner of every rally scores, but the game-winning point must still be won by the serving side. It is currently used only in some tournaments. |
| `fouls.tag` | 犯規與違規 | Faults and Violations |
| `fouls.title` | 雙彈跳規則和廚房犯規是最容易踩的兩個坑 | The Two-Bounce Rule and Kitchen faults are the two easiest traps to fall into |
| `fouls.p1` | 匹克球有一條極為關鍵且獨特的規則：<strong>雙彈跳規則（Two-Bounce Rule）</strong>。發球後，接球方必須讓球落地彈跳一次才能回擊；接球方回球後，發球方也必須讓球落地彈跳一次才能回擊。換句話說，<strong>比賽的前兩拍回球都必須是落地球</strong>，從第三拍開始才可以選擇截擊或打落地球。 | Pickleball has one crucial and unusual rule: the <strong>Two-Bounce Rule</strong>. After the serve, the receiving side must let the ball bounce once before returning it; after the return, the serving side must also let it bounce once before hitting it. In other words, <strong>the first two shots of every rally (the serve and the return) must bounce before they are hit</strong>; after that, players may choose to volley or play the ball off the bounce. |
| `fouls.tipLabel` | 完整犯規清單 | Full list of faults |
| `fouls.serveFaults` | <strong>發球類：</strong>發球出界、短球落入廚房、觸網未過、腳步犯規、揮拍方式不合規定、未唱報比分 | <strong>Serving:</strong> serve out, serve short into the Kitchen, serve into the net, foot fault, illegal serving motion, failing to call the score |
| `fouls.returnFaults` | <strong>回球類：</strong>違反雙彈跳規則、回球出界或掛網、在廚房內截擊、截擊後動量帶入廚房 | <strong>Rallies:</strong> breaking the Two-Bounce Rule, hitting out or into the net, volleying in the Kitchen, momentum carrying you into the Kitchen after a volley |
| `fouls.otherFaults` | <strong>其他：</strong>觸碰球網、球擊中身體、球在己方彈跳兩次、干擾對手、額外球掉落 | <strong>Other:</strong> touching the net, being hit by the ball, letting the ball bounce twice on your side, hindering an opponent, dropping a spare ball (for example, from your pocket) onto the court |
| `fouls.p2` | 犯規後果：發球方犯規則失去發球權（雙打中換下一位發球員，或換邊）；接球方犯規則發球方得一分。 | What happens after a fault: if the serving side faults, it loses the serve (in doubles, the serve passes to the next server, or it is a side out); if the receiving side faults, the serving side scores a point. |
| `kitchen.tag` | 廚房規則 | Kitchen Rules |
| `kitchen.title` | 廚房不是「不能進去」，而是「不能在裡面截擊」 | The Kitchen isn't off-limits; you just can't volley in it |
| `kitchen.p1` | <strong>廚房（Kitchen）</strong>正式名稱為非截擊區（Non-Volley Zone, NVZ），指球網兩側各 7 英尺深、橫跨全場 20 英尺寬的矩形區域。最重要的一句話：<strong>你隨時都可以進入廚房，但站在廚房裡（包括踩到廚房線）時，絕對不能截擊。</strong> | <strong>The Kitchen</strong>, officially the Non-Volley Zone (NVZ), is the area that extends 7 feet from the net on each side and spans the full 20-foot width of the court. The one thing to remember: <strong>you can step into the Kitchen at any time, but you may never volley while standing in it (including touching the Kitchen line).</strong> |
| `kitchen.p2` | <strong>動量規則（Momentum Rule）</strong>是最容易被忽略的陷阱：如果你在廚房線外截擊，但動量使你向前踏入廚房區域，仍然算犯規。更嚴格的是，動量犯規沒有時間限制——即使對手已經回球、分數已經判定，甚至比賽已結束，只要你因截擊產生的動量而進入廚房，都會被追溯為犯規。 | The <strong>momentum rule</strong> is the most overlooked trap: if you volley from outside the Kitchen but your momentum carries you into it, it is still a fault. Stricter still, there is no time limit: even if your opponent has already returned the ball, the point has been decided, or the game is over, entering the Kitchen because of the momentum from your volley is still ruled a fault. |
| `kitchen.p3` | 如果你因任何原因進入了廚房，必須<strong>雙腳完全踏出廚房並觸地在廚房外</strong>，才能進行下一次截擊。 | If you enter the Kitchen for any reason, you must <strong>step out with both feet and touch the ground outside the Kitchen</strong> before you can volley again. |
| `materials.tag` | 拍面與芯材 | Paddle Faces and Cores |
| `materials.title` | 三大拍面材質決定你的打球手感 | Three face materials shape how your paddle feels |
| `materials.p1` | 球拍內芯同樣重要。<strong>聚丙烯蜂巢芯</strong>是目前最主流的芯材，柔軟安靜、甜區大、容錯率高，最適合新手。Nomex 芯較硬力量大但噪音也大；近年崛起的<strong>泡棉芯</strong>提供極致控球手感，屬進階玩家的新選擇。 | The core matters just as much. A <strong>polypropylene honeycomb core</strong> is the most common choice today: soft, quiet, with a large sweet spot and plenty of forgiveness, so it suits beginners best. Nomex cores are harder and more powerful but also louder, while newer <strong>foam cores</strong> offer exceptional control and are a fresh option for advanced players. |
| `specs.tag` | 重量・握把・拍面 | Weight, Grip and Shape |
| `specs.title` | 中等重量、寬拍面、適當握把是新手的黃金組合 | Midweight, a wide face and the right grip: the ideal beginner combination |
| `specs.p1` | <strong>握把尺寸</strong>的選擇常被忽略。測量方法：張開慣用手，從掌心中間橫紋量到無名指指尖，這個長度就是理想握把周長。常見尺寸為 4"（小手）、4.25"（多數成人適用）、4.5"（大手）。拿不定時選較小的——你可以用纏繞把皮加粗，但要縮小幾乎不可能。 | <strong>Grip size</strong> is often overlooked. To measure, open your dominant hand and measure from the middle crease of your palm to the tip of your ring finger; that length is your ideal grip circumference. Common sizes are 4" (small hands), 4.25" (most adults) and 4.5" (large hands). If in doubt, go smaller: you can build a grip up with an overgrip, but making it smaller is nearly impossible. |
| `specs.p2` | <strong>拍面形狀</strong>方面，新手應優先選擇<strong>寬體拍（Standard）</strong>，寬度約 8 英吋以上，甜區最大、容錯率最高。加長拍雖然觸及範圍更大，但甜區較小，建議等技術穩定後再考慮。 | For <strong>paddle shape</strong>, beginners should start with a <strong>standard (wide-body) paddle</strong>, about 8 inches wide or more, with the largest sweet spot and the most forgiveness. Elongated paddles give you more reach but a smaller sweet spot, so wait until your strokes are consistent. |
| `brands.tag` | 品牌介紹 | Brands |
| `brands.title` | 全球知名品牌各有所長 | Well-known brands, each with its own strengths (stars show Taiwan price levels) |
| `twMarket.tag` | 台灣市場 | Taiwan Market |
| `twMarket.title` | 台灣購買管道與價位參考 | Where to Buy in Taiwan: Taiwan Market Prices (NT$) |
| `twMarket.p1` | 台灣主要購買管道包含：<strong>momo 購物網</strong>（最齊全電商）、<strong>蝦皮購物</strong>（JNICE 有官方旗艦店）、<strong>Decathlon 迪卡儂</strong>（最方便的入手管道），以及 HEAD 台灣、MARC 馬克等品牌官網直購。實體店面方面，捷利體育（JellySport）、匹克日俱樂部等專業場館也提供現場購買。 | In Taiwan, the main places to buy are <strong>momo shop</strong> (the widest online selection), <strong>Shopee</strong> (JNICE has an official flagship store there), <strong>Decathlon</strong> (the easiest way to get started), and brand websites such as HEAD Taiwan and MARC. For in-person shopping, JellySport and other specialist venues also sell on site. |
| `twMarket.tipLabel` | 省錢小撇步 | Money-saving tip |
| `twMarket.tip` | Selkirk、JOOLA 等美國品牌在台灣沒有正式代理，透過 BuyAndShip 等代運從美國購入，價格通常比台灣本地購買<strong>便宜 40–60%</strong>。 | Selkirk, JOOLA and other American brands have no official distributor in Taiwan. Buying from the US through a forwarding service such as BuyAndShip is usually <strong>40–60% cheaper</strong> than buying locally in Taiwan. |
| `starter.tag` | 入門套組 | Starter Sets |
| `starter.title` | 新手入門套組確實划算，但要挑對內容物 | Starter sets are good value, if you pick the right contents |
| `starter.p1` | 入門套組通常包含 2 支球拍、2–4 顆球和 1 個收納袋，整組購買比單買各項目約<strong>省下 20–30%</strong>，是剛接觸匹克球最推薦的購入方式。 | A starter set usually includes 2 paddles, 2–4 balls and 1 carry bag, and buying the set <strong>saves about 20–30%</strong> compared with buying each item separately, making it the most recommended way to get started. |
| `starter.tipLabel` | 選購要點 | What to look for |
| `starter.tip` | 優先選擇 <strong>USAPA 認證</strong>球拍（未來可參加正式比賽）、球拍重量應在 <strong>7.3–8.4 oz</strong>、確認球的類型符合場地（室內球孔洞較小，室外球孔洞較大以抗風）、避免純木質套組。 | Choose <strong>USA Pickleball (USAPA) approved</strong> paddles (so you can play sanctioned events later), look for a paddle weight of <strong>7.3–8.4 oz</strong>, make sure the balls suit your court (indoor balls have smaller holes; outdoor balls have larger holes to resist wind), and avoid all-wood sets. |
| `shots.tag` | 擊球術語 | Shot Terms |
| `shots.title` | 先聽懂球友在說什麼：十個常見擊球術語 | Learn the lingo: ten common shot terms |
| `habits.tag` | 該做與不該做 | Dos and Don'ts |
| `habits.title` | 好習慣比大力更能贏球 | Good habits win more points than power |
| `habits.dosHeading` | 該做 | Do |
| `habits.dontsHeading` | 不該做 | Don't |
| `habits.calloutTitle` | 聰明打球。正確打球。掌握比賽。 | Play smart. Play right. Own the game. |
| `habits.calloutText` | 好習慣贏得分數。好態度贏得尊重。 | Good habits win points. A good attitude wins respect. |
| `levels.tag` | 實力分級 | Skill Levels |
| `levels.title` | 實力分級參考（自評用） | Skill Level Guide (for Self-Assessment) |
| `levels.intro` | 本表為依技術特徵自評的參考。DUPR 是依實際比賽結果計算的動態評分（2.000～8.000），兩者是不同的系統。 | This table is a self-assessment guide based on skills. DUPR is a dynamic rating calculated from actual match results (2.000 to 8.000); the two are different systems. |
| `conclusion.title` | 結論：從規則到裝備的關鍵決策 | Conclusion: Key Decisions from Rules to Gear |
| `conclusion.text` | 匹克球的規則核心可以濃縮為三個最重要的概念。掌握這三點，你就已經可以上場打球了。球拍選購方面，新手的最佳策略是中等重量的寬體拍，搭配聚丙烯蜂巢芯和玻璃纖維或碳纖維拍面。在台灣市場上，入門價位就能入手品質可靠的球拍，雙拍套組則是與朋友一起開始最經濟的選擇。 | The core of pickleball's rules comes down to three key ideas. Master these three and you are ready to play. When choosing a paddle, the best bet for beginners is a midweight, wide-body paddle with a polypropylene honeycomb core and a fiberglass or carbon fiber face. In the Taiwan market, an entry-level budget already gets you a reliable paddle, and a two-paddle set is the most economical way to start with a friend. |
| `conclusion.serveTitle` | 下手發球打對角 | Serve underhand, crosscourt |
| `conclusion.serveText` | 只有一次機會，新手可以用落地發球降低難度 | You get one try; beginners can use the drop serve to make it easier |
| `conclusion.bounceTitle` | 前兩拍必須落地 | Let the first two shots bounce |
| `conclusion.bounceText` | 雙彈跳規則消除發球搶攻優勢 | The Two-Bounce Rule takes away the serving side's head start |
| `conclusion.kitchenTitle` | 廚房裡不能截擊 | No volleys in the Kitchen |
| `conclusion.kitchenText` | 可以進去，但不能在裡面凌空打球 | You can step in, but you can't hit the ball out of the air there |

> `starter.tip` 的英文**照中文原意翻譯**。中文「室內球孔洞較小，室外球孔洞較大」疑與事實相反——coordinator 已裁定（2026-12-05）：**本批不改中文、英文照原意**，勘誤已列入 runbook「後續候選」，日後兩語系一起修（Open Questions 第 4 點）。

### `tour`（client；`metaTitle`／`metaDescription` 為 L2 既有，不動）

| key | zh-TW | en |
|---|---|---|
| `progressLabel` | 導覽進度 | Tour progress |
| `skip` | 跳過 → | Skip → |
| `courtSizeLabel` | 比網球更小，但同樣激烈 | Smaller than tennis, just as intense |
| `courtSizeTitle` | 比網球更小，<accent>但同樣激烈</accent> | Smaller than tennis, <accent>just as intense</accent> |
| `tennisCourt` | 網球場 | Tennis court |
| `pickleballCourt` | 匹克球場 | Pickleball court |
| `areaUnit` | ㎡ | m² |
| `playersLabel` | 14 萬人正在打 | 140,000 players in Taiwan |
| `playersTitle` | <accent>14 萬</accent>人正在打 | <accent>140,000</accent> players in Taiwan |
| `playersLegend` | 每人 = 1 萬 | Each figure = 10,000 |
| `twoBounceLabel` | 兩跳規則，最關鍵的一條 | The Two-Bounce Rule matters most |
| `twoBounceTitle` | 兩跳規則，<accent>最關鍵的一條</accent> | The Two-Bounce Rule <accent>matters most</accent> |
| `kitchenLabel` | 廚房：站在裡面絕對不能截擊 | The Kitchen: never volley while standing in it |
| `kitchenTitle` | 廚房：<accent>絕對不能截擊</accent> | The Kitchen: <accent>no volleys</accent> |
| `kitchenLine` | 廚房線 | Kitchen line |
| `kitchenZone` | 廚房 NVZ | Kitchen (NVZ) |
| `net` | 網 | Net |
| `notBounced` | 還沒落地！ | Not bounced yet! |
| `fault` | 犯規 | FAULT |
| `kitchenCaption` | 隨時都能進入廚房，但站在裡面（包括踩線）<accent>絕對不能截擊</accent> | You can enter the Kitchen (Non-Volley Zone) any time, but while standing in it (line included) <accent>you can never volley</accent> |
| `volleyDefinition` | 截擊 = 球落地前直接凌空回擊 | Volley = hitting the ball out of the air before it bounces |
| `materialsLabel` | 球拍材質光譜 | The paddle material spectrum |
| `materialsTitle` | 球拍<accent>材質光譜</accent> | The paddle <accent>material spectrum</accent> |
| `fiberglassName` | 玻纖 | Fiberglass |
| `fiberglassDesc` | 便宜、耐打、力道大 | Affordable, durable, powerful |
| `carbonName` | 碳纖 | Carbon |
| `carbonDesc` | 靈敏、控球佳、價位中高 | Responsive, great control, mid-to-high price |
| `kevlarName` | 凱夫拉 | Kevlar |
| `kevlarDesc` | 強度極高、進階首選 | Extremely strong, a top pick for advanced players |
| `closingLabel` | 準備好開始了嗎？ | Ready to get started? |
| `closingTitle` | 準備好<accent>開始了嗎？</accent> | Ready to <accent>get started?</accent> |
| `backToGuide` | 回到完整指南 | Back to the full guide |

`260`、`{(players / 1000)}k`、`7 ft / 2.13m`、`20 ft (6.10m)`、`44 ft (13.41m)` 等數字與單位留在元件內（無漢字，兩語系共用）。面積單位例外：英文用 `m²`，取自 `tour.areaUnit`（verify 第 1 輪 S3 新增，中文值為原本的 `㎡`）；計數列為 Bebas Neue（只有大寫字形，`m` 會顯示成 `M`），英文的單位另包 `font-sans` 的 `<span>`，中文維持純文字節點。

### 英文資料模組（`data/guide/<模組>.en.ts`）

| 模組 | 英文內容（依中文順序） |
|---|---|
| `tocItems` | Court、Serve、Scoring、Faults、Kitchen、Materials、Specs、Brands、Taiwan Market、Starter Sets、Shot Terms、Good Habits、Skill Levels |
| `courtComparison` | 表頭：Comparison、Pickleball、Tennis (doubles)、Badminton (doubles)；列：Court length、Court width、Net height (center)、Court area（`values` 與中文版相同） |
| `kitchenMyths` | ① You can never step into the Kitchen ／ You can enter it any time; you just can't volley while in it ② The ball must bounce in the Kitchen before you can go in ／ You can go in any time, whether or not the ball has bounced ③ Your paddle can't reach over the Kitchen ／ Your paddle can reach over it to volley, as long as your feet stay out ④ Once your opponent returns your volley, momentum no longer counts ／ A momentum fault isn't erased by what happens next and can still be called |
| `paddleMaterials` | 表頭：Material、Weight、Feel、Taiwan price level、Best for；Wood／Rough, lots of vibration／Trying the sport；Fiberglass／Flexible and springy, absorbs shock well／Best first paddle；Carbon fiber／Stiff and crisp, large sweet spot／Intermediate to advanced |
| `paddleWeights` | 表頭：Weight class、Range、Characteristics、Best for；Lightweight／Quick and maneuverable with good control, but less power／Players with joint problems；Midweight／A balance of power and control／Most beginners；Heavyweight／Powerful but slower to maneuver／Power players |
| `brands` | Selkirk「🇺🇸 Idaho, USA」A leading pickleball brand known for control and touch; its InfiniGrit face technology delivers excellent spin.／JOOLA「🇩🇪 Germany (originally a table tennis brand)」Sponsor of world No. 1 Ben Johns; its carbon friction surface is considered among the best for spin.／HEAD「🇦🇹 Austria (official distributor in Taiwan)」The global tennis brand's move into pickleball, and the international brand that is easiest to find in Taiwan, with the widest selection.／Onix「🇺🇸 California, USA」One of the oldest pickleball brands; its classic Z5 Graphite is one of the world's best-selling beginner-to-intermediate paddles.／JNICE「🇹🇼 Taiwanese brand」A well-known badminton brand that moved into pickleball, with a full lineup in four tiers: Play / Game / Tour / Pro.／MARC「🇹🇼 Local Taiwanese brand」Paddles from wood to carbon fiber, plus nets, court line markers and other accessories, as well as coaching and events. |
| `twMarketPrices` | 表頭：Tier、Taiwan price level、Example products；Wood / most basic／INFMARC wooden paddle；Entry level (fiberglass / composite)／HEAD Kickstarter, INFMARC MARC001；Intermediate (carbon fiber)／HEAD Radical PRO, JOOLA entry-level models；Advanced / tournament／HEAD Gravity Tour, adidas Adipower PRO；Premium / top tier／MON CARBONE designer series；Beginner two-paddle set／HEICK starter set, HEAD Pack Spark |
| `shotTerms`（無 `chinese`） | Volley：Hitting the ball before it bounces; not allowed while standing in the Kitchen.／Dink：A soft shot that arcs into your opponent's Kitchen, making it hard to attack.／Drop Shot：A soft shot from deep in the court that lands in your opponent's Kitchen and draws them forward.／Lob：A high shot that lands deep in your opponent's court, often used to defend or change the pace.／Smash：A powerful overhead shot, usually hit when your opponent's return is high.／Drive：A fast, flat, aggressive shot, usually hit from the back of the court.／Third Shot Drop：A soft shot by the serving side on the third shot of the rally (after the serve and return) that lands in your opponent's Kitchen, used to turn defense into offense.／Groundstroke：Hitting the ball after it bounces, usually with a forehand or backhand.／Topspin：Spin that rotates the ball forward so it dips down faster.／Backspin：Spin that rotates the ball backward, slowing it down or changing how it bounces. |
| `playHabits` | dos：Move up to the Kitchen line early, except right after you serve／Use soft dinks to control the rally／Swing with your arm, not your wrist／Keep your paddle up in front of your chest, ready to hit／Focus on consistency and control, not just power／Aim at your opponent's weaker side／Stay low in a half-crouched ready position／Hit your serves and returns deep／Get your feet in position first, then hit with good form and watch your paddle face／Know the volley rules；donts：Don't pop the ball up for your opponents／Don't linger at the baseline; after serving, wait a moment, then move in／Don't rely on power alone／Don't stay put after popping the ball up; back up and defend／Don't crowd your partner's space／Don't reach for balls too far from your body／Don't hit to your opponent's strengths／Don't stand upright with a high center of gravity／Don't neglect footwork and positioning／Don't let your contact point fall behind your body |
| `skillLevels` | **L5 建立**（`skillLevels.en.ts` 的 `skillLevelsEn`；見「`skillLevels` 沿用 L5 的雙語模組」） |

## 新譯名（已收錄進 runbook 術語表「Wave 3 追加」）

下表為 propose 時提出的新譯名，coordinator 已於 2026-12-05 整合進 runbook 術語表「Wave 3 追加」；**兩者不同時以 runbook 為準**（tasks 1.2 ⑥）。既有條目照用：匹克球、互動體驗（Interactive Tour）／完整體驗（Tour）、廚房（the Kitchen (Non-Volley Zone)）、兩跳規則（Two-Bounce Rule）、發球／接發球、單打／雙打、台灣市場價格、新手完全入門（Pickleball for Beginners）、Traditional 計分（traditional (side-out) scoring）。中文「雙彈跳規則」與「兩跳規則」同一條規則，一律譯 Two-Bounce Rule。中文寫「方」（發球方、接球方）一律譯 serving side／receiving side，寫「隊」才用 team（術語整合裁定）。

**Kitchen 全稱**依 runbook「Kitchen 全稱規則」：以使用者可能直接進入的閱讀單位計，首頁與互動體驗頁各為一個單位（`skillLevelsEn` 另為一個單位，屬 L5）。單位內第一處**內文**寫 `the Kitchen (Non-Volley Zone)`，其餘寫 `the Kitchen`；標題、目錄、按鈕、圖中標示等短標籤不計（可用 `Kitchen`／`Kitchen (NVZ)`）；同時提到兩個名稱時 Kitchen 在前。本棒據此：首頁第一處內文為 `guide.court.p2`（寫全稱，其中的標線名稱也改為 Kitchen 在前的 `Kitchen line (non-volley line)`），`guide.court.diagramCaption` 寫 `the Kitchen, or Non-Volley Zone`；互動體驗頁的 `tour.kitchenLabel`／`kitchenTitle` 是標題、`kitchenLine`／`kitchenZone` 是圖中標示，皆不計，第一處內文為 `tour.kitchenCaption`，寫全稱。

| 中文 | 英文 | 備註 |
|---|---|---|
| 截擊 | volley | USA Pickleball 用語 |
| 丁克／短吊球 | dink | |
| 放短球 | drop shot | |
| 第三拍放短 | third shot drop | |
| 落地發球 | drop serve | |
| 凌空發球（標準發球） | volley serve | |
| 拉力計分法 | rally scoring | |
| 邊際計分制 | traditional (side-out) scoring | 依術語表「邊際計分制／傳統計分制」 |
| 唱報比分 | call the score | |
| 犯規 | fault | 犯規印章為 FAULT；「換邊」（失去發球權）為 side out |
| 動量規則 | momentum rule | |
| 非截擊區線、廚房線 | non-volley line、Kitchen line | |
| 底線／邊線／中線 | baseline／sideline／centerline | |
| 發球區 | service court | |
| 第二發球員 | second server | 規則專有詞；不得用於計分板的「先發球方」 |
| 雙打發球輪轉 | doubles serving rotation | |
| 寬體拍／加長拍 | standard (wide-body) paddle／elongated paddle | |
| 聚丙烯蜂巢芯／泡棉芯 | polypropylene honeycomb core／foam core | |
| 玻璃纖維／碳纖維／凱夫拉 | fiberglass／carbon fiber／Kevlar | stage 5 卡片簡寫 Carbon |
| 甜區 | sweet spot | |
| 握把尺寸／纏繞把皮 | grip size／overgrip | |
| 入門套組／雙拍套組 | starter set／two-paddle set | |
| USAPA 認證 | USA Pickleball (USAPA) approved | |
| 擊球術語 | shot terms | |
| 該做／不該做 | Do／Don't | 標題 Dos and Don'ts |
| 實力分級／自評 | skill levels／self-assessment | 分級名稱以 L5 為準 |
| 常見迷思／正確規則 | Myth／The rule | |
| 目錄 | Contents | |
| 推薦 | Recommended | 表格徽章 |
| 價位 N／10 顆星 | Taiwan price level: N/10 stars | 定案 2 |
| 台灣市場（段落標籤） | Taiwan Market | |
| 導覽進度 | Tour progress | |
| 跳過 | Skip | |
| 進入完整體驗 | Start the Tour | navbar 的「完整體驗」= Tour |
| 回到完整指南 | Back to the full guide | |
| 網球場／匹克球場 | tennis court／pickleball court | |
| 14 萬（台灣玩家） | 140,000 players in Taiwan／140K+ | 在地內容標示 Taiwan |
| momo 購物網／蝦皮購物／迪卡儂／捷利體育 | momo shop／Shopee／Decathlon／JellySport | 官方英文名 |
| 匹克日俱樂部 | （英文版改寫為 other specialist venues） | 查無官方英文名；coordinator 已裁定接受 |
| 久奈司／馬克匹克球 | （英文版只留 JNICE／MARC） | 品牌名保留拉丁字母原文 |

## 既有測試檔變動清單

**預期 0 項。** 依 L2、L3 的 BLOCKED 教訓逐項盤點（grep 範圍內元件與資料模組的所有使用者，含 E2E）：

| 既有測試檔 | ① 以中文查元素／斷言 | ② 完整比對（`toEqual`、鍵集合） | ③ 匯入被移走或改形狀的模組 | 結論 |
|---|---|---|---|---|
| `components/guide/Conclusion.test.tsx` | 以三張卡的中文標題 `getByText` | — | 匯入 `./Conclusion`（改為 server，`render` 照常） | 不受影響：中文值不變，DOM 結構（標題的 `parentElement` 內含 1 個 svg）不變 |
| `components/guide/shared/MythRow.test.tsx` | 「常見迷思」「正確規則」 | — | — | 不受影響（`guide.common.*` 中文值相同） |
| `components/guide/shared/PriceStars.test.tsx` | aria「價位 7／10 顆星」「價位 1／10 顆星」 | — | — | 不受影響（`guide.common.priceStars` 中文值與 ICU 參數渲染後相同） |
| `components/guide/TocBar.test.tsx` | 連結名稱「廚房」「場地」 | — | `render(<TocBar />)` 無 props | 不受影響：`TocBar` 不新增必要 props；替身 `useLocale()` 預設 `zh-TW` |
| `components/guide/shared/Section.test.tsx` | 「球場規則」等自帶 props | — | mock `motion/react` | 不受影響：`Section` 不改 |
| `components/tour/shared/ScrollTimelineProvider.test.tsx`、`stages/{kitchen,closing}Scene.test.ts` | — | — | — | 不受影響：檔案不改 |
| `data/guide/{shotTerms,skillLevels,tocItems,playHabits,priceStars}.test.ts` | 中文名稱、標籤 | `toEqual` 比對 id、英文名、中文分類名、中文標籤 | 匯入中文模組 | 不受影響：中文模組原地、逐字不變（`skillLevels.ts` 若被 L5 改動屬 L5 範圍） |
| `data/tour/playerGrowth.test.ts` | — | — | — | 不受影響 |
| `app/emojiFree.test.ts` | 品牌產地以「國旗＋中文國名」開頭 | — | 匯入中文 `brands` | 不受影響（英文 `brands` 不在其比對範圍；英文產地的國旗成對，不違規） |
| `components/matchmaker/PlayerForm.test.tsx` | 「新手 1.00」等 | — | 匯入中文 `skillLevels` | 本棒不碰；屬 L5 |
| `app/[locale]/metadata.test.ts` | `tour` 的中英標題 | — | `generateMetadata` | 不受影響（`tour.metaTitle`／`metaDescription` 不改） |
| `i18n/client-namespaces.test.ts` | — | `matchmaker` 範圍的完整比對（L5 起改為含對戰分配各頁 namespace、it 名稱不寫數量）；以 `Object.entries` 走訪其他範圍斷言不含 `errors` | — | 不受影響：新增的 `home`、`tour` 不含 `errors`；1.2 ⑤ 以 L6 封存後的版本複核 |
| `messages/messages.test.ts` | — | 兩語系 key 集合、ICU 參數 | — | 不受影響（新 key 兩語系同步新增） |
| `i18n/hardcodedHan.test.ts`、`i18n/hardcoded-han-core.test.ts` | — | 允許清單 | 匯入允許清單 | 檔案不改；清單收窄只影響判定結果（各組 RED／GREEN 的來源） |
| `i18n/navigation.test.tsx`、`lib/navActive.test.ts` | — | — | `/tour` 路徑 | 不受影響 |
| `tests/e2e/specs/tour.spec.ts` | `STAGE_ARIAS` 中文 aria-label、「進入完整體驗」「回到完整指南」「跳過」 | `ids` 的 `toEqual` | — | 不受影響：中文文案與 `data-stage-id` 不變（由 tour 中文快照守住） |
| `tests/e2e/specs/guide-skills.spec.ts` | 「技術與實力進階」「第三拍放短」「該做」等 | — | — | 不受影響（中文快照守住） |
| `tests/e2e/specs/{player-roster,navbar-*,site-not-found,scoreboard,match-stage}.spec.ts` | 「首頁」「實力分級表」等 navbar／他頁文案 | — | — | 不受影響（不在本棒範圍） |
| `tests/e2e/i18n/{routing,namespaces,metadata,navbar}.spec.ts` | `/` 的 h1 含「匹克球」 | — | — | 不受影響（中文首頁不變；`/en` 的斷言只有 lang、noindex、navbar 與 health／login／sync 文案不出現） |

既有測試中**沒有** `setTestLocale("en")` 落在本棒範圍（`grep -rn setTestLocale` 只命中 `components/{auth,layout,sync}`、`app/[locale]/not-found.en.test.tsx`、`tests/`）。apply 期若發現清單外的既有測試必須修改，停下來回報 coordinator（L2、L3 前例）。

## 與其他棒重疊的檔案

| 檔案 | 其他棒 | 處理 |
|---|---|---|
| `data/guide/skillLevels.en.ts` | L5 建立 | 本棒以值匯入、不改；tasks 1.2 對齊形狀 |
| `messages/{zh-TW,en}.json` | L4～L9 全部 | 各棒只加自己的 namespace／key；本棒新增 `guide`、`home`，`tour` 只追加 |
| `i18n/client-namespaces.ts` | L4（`scoreboard`）、L5／L6（matchmaker 子範圍）、L8（`quiz`） | 本棒只加 `home`、`tour` 兩行 |
| `openspec/specs/i18n/spec.md`「client 元件只收到所需的 namespace」 | L4、L5、L6、L8 皆 MODIFIED | 依裁定：L4 先把本文改為只寫原則並建立 Scenario「登記的範圍」；本棒（L6 之後合併）在 1.2 以 L6 封存後的主 spec 原文重寫，只追加 `home`、`tour` 範圍與兩個新 Scenario；L8 在本棒之後同樣追加 |
| `i18n/hardcoded-han-allowlist.ts` | 全部 | 本棒只動 `app/[locale]/page.tsx`、`components/guide/`、`components/tour/`、`data/guide/` 四項 |
| `nextjs-pickball/CLAUDE.md` | 全部（L9 收尾） | 本棒只改 guide／tour 相關敘述與 `CLIENT_NAMESPACES` 範圍清單 |
| L8 `data/quiz/**` | — | **已同寫法**：中文模組原地＋`.en.ts`／`En` 匯出名＋只以 `import type` 取型別＋server 端 `get*(locale)` 選取＋結構一致性測試＋中文模組逐檔永久允許項目。差異：L8 的 client 元件經 props 收題庫，本棒段落為 server component 直接呼叫選取器 |

## Risks / Trade-offs

- [Risk] 段落改 server 後，某個 server 段落意外被 client 元件匯入（例如日後 `Hero` 內嵌某段），`useTranslations("guide")` 在 client 找不到 namespace → Mitigation：`client-data-imports.test.ts` 擋資料匯入；`guide` 缺漏在 E2E 的 `MISSING_MESSAGE` 與關 JS 檢查會現形；`nextjs-pickball/CLAUDE.md` 寫明分界。
- [Risk] 整頁快照測試在 happy-dom 渲染失敗 → Mitigation：2.1 先試，改逐元件快照的備案已寫明；兩者都必須在產品變動前提交。
- [Risk] L5 合併後的 `skillLevelsEn` 與其 propose 不同 → Mitigation：tasks 1.2 對齊，不同就停下回報；不另建第二份。
- [Risk] 主 spec「client 元件只收到所需的 namespace」被 L4～L6、L8 先後 MODIFIED，封存時互相覆蓋 → Mitigation：全波採「本文只寫原則、範圍在 Scenario」結構（L4 先改）；1.2 以 L6 封存後的主 spec 重貼並以 difflib 確認只多本棒的追加。
- [Risk] 英文 SVG 文字在 WebKit 字型下更寬 → Mitigation：E2E 只在 chromium 跑，縮字級時留 10% 餘裕；既有五個瀏覽器 project 只跑中文。
- [Risk] `useLocale()` 在 server 段落取得的語系錯誤（例如漏 `setRequestLocale`）造成英文頁顯示中文資料 → Mitigation：`page.tsx` 已呼叫 `setRequestLocale`；E2E 檢查 `/en` HTML 不含中文資料、`/` 不含英文資料；build 路由表確認兩語系 ●。
- [Trade-off] 段落改 server 後，首頁 HTML 增加、client JS 減少，總傳輸量持平。coordinator 實測（verify 第 1 輪；`next build` + `next start`，gzip -9，HTML＋該頁所有 `<script src>` chunk）：
  - `/`：`main` HTML 21,661＋JS 277,391（15 chunks）＝299,052 → 本 change HTML 34,802＋JS 265,286（13 chunks）＝300,088，淨 +1,036 bytes
  - `/en`：`main` 21,771＋277,391＝299,162 → 本 change 32,835＋265,286＝298,121，淨 −1,041
  - `/tour`：`main` 8,437＋271,910＝280,347 → 本 change 8,801＋270,862＝279,663，淨 −684
  - 結論：HTML 增加（server 段落的渲染結果進入 RSC flight data，文字在 HTML 內嵌兩份）幾乎被 client JS 減少約 12 KB（gzip）抵銷，總傳輸量持平；client 需解析執行的 JS 變少，中文資料不再進 client bundle（C11 命中 1 → 0）。被否決方案「段落維持 client、登記 `guide`」的估算（+3～4 KB）只算 HTML、未計 JS，兩者不可直接比較。
- [Trade-off] `TocBar` 兩語系標籤一起打包（< 400 bytes），換取既有 `TocBar.test.tsx` 零修改。
- [Trade-off] `tour` 範圍連帶送出 `metaTitle`／`metaDescription`（約 200 bytes），比照 L2 的 `scoreboard`。

## Migration Plan

無資料遷移、無相依變動。回滾即 revert 合併 commit。部署順序不變（本棒只動前端）。

## Open Questions

> 第 1～5 點已由 coordinator 於 2026-12-05 裁定（runbook「Wave 3 交叉檢查與裁定」），保留原問題以利追溯。

1. **（已裁定）L5 的 skillLevels 形狀**：`skillLevels.en.ts`／`skillLevelsEn` 由 L5 建立，本棒只讀，經 `getGuideData(locale).skillLevels` 取用；**不建 `getSkillLevels`**。L5 合併後形狀與 design 不同時，1.2 停下回報。
2. **（已裁定）與 L8 的寫法一致性**：選取器依領域各一個（本棒 `getGuideData`、L8 `getQuestionBank`），不強制每份資料一個 `get*`；本棒 `getGuideData` 回傳 10 組資料的物件，照現行 design。
3. **（已裁定）主 spec 修改衝突**：本棒的結構（本文只寫原則、範圍清單在 Scenario「登記的範圍」）為全波標準；**L4 先改本文並建立該 Scenario**，本棒在 L4、L5、L6 之後合併，1.2 以 L6 封存後的主 spec 原文重寫 delta，只追加 `home`、`tour` 範圍與兩個新 Scenario（見「namespace 與 client 範圍」）。
4. **（已裁定）內容勘誤**：`StarterSection` 的「室內球孔洞較小，室外球孔洞較大以抗風」疑與事實相反（一般為室外球孔洞較小、數量較多、較重以抗風；室內球孔洞較大）。**本批不改中文、英文照原意**；已列入 runbook「後續候選」，日後另開 change 兩語系一起修。
5. **（已裁定）「匹克日俱樂部」**：查無官方英文名，英文改寫為 `JellySport and other specialist venues`（`guide.twMarket.p1`），coordinator 接受。另：「回到完整指南」（`tour.backToGuide`，Back to the full guide）與 L8 的「回到指南」（Back to the guide）中文不同，**不統一**。
6. **（apply，tasks 1.3 查證）**：① `useTranslations`／`useLocale` 在同步 server component 內、且該元件被 server `page.tsx` 包在巢狀 `NextIntlClientProvider` 之下時取得的仍是 request 語系；② server 端 `t.rich` 回傳的 ReactNode 可作為 `children`／props 傳給 client 的 `Section`、`TipCard`、`HighlightBox`、`ComparisonTable`；③ 測試替身的 `createTranslator` 支援 `t.rich`，且標籤沒有對應處理函式時經 `onError` 丟錯；④ 撇號緊接標籤時的 ICU 跳脫行為；⑤ 整頁 `render(await HomePage(...))` 在 happy-dom 可行。結果與 design 不同時記入本節並回報。
7. **apply 對齊結果**（tasks 1.2，2026-12-05，leader；分支起點 `main@fec1f306`）
   - 前提：L5 合併 `0473c9f1`、封存 `9779fa02`；L6 合併 `bf906d7d`、封存 `5bc659cc`，皆在 `main`。L8 尚未合併。
   - ① **skillLevels**：`data/guide/skillLevels.en.ts` 匯出 `skillLevelsEn: readonly SkillLevel[]`（`import type { SkillLevel } from "./skillLevels"`），10 筆皆含 `level`／`name`／`description`；`data/guide/skillLevels.en.test.ts` 存在；`data/guide/skillLevels.ts` 仍由允許清單目錄項目 `nextjs-pickball/data/guide/` 涵蓋。與 design 相同。
   - ② **i18n MODIFIED**：以 python `difflib` 逐行比對 L6 封存後主 spec「client 元件只收到所需的 namespace」與本 delta：差異只有 Scenario「登記的範圍」THEN 的「四個」→「六個」、尾端追加 `home`、`tour` 兩個範圍與「`guide` 為 server 專用，不在任何範圍內」，以及末尾新增「首頁與互動體驗頁的範圍」「首頁與互動體驗頁的 HTML 只含該頁的翻譯」兩個 Scenario；本文（415 字，≤ 500）、驗收句與其他 10 個 Scenario（含 L5 改名後的 errors it 名稱）逐字相同。delta 已是 L6 封存後的形狀，**不需重寫**。`pickleball-guide-page`、`tour-experience`、`i18n` 主 spec 無與本 change ADDED 同名的 Requirement；L5 的「實力分級的英文資料模組與中文版結構一致」與本棒不矛盾。
   - ③ **檔案**：`CLIENT_NAMESPACES` 現有 `shell`、`login`、`matchmaker`（11 項）、`scoreboard` 四個範圍，無 `home`／`tour`；兩翻譯檔無 `guide`、`home`，`tour` 只有 `metaTitle`／`metaDescription`；允許清單 `removeIn: "i18n-guide-tour"` 恰為四項（`app/[locale]/page.tsx`、`components/guide/`、`components/tour/`、`data/guide/`）；`nextjs-pickball/CLAUDE.md` 多語系段已有 L5 寫入的「英文資料模組」一條（9.1 合併為一段）。
   - ④ **盤點**：AST 重算與 design「檔案 → 行數」表逐列相同（無漂移）：guide 含漢字 20 檔、tour 8 檔、首頁 5 行、中文資料模組 141 行。
   - ⑤ **既有測試**：`setTestLocale` 的既有使用者全在 auth／layout／sync／matchmaker／scoreboard／`not-found.en`／`tests/`，無落在本棒範圍者；匯入 `data/guide`／`components/guide`／`components/tour` 的既有測試為 design 清單內各檔加上 L5 的 `skillLevels.en.test.ts`、`PlayerForm.en.test.tsx`（只讀 `skillLevelsEn`，本棒不改）；E2E 造訪 `/en` 的既有 spec（`routing`、`navbar`、`scoreboard`、`core-errors`、`matchmaker-play`、`matchmaker-data`、`metadata`、`recording/i18n-*`）只斷言 lang、title、noindex、navbar 與其他 namespace 不出現，不涉首頁本體文字。**無需修改的既有測試**。
   - ⑥ **術語表**：design key 表與英文資料模組表已符合 runbook「Wave 3 追加」與術語整合裁定（`fouls.p1`／`conclusion.bounceText` 用 serving／receiving side、`court.p2` 全稱與 `Kitchen line (non-volley line)`、`court.diagramCaption` Kitchen 在前、`tour.kitchenCaption` 全稱）。無出入。
   - ⑦ **既有 rich 值**：兩翻譯檔含標籤的值只有 `players.form.levelsHint`（兩語系皆 `{link, srOnly}`），`/<\/?([a-zA-Z][\w-]*)>/g` 擷取正確；無其他棒的 `rich-tags.test.ts` 或同名 Requirement。
   - `DO_NOT_TRACK=1 openspec validate i18n-guide-tour --strict` 通過。
8. **Context7／暫存測試查證結果**（tasks 1.3，回應第 6 點；暫存測試未 commit）
   - ① next-intl 文件：同步（非 async）元件呼叫 `useTranslations`／`useLocale` 時，在 server 端由 `i18n/request.ts` 取設定（`react-server` 條件匯出），`NextIntlClientProvider` 只提供 client 端 context，巢狀 provider 不影響 server 段落。與 design 相同。
   - ② 文件「Pass translated labels from Server Component to Client Component」：server 端翻譯結果可作為 props／`children` 傳給 client 元件（官方建議作法）；`t.rich` 回傳 React 節點，同屬此模式。與 design 相同。
   - ③ 暫存測試：替身 `useTranslations("players.form").rich("levelsHint", { link })`（缺 `srOnly`）丟出 `FORMATTING_ERROR: The intl string context variable "srOnly" was not provided…`。與 design 相同。
   - ④ 暫存測試（真實 `createTranslator`）：一般撇號（`isn't`、`pickleball's`、`can't`）原樣輸出；撇號**緊接 `<`** 時整段標籤被引號化、以字面 `<strong>` 輸出（`it's'<strong>b</strong>` → `it's&lt;strong&gt;…`）；`'{n}'` 輸出字面 `{n}`。規則同 design：英文值的撇號不得緊接 `{`、`}`、`<`（本 design 英文值經檢查無此情形）。
   - ⑤ 暫存測試：`render(await HomePage({ params: Promise.resolve({ locale: "zh-TW" }) }))` 在 happy-dom 可行（textContent 5,348 字、16 個 `aria-label`、43 個 emphasis 元素）；`TourPage` 同樣可行，但 `TourSkipButton` 呼叫 `useRouter()`，測試檔 MUST `vi.mock("next/navigation", …)` 提供 `useRouter`（六個 stage 內容與 SVG 文字全部渲染，7 個 `aria-label`）。整頁快照採原方案，不需改逐元件備案。
9. **apply 範圍補記**（2026-12-06，leader；供 verify 對照 Impact）
   - Impact 未列、apply 期間經審查新增的檔案與屬性：`nextjs-pickball/components/guide/shared/rich-text.tsx`（指南段落共用的 `strong` handler，D 組 Stage 2 建議）；`PlayHabitsSection` 的 `data-habit-list="do"|"dont"`（英文段落測試的語系中立定位點，E 組）；`TourSkipButton`、`ClosingStage` CTA、`HeroTourCta` 的 Button 防溢出 class（英文窄螢幕，中文單行高度不變）；`KitchenViolationStage` 英文印章右移與 `Kitchen (NVZ)` 英文左移 30、`CourtSizeStage` 英文場地名稱 16px（F 組 Stage 2 以實際字型量測後的修正，中文座標與字級不變）；`ShotTermsSection` 英文標題 `mb-2`（英文沒有中文名稱列，Final 審查建議）。
   - 指令驗收 C7／C10 判讀：`git diff main -- nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 有 10 個新增項目行，是 `data/guide/` 目錄項目換成 10 個逐檔永久項目（涵蓋範圍只縮不增，`.en.ts` 與 `guide-data.ts` 不被涵蓋，由 `i18n/hardcoded-han-guide.test.ts` 守住），不是允許清單擴張；「只減不增」以涵蓋範圍判定。
   - 已知限制（測試註解已寫明，由逐字比對與 gate 涵蓋）：`kitchenMyths` 的迷思／事實對調與整筆對調、`playHabitsEn.dos` 組內兩條對調、`<br />` 切點前後移一字（快照以 `textContent` 為準）、中文 `CourtSizeStage`／印章字級（屬性不進快照）、`page.tsx`／`tour/page.tsx` 巢狀 provider 傳錯範圍（替身 provider 透明，由 E2E 涵蓋）。

## Verify 處置紀錄

### 第 1 輪（1／4／6）

- **C1**（`guide.fouls.p1` 雙彈跳規則錯譯）：英文改為「the first two shots of every rally (the serve and the return) must bounce before they are hit; only after that may players volley or play off the bounce」，與 `shotTerms` 的 Third Shot Drop 定義一致；中文不動，key 表同步。`a726b617`。
- **W1**（傳輸量敘述）：proposal Impact「建置」改為 HTML 增加、JS 減少、總量持平的實測數字；「26 個非測試檔中的 21 個」改寫為 `main` 基準並註明新增 `shared/rich-text.tsx` 後共 27 檔，新增清單列入該檔；design Goals、Rationale 1、Alternatives 的 payload 敘述更正，Risks／Trade-offs 新增 coordinator 實測與取捨一條。`7016b237`。
- **W2**（主 spec 的中文文案）：`pickleball-guide-page`「首頁的英文語系呈現」與 `tour-experience`「互動體驗的英文語系呈現」本文各加一句「主 spec 其他 Requirement 寫明的中文文案……指 `zh-TW` 語系，英文依本 Requirement」，列出 `PriceStars` 的「價位 N／10 顆星」、擊球術語「畫面上三者皆可見」、Part 03 標題與標語，以及「進入完整體驗 →」「回到完整指南」「跳過 →」「準備好開始了嗎？」（本文 461／426 字，≤ 500）。`7016b237`。
- **W3**（`guide.fouls.otherFaults`）：`a stray ball dropping onto the court` 改為 `dropping a spare ball (for example, from your pocket) onto the court`。`a726b617`。
- **W4**（品牌卡星級的台灣標示）：`sections.en-data.test.tsx`「英文語系的資料驅動段落顯示英文資料」追加品牌段標題含 `Taiwan` 的斷言，真紅燈 `1c7753ce`；英文 `guide.brands.title` 改為 `Well-known brands, each with its own strengths (stars show Taiwan price levels)` 後綠 `a726b617`。delta「英文版的台灣價位標示為台灣行情」本文與「英文段落顯示英文資料」THEN 同步補述，test-plan 補列（`7016b237`）。
- **S1**（迷思／事實與好習慣的對調）：`bilingual.test.ts`「英文資料模組與中文版的筆數、順序與識別欄位一致」追加逐筆特徵片段斷言（片段須在第 i 條且只在第 i 條），regression guard；mutation 四項皆轉紅、還原後綠。Open Questions 第 9 點所列「迷思／事實對調與整筆對調、`dos` 組內兩條對調」的已知限制因此解除。`871a0fd2`。
- **S2**（`/tour` 320px 寬的既有溢出）：不在本棒處理，由 coordinator 列入 runbook 後續候選。
- **S3**（`CourtSizeStage` 的 `㎡`）：新增 `tour.areaUnit`（zh-TW `㎡`、en `m²`），SVG 與計數列三處改取此 key；計數列為 Bebas Neue（只有大寫字形，`m` 會顯示成 `M`），英文單位另包 `font-sans` 的 `<span>`，中文維持純文字節點（中文快照綠）。SVG 文字自 x = 50 起，`260 m²` 約 55px，遠離中線與框緣，量測不變差。`tour/page.en.test.tsx` 先加斷言真紅燈 `2919dd80`，實作 `8176cede`。
- **S4**（英文措辭）：`home.heroSubtitle` 改為 `a pickleball guide that even complete beginners can understand in one read`；`scoring.calloutDoubles`／`calloutSingles` 加所有格（`serving team's score`、`server's score` 等）；`scoring.p2` 殘句改為 `Tournaments may play to 15 or 21 points, but you must still win by 2.`；材質表價位欄 `Price (Taiwan)` 統一為 `Taiwan price level`；`twMarket.p1` 改 `the widest online selection`；`paddleWeights.en.ts` 的 `Light`／`Heavy`（術語表無定義）改 `Lightweight`／`Heavyweight`（表格首欄原本最寬的是 `Midweight`＋推薦徽章，版面不變差）。`tour.notBounced` 依裁定不改。key 表與英文資料模組表同步。`a726b617`。
- **S5**（JOOLA 產地矛盾）：不在本棒處理，由 coordinator 列入 runbook 後續候選。
- **S6**（E2E 目錄列定位）：`guide.spec.ts` 的 `nav:not(header nav)` 改為 `nav:has(a[href="#court"])`（`TocBar` 以 `tocItems` 的 id 產生 href），`toHaveCount(1)` 保留；`--list` 仍為 12 條。`5a06d9bb`。
- 驗收：`pnpm -r exec tsc --noEmit` exit 0；相關單元測試 56 檔／148 個全綠（含 `i18n/hardcodedHan.test.ts`、`messages/*.test.ts`、兩份中文快照）；`DO_NOT_TRACK=1 openspec validate i18n-guide-tour --strict` 通過；E2E 未執行（合併前 gate）。

### 第 2 輪（0／1／1）

coordinator 直接修正（同一 commit）。第 1 輪九項處置經第 2 輪逐條確認皆已落地；中文首頁與 `/tour` 在新 HEAD 仍與 `main` 逐字相同（S3 的 `260 ㎡` 拆成兩個文字節點，SSR 多一個 `<!-- -->` 分隔，文字不變）。

- **W-1（品牌段標題 SHALL 的驗收錯置）**：第 1 輪 W4 把「品牌段標題含 `Taiwan`」寫進 Requirement「指南資料每語系一個模組…」的 Scenario「英文段落顯示英文資料」THEN，但標題取自 `messages/en.json` 而非英文資料模組。改為在 Requirement「英文版的台灣價位標示為台灣行情」新增 Scenario「英文品牌段標題標示台灣價位」（驗收沿用 `sections.en-data.test.tsx` 既有 it），並自原 THEN 刪除該句；test-plan 該列的 Scenario 欄同步。
- **S-1（`guide.fouls.p1` 的 `only`）**：「only after that may players volley or play off the bounce」字面上禁止前兩拍打落地球，與規則相反；改為「after that, players may choose to volley or play the ball off the bounce」，對應中文「才可以選擇截擊或打落地球」。key 表同步，中文不動。

### 第 3 輪（0／0／2）

coordinator 直接修正（同一 commit）。第 2 輪兩項處置經確認正確；design key 表 134 列與兩份翻譯檔逐字相同。

- **S-1**：test-plan「英文版的台灣價位標示為台灣行情」段補列 Scenario「英文品牌段標題標示台灣價位」（與「指南資料每語系一個模組」段同一個 it）。
- **S-2**：test-plan 台灣市場段 E2E 列的段落標題 `h2` 更正為 `h3`（`Section.tsx` 渲染 `<h3>`，E2E 以 level 3 定位）。

### 合併前 gate 發現（coordinator）

- **比較表儲存格缺 key**：段落改 server component 後，`MaterialsSection`、`SpecsSection`、`TwMarketSection` 把含 JSX 元素（無 key 的 Fragment、`<strong>`）的 `rows` 經 RSC 序列化傳給 client 的 `ComparisonTable`；React 開發模式對 props 陣列內的元素做 key 檢查，每張表在瀏覽器 console 報一次「Each child in a list should have a unique "key" prop」（三張表三筆）。`main` 的段落是 client component、不經序列化，所以沒有這個警告。gate 首跑由既有 `quiz.spec.ts`「A. 從 Navbar 點「測驗」連結進入 /quiz」在 chromium、firefox、mobile-chrome 抓到（該 test 從 `/` 出發並斷言 console 無錯誤）；本棒 E2E 的 `collectBrowserErrors` 只過濾 `MISSING_MESSAGE`，沒抓到。
- 處置：新增 `components/guide/comparison-table-keys.test.tsx`（攔截傳給 `ComparisonTable` 的 `rows`，兩語系四張表逐格檢查元素帶 key），真紅燈 `ef0154b5`（Materials、Specs、TwMarket 兩語系 6 個 it 紅，Court 只有字串為綠）；三個段落改用帶 key 的 `Fragment` 與 `<strong key>` 轉綠。中文渲染結果不變（中文快照綠）；dev server 上 `/`、`/en` 的 console 不再有缺 key 錯誤。

### 第 4 輪（0／1／2）

第 3 輪兩項處置與 gate 修正經確認正確：RED 為真紅燈（`ef0154b5` 實跑 6 failed／2 passed）、9 項 mutation 皆轉紅、修正前後兩語系首頁 `innerHTML` 完全相同、中文與 `main` 逐字相同、其餘 server→client props 無同類問題。

- **W1**：proposal 新增測試檔數改為 16、test-plan C5 改為「C1＋16」，並新增「合併前 gate 補測」一節列出 `comparison-table-keys.test.tsx` 與 RED 紀錄（coordinator 直接修正）。
- **S1**（前端 `CLAUDE.md` 的 server→client props 規則補「陣列內的 React 元素都要帶穩定 key」）：屬 workspace 慣例文件，不在本 change 範圍；記入 runbook「L7 留給後續各棒」，由 L9（文件收尾）處理。
- **S2**（英文 E2E 的 console 檢查只看 `MISSING_MESSAGE`）：改 E2E 需重跑 gate；缺 key 已由單元測試涵蓋兩語系。列入 runbook 後續候選。

