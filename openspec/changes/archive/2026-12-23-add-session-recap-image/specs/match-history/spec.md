# Specification: match-history

## ADDED Requirements

### Requirement: 歷史頁提供今日戰報入口

歷史頁 SHALL 在選取「今日」且該區間有紀錄時，於區間篩選器之後、紀錄清單之前顯示「製作今日戰報」按鈕；訪客與登入者 MUST 使用同一個元件，資料為畫面上已載入的今日紀錄，不另外讀取。其他區間、沒有今日紀錄、載入中或載入失敗時 MUST NOT 顯示。戰報內容由 `session-recap` 規範。

#### Scenario: 訪客的今日紀錄

- **GIVEN** 本機有一筆今日紀錄與一筆更早的紀錄
- **WHEN** 開啟歷史頁，再切換到「更早」，再切回「今日」
- **THEN** 今日時按鈕在篩選器之後、紀錄清單之前，更早時不顯示，切回後再次顯示
- **驗收**：`nextjs-pickball/components/matchmaker/HistoryView.recap.test.tsx`，it 名稱「今日有紀錄時在篩選器之後提供製作今日戰報，其他區間不提供」

#### Scenario: 今日沒有紀錄

- **GIVEN** 本機只有更早的紀錄
- **WHEN** 開啟歷史頁
- **THEN** 顯示今日的空狀態，沒有「製作今日戰報」按鈕
- **驗收**：`nextjs-pickball/components/matchmaker/HistoryView.recap.test.tsx`，it 名稱「今日沒有紀錄時不提供製作今日戰報」

#### Scenario: 登入者的雲端紀錄

- **GIVEN** 已登入，雲端有兩筆今日紀錄
- **WHEN** 歷史頁載入中、載入完成、切換到「本週」
- **THEN** 只有今日載入完成時顯示按鈕，開啟後的戰報為兩場；載入中與本週不顯示
- **驗收**：`nextjs-pickball/components/matchmaker/RemoteHistoryView.recap.test.tsx`，it 名稱「雲端今日紀錄載入完成後提供製作今日戰報，載入中與其他區間不提供」
