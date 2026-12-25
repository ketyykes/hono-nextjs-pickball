# site-appearance Specification

## Purpose

全站共用的外觀規則：只有淺色外觀、鍵盤焦點框的顏色與對比、標題的斷行方式。各頁自己的配色寫在該頁的 capability。

## Requirements

### Requirement: 全站只有淺色外觀

本站沒有深色主題，畫面顏色 SHALL NOT 隨系統的深色模式設定改變。`nextjs-pickball/app/globals.css` SHALL 自訂 `dark` 變體，使 `dark:` 樣式只在帶有 `.dark` class 的範圍內生效，SHALL NOT 依 `prefers-color-scheme` 生效；全站 SHALL NOT 有任何元素帶 `.dark`。shadcn 元件（`components/ui/`）內建的 `dark:` 樣式 MAY 保留，其他原始碼 SHALL NOT 使用 `dark:` 樣式。

#### Scenario: dark 樣式不看系統設定

- **WHEN** 以 Tailwind 編譯 `app/globals.css` 與 `dark:bg-red-950`、`dark:hover:bg-input/50` 兩個 class
- **THEN** 產出的樣式以 `.dark` 限定範圍，且整份樣式表不含 `prefers-color-scheme`
- **驗收**：`nextjs-pickball/app/globals.appearance.test.ts`，it 名稱「dark 樣式只在有 .dark 時生效，不看系統設定」

#### Scenario: 自己的元件不寫 dark 樣式

- **WHEN** 掃描 `app/` 與 `components/`（不含 `components/ui/` 與測試檔）的 `.ts` 與 `.tsx`
- **THEN** 沒有任何 `dark:` 樣式
- **驗收**：`nextjs-pickball/app/globals.appearance.test.ts`，it 名稱「components/ui 以外的元件不使用 dark 樣式」

#### Scenario: 系統為深色模式時畫面顏色不變

- **GIVEN** 兩個瀏覽器環境，系統分別為淺色與深色模式
- **WHEN** 分別開啟 `/quiz/daily` 並作答第一題、開啟 `/scoreboard`、開啟 `/matchmaker/data`
- **THEN** 每一頁中所有元素的文字色、底色與外框色在兩個環境完全相同
- **驗收**：`nextjs-pickball/tests/e2e/specs/appearance.spec.ts`，test 名稱「系統為深色模式時測驗、計分板與資料頁的顏色和淺色模式相同」（E2E 驗收，合併前 gate）

### Requirement: 鍵盤焦點框清楚可見

以鍵盤移到可操作的元素時，焦點框 SHALL 為不透明的顏色，與相鄰底色的對比 MUST ≥ 3:1（WCAG 2.2 1.4.11）。顏色 SHALL 取自 `--ring`：淺色底為 slate-600，深色底的區塊（首屏、結語、互動體驗，以及首屏範圍內的導覽列與目錄列）為白色。底色由使用者自選的參賽者卡片，焦點框內側 SHALL 另留 2px 白色間隔。沒有自訂焦點樣式的元素 SHALL 顯示 2px 實線外框；共用控制項（按鈕、輸入框、下拉、對話框關閉鈕）SHALL 顯示 3px 光環，SHALL NOT 使用半透明的光環顏色，欄位錯誤與刪除類按鈕亦同。元素平時或停用中的淡化（`opacity`）SHALL NOT 使焦點框變淡。焦點框 SHALL NOT 被捲動容器裁掉或被固定的導覽列蓋住。下拉選單展開後以底色標示的選項不在此限。

#### Scenario: 焦點框顏色的對比

- **WHEN** 讀取 `app/globals.css` 的 `--ring`，並檢查全站預設的外框顏色
- **THEN** `--ring` 與白色、與發球方面板底色的對比皆 ≥ 3:1；預設外框顏色直接使用 `--ring`，沒有混入透明度
- **驗收**：`nextjs-pickball/app/globals.appearance.test.ts`，it 名稱「焦點框顏色不透明且對淺色底至少 3:1」

#### Scenario: 沒有自訂焦點樣式的元素

- **WHEN** 編譯 `app/globals.css`
- **THEN** `:focus-visible` 的外框為 2px 實線、顏色為 `--ring`，與元素相距 2px
- **驗收**：`nextjs-pickball/app/globals.appearance.test.ts`，it 名稱「鍵盤焦點的預設外框為 2px 實線」

#### Scenario: 共用控制項

- **WHEN** 渲染按鈕的所有樣式、輸入框、多行輸入框與下拉觸發鈕
- **THEN** 每一個的焦點光環都是 3px、顏色為 `--ring`，且沒有任何半透明的光環顏色
- **驗收**：`nextjs-pickball/components/ui/focus-ring.test.tsx`，it 名稱「共用控制項的焦點框都是不透明的同一個顏色」

#### Scenario: 淡化的控制項取得焦點

- **WHEN** 渲染對話框的關閉鈕（平時 70% 不透明）、揭曉後的測驗選項，以及分享進行中的「分享成績」按鈕
- **THEN** 關閉鈕取得焦點時恢復完全不透明，光環為 3px、顏色為 `--ring`；測驗選項與分享按鈕以淡化的文字色或底色表示狀態，整顆按鈕沒有 `opacity`
- **驗收**：`nextjs-pickball/components/ui/focus-ring.test.tsx`，it 名稱「對話框關閉鈕取得焦點時不淡化焦點框」；`nextjs-pickball/components/quiz/focus-visibility.test.tsx`，it 名稱「揭曉後的選項不淡化焦點框」與「分享進行中的按鈕不淡化焦點框」

#### Scenario: 對戰分配的分頁列

- **WHEN** 渲染對戰分配的分頁列
- **THEN** 五個連結的焦點框都畫在連結內側，不被固定導覽列蓋住
- **驗收**：`nextjs-pickball/components/matchmaker/focus-visibility.test.tsx`，it 名稱「分頁列的焦點框畫在連結內側，不被導覽列蓋住」

#### Scenario: 深色底的區塊改用白色

- **WHEN** 渲染首屏、結語、互動體驗外殼與「跳過」按鈕；另在首屏範圍內與捲離首屏後渲染導覽列與目錄列
- **THEN** 前四者都帶有改用白色焦點框的 class；導覽列與目錄列只在首屏範圍內帶有，捲離後沒有；目錄連結的焦點框畫在連結內側，不被橫向捲動容器裁掉
- **驗收**：`nextjs-pickball/components/layout/focus-on-dark.test.tsx`，it 名稱「首屏、結語與互動體驗使用白色焦點框」與「導覽列與目錄列只在首屏範圍內使用白色焦點框」；`nextjs-pickball/app/globals.appearance.test.ts`，it 名稱「深色底區塊的焦點框為白色」

#### Scenario: 參賽者卡片的按鈕

- **GIVEN** 兩位參賽者，卡片配色分別為深色（白字）與淺色（深字）
- **WHEN** 渲染兩張參賽者卡片
- **THEN** 兩張卡片的暫停、編輯、刪除三顆按鈕在鍵盤焦點時，光環內側都有 2px 白色間隔；`--ring` 對間隔的顏色 ≥ 3:1
- **驗收**：`nextjs-pickball/components/matchmaker/focus-visibility.test.tsx`，it 名稱「參賽者卡片按鈕的焦點框與卡片底色之間有白色間隔」

#### Scenario: 可捲動的比較表

- **WHEN** 渲染指南的比較表
- **THEN** 橫向捲動容器的焦點框畫在內側，不被圓角外框裁掉
- **驗收**：`nextjs-pickball/components/guide/shared/ComparisonTable.focus.test.tsx`，it 名稱「可捲動的比較表焦點框畫在外框內側」

#### Scenario: 貼上接龍對話框不裁切焦點框

- **WHEN** 開啟「貼上接龍點名」對話框
- **THEN** 內文的捲動容器四邊都有 4px 內距容納焦點框，並以相同的負外距抵銷，內容位置不變
- **驗收**：`nextjs-pickball/components/matchmaker/focus-visibility.test.tsx`，it 名稱「貼上接龍對話框的捲動區保留焦點框的空間」

#### Scenario: 瀏覽器中的焦點框

- **GIVEN** 使用者以鍵盤操作
- **WHEN** 焦點移到 `/scoreboard` 的導覽連結、下拉與專注模式按鈕，`/` 首屏的導覽連結、目錄連結與「進入完整體驗」、結語的連結，以及 `/tour` 的「跳過」
- **THEN** 淺色底上的焦點框對白色 ≥ 3:1，深色底上的焦點框對 slate-900 ≥ 3:1
- **驗收**：`nextjs-pickball/tests/e2e/specs/appearance.spec.ts`，test 名稱「鍵盤焦點框在淺色底與深色底都清楚可見」（E2E 驗收，合併前 gate）

### Requirement: 標題平衡斷行

`h1`、`h2`、`h3` 換行時 SHALL 平衡各行長度（`text-wrap: balance`），避免最後一行只剩一兩個字。SHALL NOT 為此改變標題的字級或加入手動換行；不支援此屬性的瀏覽器維持原本的斷行。

#### Scenario: 標題套用平衡斷行

- **WHEN** 編譯 `app/globals.css`
- **THEN** `h1`、`h2`、`h3` 的 `text-wrap` 為 `balance`
- **驗收**：`nextjs-pickball/app/globals.appearance.test.ts`，it 名稱「h1 到 h3 的標題平衡斷行」

### Requirement: 主畫面圖示與名稱

使用者把本站加到手機主畫面時，SHALL 有專用圖示與簡短名稱。圖示為 `nextjs-pickball/public/apple-touch-icon.png`，MUST 為 180×180 的 PNG 且沒有透明區域；名稱取自翻譯檔 `site.homeScreenName`，依語系而異。兩者 SHALL 由 `app/[locale]/layout.tsx` 統一宣告，並保留既有的 `/icon.svg`。

頁面 MUST NOT 宣告 `mobile-web-app-capable`、`apple-mobile-web-app-capable` 或網頁 App manifest：iPhone 由主畫面以網頁 App 開啟時，資料與 Safari 分開保存，訪客會看不到原本的名單。iOS 26 起使用者照預設加入仍是網頁 App，網站無法關閉，不在本 Requirement 的保證範圍。

#### Scenario: 宣告圖示與名稱

- **WHEN** 分別以 `zh-TW` 與 `en` 產生全站預設 metadata
- **THEN** 圖示含 `/icon.svg` 與 `/apple-touch-icon.png`，Android 與 iPhone 使用的主畫面名稱皆為該語系的 `site.homeScreenName`，且不要求以網頁 App 開啟
- **驗收**：`nextjs-pickball/app/[locale]/layout.metadata.test.ts`，it 名稱「全站預設 metadata 提供主畫面圖示與名稱」

#### Scenario: 圖示檔的尺寸與底色

- **WHEN** 讀取 `public/apple-touch-icon.png`
- **THEN** 為 180×180 的 PNG，且沒有透明度色版
- **驗收**：`nextjs-pickball/app/home-screen-icon.test.ts`，it 名稱「主畫面圖示為 180×180 且不透明」

#### Scenario: 頁面輸出的標籤

- **WHEN** 開啟 `/`、`/en` 與 `/en/scoreboard`
- **THEN** `apple-touch-icon` 指向可下載的 PNG，主畫面名稱為該語系的值，沒有要求以網頁 App 開啟的標籤與 manifest
- **驗收**：`nextjs-pickball/tests/e2e/i18n/home-screen-icon.spec.ts`，test 名稱「頁面提供主畫面圖示與名稱，不要求以網頁 App 開啟」（E2E 驗收，合併前 gate）
