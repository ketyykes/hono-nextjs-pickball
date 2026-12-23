# Proposal: add-player-recap-card

## Why

今日戰報是整團一張圖，球員要分享自己的成績只能截統計表，而統計表含強度分數，手機上還要橫向捲動。

第 14 輪研究（2026-12-24）：[Strava 的 2026 年度回顧](https://9to5mac.com/2026/12/11/strava-revamps-its-annual-fitness-recap-with-new-insights-collectible-cards-more/)把個人紀錄做成可分享的卡片；[Screened](https://peerpush.com/p/screened) 把 Letterboxd 檔案做成一張圖。兩者都只讀了搜尋摘要，沒有流量數字，不能證明做了就會有人分享，因此不預估效果。

## What Changes

- 統計頁加「製作個人戰績圖」：選一位球員，產生一張可分享或下載的圖片。
- 內容為出場、勝場、隊伍得分、最長連勝、最常搭檔、贏得最驚險的一場；不寫強度、敗場與勝率。
- 可隱藏姓名。圖片只在裝置上產生。

沒有 **BREAKING** 變更，不新增相依，不改後端。

不做：年度回顧（統計頁的區間互不重疊，沒有全年；雲端也要另外查詢）、稀有度徽章、排名、球員照片、自動記住上次選的球員。

## Capabilities

### New Capabilities

- `player-recap`：個人戰績的統計、圖片內容與製作流程

### Modified Capabilities

無。今日戰報的行為不變，只把共用的版面與預覽抽出來。

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`lib/matchmaker/{player-recap,player-recap-scene}.ts`、`components/matchmaker/{PlayerRecapDialog,RecapImagePreview}.tsx`、`components/matchmaker/player-recap-text.ts`
- **修改**：`lib/matchmaker/{session-recap,recap-scene,recap-canvas}.ts`、`components/matchmaker/{SessionRecapDialog,LocalStatsContent,RemoteStatsContent}.tsx`、`messages/{zh-TW,en}.json`（`matchmakerStats.playerRecap`）、`CLAUDE.md`
- **測試**：新增 5 個單元測試檔與 `tests/e2e/i18n/player-recap.spec.ts`；今日戰報的既有測試零修改
- **不動**：後端、核心套件、`i18n/client-namespaces.ts`、`package.json`
