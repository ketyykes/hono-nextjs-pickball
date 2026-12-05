# Specification: player-stats

## ADDED Requirements

### Requirement: 英文語系的統計頁

英文語系下，`LocalStatsContent`、`RemoteStatsContent` 的標題與說明，以及 `PlayerStatsTable` 的九個欄位名稱、表格可存取名稱、「尚無紀錄」佔位與「已不在名單」標示 SHALL 以 `matchmakerStats` 與 `matchmakerLabels` namespace 呈現英文；中文語系文案與本 change 前逐字相同。
主 spec「統計頁的路由與呈現」所稱取自 `labels.ts` 具名常數的「已不在名單」標示，自本 change 起改由翻譯檔 `matchmakerLabels.notOnRoster` 提供，`zh-TW` 值與 `PLAYER_NOT_ON_ROSTER_LABEL` 逐字相同；元件 SHALL NOT 寫死字面量，也 SHALL NOT 匯入 `labels.ts`。
勝率沿用現行的整數四捨五入加「%」，強度沿用兩位小數，兩語系相同。

#### Scenario: 英文語系的排行榜表格

- **GIVEN** 測試語系設為 `en`；兩筆統計，其中一位已不在名單、最常搭檔為 `null`
- **WHEN** 渲染 `PlayerStatsTable`
- **THEN** 欄位名稱依序為「Rank」「Player」「Current rating」「Played」「W-L-D」「Win rate」「Rating change」「Top partner」「Top opponent」；表格可存取名稱為「Player leaderboard」；已不在名單者旁標示「No longer on roster」；`null` 欄顯示「No record」
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerStatsTable.en.test.tsx`，it 名稱「英文語系的排行榜欄位、可存取名稱與標示為英文」

#### Scenario: 中文語系的已不在名單標示與核心參考值相同

- **GIVEN** 測試語系為 `zh-TW`
- **WHEN** 執行既有的 `PlayerStatsTable.test.tsx`（以 `labels.ts` 的 `PLAYER_NOT_ON_ROSTER_LABEL` 斷言）
- **THEN** 全部通過，零修改
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerStatsTable.test.tsx`，it 名稱「球員色塊沿用既有漸層且已不在名單者有文字標示」（regression guard）

#### Scenario: 英文語系的統計頁標題

- **GIVEN** 測試語系設為 `en`；本機模式、名單與歷史已載入
- **WHEN** 渲染 `LocalStatsContent`
- **THEN** `h1` 為「Player stats」，說明段落與區間篩選不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/LocalStatsContent.en.test.tsx`，it 名稱「英文語系的統計頁標題、說明與區間篩選為英文」

#### Scenario: 英文語系的統計頁在瀏覽器中為英文

- **GIVEN** 前後端 dev server 皆已啟動，訪客，本機有英文姓名球員的名單與今日歷史，視窗寬 375
- **WHEN** 開啟 `/en/matchmaker/stats`；另停用 JavaScript 開啟同一網址
- **THEN** 啟用 JavaScript 時可見「Player stats」與英文欄位名稱，`main` 不含中日韓字元，頁面沒有水平捲動；停用 JavaScript 時 `main` 含 `data-sync-status="pending"` 的等待中提示（統計在 hydration 後才計算）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-data.spec.ts`，test 名稱「英文語系的歷史頁與統計頁顯示英文且不溢出手機寬度」與「英文語系的歷史頁、統計頁與資料頁在 JavaScript 載入前即為英文且不含對戰時間」（E2E 驗收，合併前 gate）
