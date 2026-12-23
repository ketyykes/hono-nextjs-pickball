# Proposal: add-live-board-my-status

## Why

主持人把看板連結貼到群組後，每位球友每一輪都要從所有場地裡找自己的名字。人多、場地多時要捲好幾個畫面，也容易漏看自己在休息。

由一人建立、整群人打開並在上面找到自己，是調整さん這類工具的用法（[官網](https://chouseisan.com/)自述 2023 年 3 月單月使用者突破 500 萬人）。「找得到自己的人更常回來看」是推論，沒有數據佐證，不預估流量。

## What Changes

- 看板有本輪內容時，最上方多一個「你是哪一位？」選單，列出看板上的名字。
- 選好後顯示一句結論：在哪個場地、搭檔與對手是誰，或這輪休息；下面一行是下一輪預估。
- 場地、休息名單與下一輪預估中，自己的名字加上外框與「（你）」。
- 名字只記在這台裝置，下次打開看板不必重選；看板更新時結論跟著更新。
- 同名分不出是誰、或名字已不在看板上時，直接說明原因，不猜。

沒有 **BREAKING** 變更，不新增相依，不改後端與公開欄位。

不做：推播、震動、聲音或叫號；預計上場時間；強度或休息次數；一鍵複製球友姓名（未獲使用者同意）；看板輪詢間隔調整。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `live-board`：ADDED「看板頁的個人狀態」「看板頁以名字對應本人」

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`lib/live-board/my-status.ts`、`lib/live-board/my-name-storage.ts`、`components/live-board/MyStatusPanel.tsx`
- **修改**：`components/live-board/LiveBoardView.tsx`、`messages/{zh-TW,en}.json`（`liveBoard.my` 14 個 key）、`CLAUDE.md`
- **測試**：新增 3 個單元測試檔（13 個 it）；`tests/e2e/user-data/live-board.spec.ts` 加 1 個 test；既有測試不修改
- **不動**：後端、核心套件、公開看板的欄位、`i18n/client-namespaces.ts`（`liveBoard` 已登記）、`package.json`
- **順序**：排在 `add-rules-cheatsheet` 之後
