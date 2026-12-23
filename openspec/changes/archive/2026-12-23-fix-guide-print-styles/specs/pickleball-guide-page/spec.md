# pickleball-guide-page Specification Delta

## ADDED Requirements

### Requirement: 首頁指南的列印呈現

以瀏覽器列印 `/` 與 `/en` 時，不論是否捲動過，13 段指南與三個章節分隔 SHALL 以不透明且無位移的狀態印出。全站導覽列、目錄列、首屏的裝飾元素、首屏的互動體驗入口與結語的下一步入口 MUST NOT 印出。

列印規則 MUST 集中在 `nextjs-pickball/app/globals.css` 的 `@media print` 區塊，以語系中立的 `data-print` 屬性選取。規則 MUST NOT 改變螢幕上的呈現、其他路由的列印與對戰分配頁的列印。

#### Scenario: 指南內容帶有列印標記

- **WHEN** 渲染首頁
- **THEN** 根元素的 `data-print` 為 `guide`；`tocItems` 的 13 個錨點元素皆為 `guide-section`，其標題區為 `guide-heading`；三個章節分隔皆為 `guide-divider`
- **驗收**：`nextjs-pickball/app/[locale]/page.print.test.tsx`，it 名稱「首頁根元素、13 段指南與三個章節分隔都帶列印標記」

#### Scenario: 導覽、裝飾與操作入口標為不印

- **WHEN** 渲染首頁
- **THEN** 目錄列、首屏每個 `aria-hidden` 裝飾、通往 `/tour` 的入口與結語三個下一步連結，都位於 `data-print="hide"` 的元素之內；首屏主標題與結語標題則不在其內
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
- **THEN** 13 段指南與三個章節分隔連同祖先的不透明度皆為 1、`transform` 為 `none`；全站導覽列、目錄列、互動體驗入口與三個下一步入口皆不可見
- **AND** 切回螢幕媒體後，導覽列與目錄列恢復可見，最後一段指南仍為透明
- **驗收**：`nextjs-pickball/tests/e2e/specs/guide-print.spec.ts`，test 名稱「不捲動直接列印首頁時指南全部可見且不印導覽列」（E2E 驗收，合併前 gate）

#### Scenario: 不捲動直接列印英文首頁

- **GIVEN** 開啟 `/en` 且未捲動
- **WHEN** 模擬列印媒體
- **THEN** 結果與中文首頁相同
- **驗收**：`nextjs-pickball/tests/e2e/i18n/guide-print.spec.ts`，test 名稱「不捲動直接列印英文首頁時指南全部可見且不印導覽列」（E2E 驗收，合併前 gate）

### Requirement: 首頁指南列印時的配色與分頁

列印首頁時，首屏、結語、`HighlightBox` 與比較表表頭 SHALL 改為透明背景與頁面前景色的文字，不依賴瀏覽器的「列印背景」設定也讀得到。球場示意圖 SHALL 要求瀏覽器保留底色，讓圖外框的淺色文字可讀。

`TipCard`、`MythRow`、`BrandCard`、`HighlightBox`、表格列、清單項目與球場示意圖 MUST NOT 跨頁切斷；章節分隔與段落標題 MUST NOT 與其後的內容分在兩頁。首屏 MUST NOT 因視窗高度設定而佔滿整張紙。

#### Scenario: 深底區塊、卡片與球場圖帶有列印標記

- **WHEN** 渲染首頁
- **THEN** 首屏、結語與四張比較表的表頭列皆為 `guide-ink`；兩個 `HighlightBox` 為 `guide-ink`，其餘 15 張卡片為 `guide-block`；六張品牌卡的格線容器為 `guide-cards`；球場示意圖的外框為 `guide-figure`
- **驗收**：`nextjs-pickball/app/[locale]/page.print.test.tsx`，it 名稱「深底區塊、卡片與球場圖都帶列印標記」

#### Scenario: 列印規則改為白底深字並保留球場圖底色

- **WHEN** 讀取 `globals.css` 的 `@media print` 區塊
- **THEN** `guide-ink` 與其所有後代宣告透明背景、`var(--foreground)` 文字色與 `transition: none`，且 `guide-ink` 與其直接子元素的 `min-height` 為 `0`；`guide-figure` 宣告 `print-color-adjust: exact`
- **驗收**：`nextjs-pickball/app/globals.guide-print.test.tsx`，it 名稱「深底區塊列印時改為白底深字，球場圖保留底色」

#### Scenario: 列印規則避免區塊跨頁

- **WHEN** 讀取 `globals.css` 的 `@media print` 區塊
- **THEN** `guide-divider`、`guide-heading`、`guide-ink`、`guide-block`、`guide-figure` 與首頁內的 `tr`、`li` 皆宣告 `break-inside: avoid`；`guide-divider`、`guide-heading` 另宣告 `break-after: avoid`；`guide-cards` 宣告 `display: flex` 與 `flex-wrap: wrap`
- **驗收**：`nextjs-pickball/app/globals.guide-print.test.tsx`，it 名稱「標題、卡片、表格列與球場圖列印時不跨頁切斷」

#### Scenario: 瀏覽器列印媒體下的配色與分頁

- **GIVEN** 開啟 `/`，首屏在螢幕上為深色背景
- **WHEN** 模擬列印媒體
- **THEN** 深底區塊連同其後代的背景透明且沒有背景圖，文字色等於頁面前景色；首屏高度小於視窗高度
- **AND** 卡片、表格列、清單項目、球場圖的 `break-inside` 為 `avoid`，章節分隔與段落標題的 `break-after` 為 `avoid`，球場圖的 `print-color-adjust` 為 `exact`，品牌卡格線的 `display` 由 `grid` 變為 `flex`
- **驗收**：`nextjs-pickball/tests/e2e/specs/guide-print.spec.ts`，test 名稱「列印首頁時深底改為白底深字且區塊不跨頁切斷」（E2E 驗收，合併前 gate）
