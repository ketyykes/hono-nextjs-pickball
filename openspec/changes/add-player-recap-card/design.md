# Design: add-player-recap-card

## Context

- `buildRecapScene` 決定今日戰報的版面，`recap-canvas.ts` 繪製，`SessionRecapDialog` 處理預覽、競態、隱藏姓名與分享。這些規則個人戰績都需要。
- 統計頁的區間是今日、本週、本月、上月、更早，彼此不重疊：「本月」不含本週。

## Goals

- 打完球，幾下就能把自己的成績傳到群組。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：放在統計頁，一個按鈕加選單

統計表已有九欄且在手機上要橫向捲動，每列再加按鈕會被捲到看不見。改為表格上方一個按鈕，視窗內選人。不預選：預選排行第一的人，多半不是使用者自己。

### D2：圖上寫實際日期，不寫區間名稱

「本月」不含本週，照寫會讓人以為是整個月。改寫第一場與最後一場的日期，同一天只寫一個。

### D3：不寫敗場、勝率與強度

比照今日戰報「不提供墊底、最差或勝率排名」。出場與勝場並列，數字仍然誠實。

### D4：抽出共用版面與預覽

`recap-scene.ts` 匯出 `layoutRecap`，接收標題、日期、三個總計與項目；兩種圖片各自組內容。`RecapImagePreview` 接收繪製函式、檔名、替代文字與說明。`renderRecapPng` 的簽名不變，今日戰報的測試零修改。

### D5：隱藏姓名時不寫標題的姓名

所選球員改成「球員 1」當標題沒有意義，因此標題改為「個人戰績」，日期行只寫日期。最驚險的一場仍要列出隊伍，所選球員在那裡與其他人一樣編號。

### D6：姓名沿用統計表的規則

標題用統計表顯示的姓名（名單內取目前姓名），其他人取最後一場的快照。

## 文案

以下 key 都在 `matchmakerStats.playerRecap` 下；其餘沿用 `matchmakerHistory.recap`。

| key | zh-TW | en |
|---|---|---|
| `trigger` | 製作個人戰績圖 | Create a player recap |
| `title` | 個人戰績 | Player Recap |
| `playerLabel` | 球員 | Player |
| `playerPlaceholder` | 選擇球員 | Choose a player |
| `hiddenNotice` | 圖片不會出現所選球員的姓名，其他人會改為「球員 1」「球員 2」。 | The chosen player's name is left out, and other names are replaced with Player 1, Player 2, and so on. |
| `previewAlt` | 個人戰績圖片預覽：出場 {matches} 場、勝 {wins} 場、隊伍得分 {points} | Player recap image preview. Matches: {matches}, wins: {wins}, team points: {points} |
| `matchesLabel` | 出場 | Matches |
| `winsLabel` | 勝場 | Wins |
| `pointsLabel` | 隊伍得分 | Team points |
| `closestWin` | 贏得最驚險的一場 | Closest win |
| `topPartner` | 最常搭檔 | Top partner |

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 個人戰績 | player recap |

## 既有測試

今日戰報的單元測試與 E2E 零修改，作為抽出共用部分的 regression guard。

## Risks

- [Risk] 抽出共用部分時改到今日戰報 → Mitigation：既有測試逐字比對文字順序與尺寸，不修改即全過。
- [Risk] 圖片含搭檔與對手的姓名 → Mitigation：沿用分享前的提示與隱藏姓名。
