# Proposal: add-roll-call-to-empty-stage

## Why

第一次來的主揪在 `/matchmaker` 只看到「加入參賽者」：要換到參賽者頁、找到「貼上接龍點名」、貼上並確認，再換回來才能按「建立第一輪」。點名對話框本來就能獨立使用，放進對戰頁的空白狀態就能省下兩次換頁。

依據（`~/pickball-e2e-resume/research/round-2.json`）：

- Wheel of Names：首屏就是可以貼名單的工具本身，不用登入。官方**自述** 2026 年至今轉動 462,479,318 次（2026-12-23 讀取；<https://wheelofnames.com/>）；Semrush **估算** 2026-11 約 3,099 萬次造訪（<https://tr.semrush.com/website/wheelofnames.com/overview>）。

這是大型抽籤工具的案例，不代表本站會有相同效果；本 change 不加追蹤，上線後沒有統計可以驗證。

**與研究的出入**：研究說這裡是「第一眼看到的地方」，實際上空白狀態排在本輪設定之後，1280×720 的視窗也要捲動才看得到（`~/pickball-e2e-resume/pw166` 的截圖）。本 change 省下換頁，但不改變它的位置；要不要上移列為待使用者決定的事項（design「Open Questions」）。

## What Changes

- **空白狀態的主要動作**：沒有可出場參賽者時（名單為空，或全員暫停出場），主要動作改為「貼上接龍點名」，重用既有對話框；「加入參賽者」連結保留為次要入口。
- **不換頁排第一輪**：確認點名後，同一位置切換為既有的「建立第一輪」，鍵盤焦點移到該按鈕，避免焦點遺失。是否建立仍由使用者按下。
- **共用套用邏輯**：參賽者頁內「先套用狀態變更、再依序新增」的兩個迴圈抽成共用函式，兩頁共用，順序不變。
- **說明文字**：空白狀態的中英說明告知可以貼上接龍。
- **避免重建名單**：登入者的雲端沒有參賽者、但這台裝置有訪客時期的資料時，空白狀態上方顯示既有的匯入提示。這項不在研究的 scope 內，是為了處理它列出的風險：在對戰頁貼上接龍會讓雲端不再是空的，之後就不能直接匯入本機資料。
- 手機上空白狀態的按鈕高度改為至少 44px（目前 36px）。
- 不新增翻譯 key，只改 `matchStage.emptyStage.noPlayersDescription` 與匯入提示 `matchmakerData.notice.message` 的兩語系內容。沒有 **BREAKING** 變更。

不做：確認後自動產生回合、預填範例名單、改接龍解析或比對規則、改分配演算法、新增端點、在「本輪沒有場次」的畫面加入口、調整空白狀態在頁面上的位置。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `match-stage`：MODIFIED「空白球場狀態」（入口由一個增為兩個）、「對戰頁與區段導覽依語系呈現」（納入新入口）。
- `player-roster`：ADDED「對戰頁的接龍點名入口」「對戰頁點名後的焦點」「雲端模式在對戰頁點名後立刻建立回合」。解析、比對與休息次數規則不變。
- `data-transfer`：ADDED「對戰頁的本機資料匯入提示」。

## Impact

路徑皆在 `nextjs-pickball/` 下。

- **產品程式碼**（不新增檔案）：`lib/matchmaker/roll-call.ts`、`components/matchmaker/RollCallDialog.tsx`、`components/matchmaker/EmptyStage.tsx`、`app/[locale]/matchmaker/page.tsx`、`app/[locale]/matchmaker/players/page.tsx`、`messages/zh-TW.json`、`messages/en.json`；另有兩處只改註解：`i18n/client-namespaces.ts`、`components/matchmaker/LocalImportNotice.tsx`
- **文件**：`CLAUDE.md`「本機資料匯入雲端」中 `LocalImportNotice` 的顯示位置補上對戰頁（只改一句）
- **測試**：新增單元測試 4 檔、15 個 it，新增 E2E 3 檔、4 個 test。不修改既有測試。
- **不動**：後端、核心套件、資料庫、名單與回合 store、部署設定、`package.json`、root `CLAUDE.md`。
- **相依**：沒有程式碼相依。排在同批其他 change 之後合併。`fix-contrast-and-dark-mode-leak` 等前置 change 已改過 `RollCallDialog.tsx`（1 行）與 `players/page.tsx`（對話框焦點還原），和本 change 改的段落不同，本 change 以其結果為底；`EmptyStage.tsx` 沒有其他 change 修改。同一輪研究的 `add-round-text-share` 也修改 `app/[locale]/matchmaker/page.tsx`（匯出區）、`messages/*.json` 與 `CLAUDE.md`，delta 只動 `visual-export`，沒有重疊；後合併者以合併後的內容為底。
