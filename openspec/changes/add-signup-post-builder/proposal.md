# Proposal: add-signup-post-builder

## Why

球團多半在 LINE 群組以接龍報名：每一次報名都會重貼整則訊息。主揪每次開團要重打一樣的內容，格式不一致時收回來的名單也不好整理。站內已經能「貼上接龍點名」，但前一步沒有幫忙。

LINE 群組手動接龍有現成的[教學](https://linemarketing.org/line-oa-tutorial/line-relay-sign-up-guide/)，也有[羽你速配](https://matchminton.tw/)、[揪一下](https://jo.tcsky.cc/)這類報名工具。這些頁面沒有公開流量，本案不預估效果。

## What Changes

- 新增公開頁 `/signup-post`（中英各一）：填標題、日期、時間、地點、費用、人數、程度、備註與主揪名字，即時產生接龍文字，可複製或分享。
- 內容只存在這台裝置；下次開啟時過期的日期會清空，其餘保留。
- 可附上規則速查表連結給第一次打的人，預設不加。
- 接龍點名對話框多一個前往本頁的連結；本頁下一步連到參賽者頁。

沒有 **BREAKING** 變更，不新增相依。

不做：線上報名、名額或候補計算、收款、提醒、LINE 機器人；把內容放進網址或傳到伺服器；修改接龍解析規則。

## Capabilities

### New Capabilities

- `signup-post`：開團文的格式、保存與頁面

### Modified Capabilities

- `player-roster`：ADDED「接龍點名對話框的開團文入口」
- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單加開團文產生器）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`lib/signup-post/{signup-post,storage}.ts`、`components/signup-post/SignupPostForm.tsx`、`app/[locale]/signup-post/{page,SignupPostClient}.tsx`
- **修改**：`components/matchmaker/RollCallDialog.tsx`（連結）、`i18n/{seo,page-metadata,client-namespaces}.ts`、`messages/{zh-TW,en}.json`（`signupPost` namespace、`players.rollCall.signupPostLink`）、`CLAUDE.md`
- **測試**：新增 5 個單元測試檔（16 個 it）、1 個 E2E 檔；修改 4 個既有測試檔（逐項列在 design）
- **不動**：後端、核心套件、`lib/matchmaker/roll-call.ts`、`package.json`
- **順序**：排在 `add-doubles-rotation-tables` 之後；規則速查表連結依賴 `add-rules-cheatsheet`
