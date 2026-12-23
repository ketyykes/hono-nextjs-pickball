## MODIFIED Requirements

### Requirement: 首頁的英文語系呈現

`/en` 首頁 SHALL 以英文呈現 Hero（標章、標題、副標、三項統計、互動體驗 CTA）、目錄列、三個 Part 標題、13 個段落（標籤、標題、散文、表格、提示卡）、結論與頁尾，以及所有無障礙名稱（球場示意圖、價位星級）；英文譯名依 runbook 術語表。段落散文取自 `guide` namespace、Hero 與目錄標籤取自 `home` namespace、列表與表格內容取自英文資料模組。英文版擊球術語卡片只顯示英文名稱與說明，SHALL NOT 顯示中文名稱列。中文首頁除 Scenario「中文首頁逐字不變」列出的項目外，SHALL 與變更前逐字相同（含空白、全形標點、強調範圍與無障礙名稱）。其他 Requirement 寫明的中文文案（如 `PriceStars` 的 `aria-label`、擊球術語「畫面上三者皆可見」、Part 03 標題與好習慣段的標語）指 `zh-TW` 語系，英文依本 Requirement。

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
- **THEN** 與快照完全相同；快照只隨「指南的規則敘述與 USA Pickleball 規則書一致」的勘誤、「結語的下一步入口」、「雙打發球輪轉互動」、「計分段落的報分練習入口」、「首頁前往規則速查表的入口」、犯規段落前往常見爭議頁的入口、好習慣段落前往練習菜單的入口、場地段落前往貼線教學的入口、擊球術語段落前往術語表的入口與前往工具總覽頁的兩個入口更新，差異限於勘誤內容（含「球擊中身體」加註「握拍的手除外」）、十一個入口的文字，以及互動區的文字與球場圖的無障礙名稱；強調片段不變
- **驗收**：`nextjs-pickball/app/[locale]/page.zh-text.test.tsx`，it 名稱「中文首頁的文字與無障礙名稱與變更前逐字相同」（regression guard；快照只在勘誤、入口或互動區實作的同一 commit 以 `-u` 更新）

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

### Requirement: 結語的下一步入口

首頁結語 SHALL 在三張結論卡之後，依序提供四個連結：「做規則測驗」（`/quiz`）、「開計分板」（`/scoreboard`）、「安排球聚對戰」（`/matchmaker`）、「看全部工具」（`/tools`，文字取自 `tools.conclusionLink`），導向目前語系的頁面並使用前進過場（`nav-forward`）。其餘文案取自 `guide.conclusion`，`Conclusion` SHALL 維持 server component。入口為本站新增、原型無對應內容，是「首頁顯示含 Part 01～03 的完整匹克球指南」所定 Conclusion 與原型結構一致的例外；三張卡的內容與順序 SHALL NOT 改變。

#### Scenario: 結語提供三個入口

- **WHEN** 渲染 `Conclusion`
- **THEN** 連結恰為 4 個，文字與 `href` 依序為「做規則測驗」`/quiz`、「開計分板」`/scoreboard`、「安排球聚對戰」`/matchmaker`、「看全部工具」`/tools`，過場類型皆為 `nav-forward`，且都位於第三張卡的標題之後
- **驗收**：`nextjs-pickball/components/guide/Conclusion.next-step.test.tsx`，it 名稱「結語在三張卡之後依序提供測驗、計分板、對戰分配與工具總覽的入口」

#### Scenario: 英文語系的結語入口

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染 `Conclusion`
- **THEN** 四個連結的文字依序等於 `en.json` 的 `guide.conclusion.quizLink`、`scoreboardLink`、`matchmakerLink` 與 `tools.conclusionLink`，且不含中日韓字元
- **驗收**：`nextjs-pickball/components/guide/Conclusion.next-step.test.tsx`，it 名稱「英文語系的結語入口為英文」

#### Scenario: E2E 結語入口導向對應頁面

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 從 `/` 依序點擊三個入口，每次都重新開啟 `/`
- **THEN** 網址依序為 `/quiz`、`/scoreboard`、`/matchmaker`，各頁的主要內容可見
- **驗收**：`nextjs-pickball/tests/e2e/specs/next-step.spec.ts`，test 名稱「首頁結語的三個入口導向測驗、計分板與對戰分配」（E2E 驗收，合併前 gate）

#### Scenario: E2E 英文版的入口保留語系

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 依序點擊 `/en` 結語的三個入口、`/en/tour` 結尾的測驗入口、`/en/quiz` 結果頁的計分板入口與沒有分享碼的 `/en/live` 的開場入口
- **THEN** 網址依序為 `/en/quiz`、`/en/scoreboard`、`/en/matchmaker`、`/en/quiz`、`/en/scoreboard`、`/en/matchmaker`，`<html lang>` 維持 `en`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/next-step.spec.ts`，test 名稱「英文版各頁的下一步入口導向英文頁面」（E2E 驗收，合併前 gate）

### Requirement: 首頁指南的列印呈現

以瀏覽器列印 `/` 與 `/en` 時，不論是否捲動過，13 段指南與三個章節分隔 SHALL 以不透明且無位移的狀態印出。全站導覽列、目錄列、首屏的裝飾元素、首屏的互動體驗入口與結語的下一步入口 MUST NOT 印出。

列印規則 MUST 集中在 `nextjs-pickball/app/globals.css` 的 `@media print` 區塊，以語系中立的 `data-print` 屬性選取。規則 MUST NOT 改變螢幕上的呈現、其他路由的列印與對戰分配頁的列印。

#### Scenario: 指南內容帶有列印標記

- **WHEN** 渲染首頁
- **THEN** 根元素的 `data-print` 為 `guide`；`tocItems` 的 13 個錨點元素皆為 `guide-section`，其標題區為 `guide-heading`；三個章節分隔皆為 `guide-divider`
- **驗收**：`nextjs-pickball/app/[locale]/page.print.test.tsx`，it 名稱「首頁根元素、13 段指南與三個章節分隔都帶列印標記」

#### Scenario: 導覽、裝飾與操作入口標為不印

- **WHEN** 渲染首頁
- **THEN** 目錄列、首屏每個 `aria-hidden` 裝飾、通往 `/tour` 的入口與結語四個下一步連結，都位於 `data-print="hide"` 的元素之內；首屏主標題與結語標題則不在其內
- **驗收**：`nextjs-pickball/app/[locale]/page.print.test.tsx`，it 名稱「目錄列、首屏裝飾與操作入口標為列印時隱藏」

#### Scenario: 列印規則覆寫進場動畫的行內樣式

- **WHEN** 讀取 `globals.css` 的 `@media print` 區塊
- **THEN** `guide-section` 與 `guide-divider` 都宣告 `opacity: 1 !important` 與 `transform: none !important`
- **驗收**：`nextjs-pickball/app/globals.guide-print.test.tsx`，it 名稱「指南段落與章節分隔列印時強制不透明且不位移」

#### Scenario: 導覽列只在首頁列印時隱藏

- **WHEN** 讀取 `globals.css` 的 `@media print` 區塊
- **THEN** 隱藏 `header` 的規則以 `body:has([data-print="guide"])` 限定，沒有不帶限定的 `header` 規則
- **AND** 在 `/quiz` 模擬列印媒體時，全站導覽列仍可見
- **驗收**：`nextjs-pickball/app/globals.guide-print.test.tsx`，it 名稱「列印時隱藏全站導覽列的規則以首頁標記限定」
- **驗收**：`nextjs-pickball/tests/e2e/specs/visual-export.spec.ts`，test 名稱「非 matchmaker 路由的全站導覽不受列印樣式影響」（E2E 驗收，合併前 gate）

#### Scenario: 標記與規則一一對應

- **WHEN** 收集首頁渲染結果中以 `guide` 開頭的 `data-print` 值，與 `@media print` 區塊內出現的同類選擇器值
- **THEN** 兩個集合相同
- **驗收**：`nextjs-pickball/app/globals.guide-print.test.tsx`，it 名稱「首頁用到的列印標記與 globals.css 的列印規則一一對應」

#### Scenario: 螢幕呈現不受列印規則影響

- **WHEN** 移除 `globals.css` 的註解與 `@media print` 區塊後搜尋
- **THEN** 不含任何以 `guide` 開頭的 `data-print` 選擇器
- **驗收**：`nextjs-pickball/app/globals.guide-print.test.tsx`，it 名稱「指南的列印規則只寫在列印區塊內」

#### Scenario: 不捲動直接列印中文首頁

- **GIVEN** 開啟 `/` 且未捲動，最後一段指南在螢幕上仍為透明
- **WHEN** 模擬列印媒體
- **THEN** 13 段指南與三個章節分隔連同祖先的不透明度皆為 1、`transform` 為 `none`；全站導覽列、目錄列、互動體驗入口與四個下一步入口皆不可見
- **AND** 切回螢幕媒體後，導覽列與目錄列恢復可見，最後一段指南仍為透明
- **驗收**：`nextjs-pickball/tests/e2e/specs/guide-print.spec.ts`，test 名稱「不捲動直接列印首頁時指南全部可見且不印導覽列」（E2E 驗收，合併前 gate）

#### Scenario: 不捲動直接列印英文首頁

- **GIVEN** 開啟 `/en` 且未捲動
- **WHEN** 模擬列印媒體
- **THEN** 結果與中文首頁相同
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide-print.spec.ts`，test 名稱「不捲動直接列印英文首頁時指南全部可見且不印導覽列」（E2E 驗收，合併前 gate）
