# Proposal: add-session-recap-image

## Why

球聚結束後，大家想看當天打得如何，但現有匯出只有單一回合的對戰表，沒有整場的回顧。歷史頁已經有當天全部紀錄，直接在瀏覽器整理成一張圖，就能傳到群組，不需要後端。

依據（`~/pickball-e2e-resume/research/round-1.json`）：

- Spotify Wrapped 2025：上線 24 小時內超過 2 億名互動使用者、分享超過 5 億次（官方口徑，看過一則故事即算互動；<https://techcrunch.com/2025/12/04/spotify-says-wrapped-2025-is-its-biggest-yet-with-200m-users-in-its-first-day>）。
- Receiptify：學生作品，把聽歌紀錄做成一張可下載的圖，推出後頭幾個月使用超過 100 萬次（所屬單位**自述**；<https://studioforcreativeinquiry.org/?p=15552>）。
- DUPR Replay：匹克球平台的年度回顧，列出總場數、最常搭檔等，每類至少 5 場才顯示（功能參考，沒有公布成效；<https://www.dupr.com/post/introducing-dupr-replay-your-2025-pickleball-season-replayed>）。

以上是大型服務的案例，不代表本站會有相同效果；本 change 不加追蹤，上線後沒有統計可以驗證。

## What Changes

- **歷史頁入口**：選「今日」且有紀錄時，區間篩選器下方出現「製作今日戰報」。訪客與登入者使用同一個元件，資料就是畫面上已載入的紀錄。
- **戰報內容**：總場次、上場人數、總得分、最接近的一場、最長連勝、出場最多、最常搭檔。並列時不挑人，超過兩人只寫並列人數；當天未滿 5 場的球員不列入連勝；沒有墊底或最差的項目。
- **圖片**：寬 1080 的 PNG，項目齊全時高 1520；附站名與網址文字。中英文各依目前語系。
- **預覽與隱藏姓名**：分享前先看到圖，並提示圖片包含球員姓名；可改為「球員 1」「球員 2」。強度分數一律不出現。
- **分享或下載**：支援分享檔案時開啟系統分享，否則下載。
- 圖片只在瀏覽器產生，不上傳，也不寫入本機或雲端紀錄。
- 新增翻譯 key 在 `matchmakerHistory.recap`（兩語系同 key）。不新增相依；沒有 **BREAKING** 變更。

不做：上傳或公開戰報網址、月度與年度回顧、個人卡片、照片合成、勝率排名；歷史頁與統計頁既有的計算與呈現不變。

## Capabilities

### New Capabilities

- `session-recap`：今日戰報的統計規則、圖片內容、隱藏姓名、預覽、分享與下載。

### Modified Capabilities

- `match-history`：ADDED「歷史頁提供今日戰報入口」。既有 Requirement 不變。

`visual-export` 只規範單一回合的對戰表，不修改；`CLIENT_NAMESPACES` 與寫死漢字允許清單都不變。

## Impact

路徑皆在 `nextjs-pickball/` 下。

- **產品程式碼**
  - 新增 `lib/matchmaker/session-recap.ts`、`lib/matchmaker/recap-scene.ts`、`lib/matchmaker/recap-canvas.ts`、`components/matchmaker/recap-text.ts`、`components/matchmaker/SessionRecapDialog.tsx`、`components/scoreboard/recording/build-save-video-deps.ts`、`lib/wait-at-most.ts`
  - 修改 `components/matchmaker/HistoryView.tsx`、`components/matchmaker/RemoteHistoryView.tsx`、`components/scoreboard/recording/RecordingPanel.tsx`（只搬出一個函式）、`messages/zh-TW.json`、`messages/en.json`
- **測試**：新增單元測試 8 檔、29 個 it；新增 E2E 2 檔。不修改既有測試。
- **文件**：`nextjs-pickball/CLAUDE.md` 四處：模組清單、瀏覽器 I/O 擺放的例外、戰報說明、TDD 例外清單；合併時追加術語表。
- **不動**：後端、核心套件、資料庫、部署設定、`package.json`。
- **相依**：排在 `add-share-preview-and-search-metadata`（`lib/site-origin.ts`）之後。與 `add-next-step-and-live-share-entry` 沒有程式碼相依，只遵循相同的取消規則。
- **已知限制**：iPhone 分享圖片檔，以及沒有 Arial 的裝置（可能包含 Android）的圖片字型，只能在真機確認；跨過午夜的球聚只會包含今日的部分。
