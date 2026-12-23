# Proposal: add-live-board-venue-display

## Why

球聚現場常有人問「現在輪到誰、我在哪個場地」。即時看板已經能回答，但版面是手機單欄，放在場邊的電視或平板上站遠了看不清楚，也沒有 QR code，還沒拿到連結的人得去問主揪。

第 4 輪研究（2026-12-23）查到的五個同類工具都提供場邊螢幕看板或場地掃碼，包括 [CourtConnect](https://courtconnectph.com/) 的觀眾頁顯示同一個 QR code、[PaddleBlitz](https://www.paddleblitz.com/host)、[PickleLobby](https://www.picklelobby.app/)、[The Open Kitchen](https://theopenkitchen.app/)、[pickleballop.app](https://pickleballop.app/blog/pickleball-open-play-app)。這些是功能介紹，沒有公布成效，因此不預估使用量。

## What Changes

- 看板頁在寬 768px 以上提供「大螢幕模式」：以大字多欄顯示各場地的對戰與比分、本輪休息、下一輪優先（或可能）上場的人，角落固定顯示目前看板的 QR code。
- 瀏覽器支援時切換為全螢幕，並盡力讓螢幕不休眠；不支援時只換版面。
- 進入的按鈕旁與主揪的分享說明，都寫明 QR code 會讓現場的人拿到連結。

沒有 **BREAKING** 變更，不新增相依，不改後端、公開欄位、更新頻率與連結效期。

不做：語音叫號、贊助商標誌、主題切換、進行中的即時比分、一鍵複製姓名。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `live-board`：ADDED「看板的大螢幕模式」「大螢幕模式的進入與離開」「大螢幕模式的版面」
- `match-stage`：MODIFIED「分享即時看板依語系呈現」（公開範圍說明加上大螢幕模式的 QR code）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`components/live-board/LiveBoardDisplay.tsx`、`lib/live-board/display-layout.ts`
- **修改**：`components/live-board/LiveBoardView.tsx`（放入按鈕）、`components/matchmaker/{LiveShareQr,LiveShareSection}.tsx`（QR code 的標籤改由呼叫端傳入）、`messages/{zh-TW,en}.json`（`liveBoard.display` 7 個 key、修改 `matchStage.liveShare.privacyBody`）、`CLAUDE.md`
- **測試**：新增 2 個單元測試檔、1 個 E2E 檔；`LiveShareSection.en.test.tsx` 加 1 個 it
- **不動**：後端、核心套件、`i18n/client-namespaces.ts`、`package.json`
