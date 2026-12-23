# Proposal: add-round-text-share

## Why

免登入的主揪目前只能把本輪對戰匯出成 JPG 或列印，沒有可以直接貼進聊天群組的文字；即時看板連結要登入才有。純文字每一輪都能送出一次，末行帶對戰分配的網址，讓整群球友看到這個工具。

依據（`~/pickball-e2e-resume/research/round-2.json`）：

- 日本雙打亂數表 App 的使用者評論提到，文字分享的版面會亂（單一 App 的使用者評論；<https://app-liv.jp/4791813/>）。所以本 change 一場一行，不以空格對齊。
- 匹皮哥的上架說明以 LINE 群組為開局場景（2026-10-20 上架，使用人數查不到；<https://apps.apple.com/tw/app/id6821846385>）。
- 푸망 的分享次數：系統分享 9,793 次，Kakao 專用鈕 859 次（業者**自述**；<https://newneek.co/@goldenax/article/39568>）。所以只放系統分享，不做 LINE 專用按鈕。

以上是其他服務的案例，不代表本站會有相同效果；轉換率沒有數據，本 change 不加追蹤，上線後也沒有統計可以驗證。

## What Changes

- **第三個匯出入口**：對戰頁「匯出 JPG」「列印 PDF」之後新增「分享對戰文字」。沒有回合時停用，沿用既有說明。訪客與登入者相同。
- **文字內容**：標題（App 名稱、回合序號、單打或雙打）、每個場地一行（兩隊姓名，已完成者附比分）、休息名單，末行為正式站 `/matchmaker`（英文為 `/en/matchmaker`）的網址。
- **送出方式**：以既有的 `lib/share/share-text.ts` 開啟系統分享；不支援或失敗時改為複製，並以 `role="status"` 告知；使用者取消不顯示訊息。
- 新增翻譯 key 在 `matchmakerExport`（兩語系同 key）。不新增相依；沒有 **BREAKING** 變更。

不做：自動附上即時看板連結（拿到連結就能看看板，須由主揪在分享對話框自行送出）；輸出強度分數、性別、休息次數；LINE 專用按鈕、報名、候補、收款、推播；另設「複製」按鈕（取捨見 design Risks）；改動 JPG 與列印的內容。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `visual-export`：
  - ADDED「本輪對戰的分享文字內容」「本輪對戰文字的分享與結果」
  - MODIFIED「對戰頁的匯出入口與可用狀態」（兩個入口改為三個）、「匯出為純前端唯讀操作」（文字由使用者自行交給系統分享或剪貼簿，本站仍不送出資料）、「匯出入口的可用性與無障礙」（兩個入口改為三個）

「英文語系的匯出圖、列印版與匯出入口」不修改：它規範的是 JPG 與列印兩顆按鈕的英文，仍然成立；文字分享的英文由新增的 Requirement 規範。`match-stage` 與 `i18n` 不需要 delta，`matchmakerExport` 已登記在 `CLIENT_NAMESPACES.matchmaker`。

## Impact

路徑皆在 `nextjs-pickball/` 下。

- **產品程式碼**
  - 新增 `lib/matchmaker/round-text.ts`、`components/matchmaker/round-text-labels.ts`
  - 修改 `components/matchmaker/ExportActions.tsx`、`app/[locale]/matchmaker/page.tsx`、`messages/zh-TW.json`、`messages/en.json`
- **測試**
  - 新增單元測試 4 檔、18 個 it：`lib/matchmaker/round-text.test.ts`、`components/matchmaker/round-text-labels.test.ts`、`components/matchmaker/ExportActions.share.test.tsx`、`app/[locale]/matchmaker/page.round-text.test.tsx`
  - 修改 E2E 2 檔：`tests/e2e/specs/visual-export.spec.ts`（新增 2 個 test、補強 2 個）、`tests/e2e/i18n/matchmaker-data.spec.ts`（新增 1 個 test、補強 1 個）。既有單元測試不修改
- **文件**：`CLAUDE.md` 對戰頁一節；封存時追加術語表
- **相依的 change**：`add-next-step-and-live-share-entry`（`lib/share/share-text.ts`）、`add-share-preview-and-search-metadata`（`lib/site-origin.ts`、`i18n/seo.ts` 的 `absoluteUrlFor`）。與 `add-session-recap-image`（整場的圖片）不重疊
- 不碰後端、資料庫、核心套件與部署設定
