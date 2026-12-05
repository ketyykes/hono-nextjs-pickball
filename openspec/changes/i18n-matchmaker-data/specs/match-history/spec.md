# Specification: match-history

## ADDED Requirements

### Requirement: 英文語系的歷史頁

英文語系下，歷史頁的標題與說明、`HistoryRangeFilter`（含 `aria-label`）、`EmptyHistory`、`HistoryRecordCard` 與損毀提示 SHALL 以 `matchmakerHistory` 與 `matchmakerLabels` namespace 呈現英文；中文語系文案與本 change 前逐字相同。
對戰方式、雙打組成、隊名與「平手」SHALL 以列舉值向翻譯檔取字，元件 SHALL NOT 匯入 `labels.ts` 的中文標籤。
對戰時間 SHALL 以帶目前語系的 `Intl.DateTimeFormat`（兩位數、`h23`）於裝置時區格式化，`zh-TW` 輸出與現行 `YYYY/MM/DD HH:mm` 逐字相同；格式化 MUST 只在 client hydration 後執行，伺服器輸出 SHALL NOT 含對戰時間。

#### Scenario: 英文語系的歷史紀錄卡

- **GIVEN** 測試語系設為 `en`；一筆第 2 場地、混雙、第一隊獲勝的雙打紀錄，與一筆平局紀錄
- **WHEN** 渲染 `HistoryRecordCard`
- **THEN** 第一筆可見「Court 2」「Doubles」「Mixed doubles」「Team 1」「Team 2」與勝方標示「Win」、「Match ID: 」；平局兩隊皆標示「Draw」；`<time>` 文字等於以 `en` 與相同選項格式化的結果；除球員姓名外不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/HistoryRecordCard.en.test.tsx`，it 名稱「英文語系的歷史紀錄卡顯示英文場地、對戰方式、隊名、勝方與日期」

#### Scenario: 中文語系的對戰時間格式不變

- **GIVEN** 測試語系為 `zh-TW`，`playedAt` 為裝置時區 2026-03-04 05:06
- **WHEN** 渲染 `HistoryRecordCard`
- **THEN** `<time>` 文字逐字為「2026/03/04 05:06」，場地為「第 1 場地」
- **驗收**：`nextjs-pickball/components/matchmaker/HistoryRecordCard.en.test.tsx`，it 名稱「中文語系的對戰時間仍為 YYYY/MM/DD HH:mm」

#### Scenario: 對戰時間只在 hydration 後格式化

- **GIVEN** 測試語系設為 `en`；本機歷史有一筆今日紀錄
- **WHEN** 以 `renderToString` 渲染 `HistoryView`（伺服器輸出，effect 不執行）
- **THEN** 輸出含 `data-sync-status="pending"`，不含 `<time` 與該筆紀錄的球員姓名
- **驗收**：`nextjs-pickball/components/matchmaker/HistoryView.en.test.tsx`，it 名稱「伺服器輸出不含依時區格式化的對戰時間」（regression guard）

#### Scenario: 英文語系的區間篩選、空狀態與損毀提示

- **GIVEN** 測試語系設為 `en`；本機歷史含 1 筆損毀紀錄、今日無紀錄
- **WHEN** 渲染 `HistoryView`
- **THEN** 區間按鈕依序為「Today」「This week」「This month」「Last month」「Earlier」，群組名稱為「History period」；空狀態為 `matchmakerHistory` 的今日英文文案；`role="alert"` 的損毀提示以 `count: 1` 渲染為單數
- **驗收**：`nextjs-pickball/components/matchmaker/HistoryView.en.test.tsx`，it 名稱「英文語系的區間篩選、空狀態與損毀提示為英文」

#### Scenario: 英文語系的歷史頁標題

- **GIVEN** 測試語系設為 `en`
- **WHEN** 渲染歷史頁（`params` 為 `{ locale: "en" }`）
- **THEN** `h1` 為「Match history」，說明段落不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/history/page.en.test.tsx`，it 名稱「英文語系的歷史頁標題與說明為英文」

#### Scenario: 英文語系的歷史頁在瀏覽器中為英文且不溢出手機寬度

- **GIVEN** 前後端 dev server 皆已啟動，訪客，本機有兩筆英文姓名球員的歷史，視窗寬 375
- **WHEN** 開啟 `/en/matchmaker/history`；另停用 JavaScript 開啟同一網址
- **THEN** 啟用 JavaScript 時可見「Court 1」與五個英文區間，`main` 不含中日韓字元，頁面沒有水平捲動；停用 JavaScript 時 `h1` 為「Match history」，`main` 內沒有 `time` 元素且含 `data-sync-status="pending"`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-data.spec.ts`，test 名稱「英文語系的歷史頁與統計頁顯示英文且不溢出手機寬度」與「英文語系的歷史頁、統計頁與資料頁在 JavaScript 載入前即為英文且不含對戰時間」（E2E 驗收，合併前 gate）
