# Proposal: add-player-type-quiz

## Why

規則測驗的分數不一定讓人想貼，「你是哪一型」的結果則是可以自嘲、可以找搭檔比對的標籤，最適合帶進沒來過的人。每一型有自己的公開網址，朋友點開就能看，也能被搜尋。

依據（`~/pickball-e2e-resume/research/round-1.json`）：

- 「What Cake R U」（台灣，12 題、6 種結果）：上線一週內 60 萬人次流量，為媒體**轉述業者說法**，未經第三方查證（<https://www.gvm.com.tw/article/104334>）。
- 16personalities：每一型都有獨立的公開內容頁，頁面再導回測驗；Semrush **估算** 2026 年 11 月 2,032 萬次造訪（<https://semrush.com/website/16personalities.com/overview>）。
- SBTI（2026 年 4 月）：自嘲式標籤帶起轉貼，但也有題目被批評不當、作者事後道歉（<https://scoop.upworthy.com/this-sbti-test-asks-bizarre-questions-to-test-personalities>）。本 change 因此先訂好題材界線。

以上都是大型測驗的案例，不代表本站會有相同效果；上線後也沒有統計可以驗證（本 change 不加追蹤）。

## What Changes

- **測驗頁** `/quiz/type`、`/en/quiz/type`：8 題球場情境、每題 3 個選項，選了就到下一題，可回上一題。免登入，作答不儲存、不送出。
- **六種「廚房人格」**：匹克球場上有廚房（非截擊區），六型都是廚房角色：小火慢燉型、大火快炒型、甩餅師傅型、獨門醬汁型、洗碗機型、主廚型（The Slow Cooker、The Blowtorch、The Pizza Tosser、The Secret Sauce、The Dishwasher、The Head Chef）。
- **結果頁** `/quiz/type/<代號>`，兩語系共 12 頁全部預產：打法特徵、強項、可加強處、最佳搭檔、指南對應段落、「我也要測」。網址只含型別代號，不含作答內容。
- **分享**：支援系統分享時用系統分享，否則複製文字與網址。
- **計分**：純函式，權重平衡。窮舉 6,561 種作答，六型占 15.3%～17.8%；同分由最後一題往前比。
- **入口**：`/quiz` 標題下方、每日挑戰連結之後加一個連結；不改 navbar。
- 每一頁都標明純屬趣味，不是實力評分。新增 100 個翻譯 key，兩語系同 key。不新增相依；沒有 **BREAKING** 變更。

不做：每型專屬預覽圖（用全站共用圖）；雙打默契配對；統計或「多少人和你同型」；帶入對戰分配名單或強度；以年齡、體型、性別、初學者開玩笑；宣稱有研究依據。

## Capabilities

### New Capabilities

- `player-type-quiz`：球友類型測驗的計分、作答流程、結果頁、分享與公開範圍。

### Modified Capabilities

- `quiz`：ADDED「測驗頁提供前往球友類型測驗的入口」。
- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單加入本功能的頁面）與「client 元件只收到所需的 namespace」（`quiz` 範圍的傳入位置改寫為 `app/[locale]/quiz/` 下的每個 `page.tsx`；兩個新頁也傳這個範圍，改寫後日後再加頁面不必再改）。兩條都以 `add-daily-quiz-challenge` 的 delta 為底；`add-error-pages-and-landmarks` 排在本 change 之後，也會改後者，要以本 change 的 delta 為底。

主要網址、網站地圖的規定由 `add-share-preview-and-search-metadata` 新增，內容不因頁數改變而矛盾，所以不修改；網站地圖由 20 個網址變為 34 個。`CLIENT_NAMESPACES`、hooks 歸屬清單、寫死漢字允許清單都不變（design D3）。

## Impact

路徑皆在 `nextjs-pickball/` 下。

- **產品程式碼**
  - 新增 `lib/quiz/player-type.ts`、`components/quiz/PlayerTypeQuiz.tsx`、`components/quiz/PlayerTypeActions.tsx`、`app/[locale]/quiz/type/page.tsx`、`app/[locale]/quiz/type/[slug]/page.tsx`
  - 修改 `app/[locale]/quiz/page.tsx`、`i18n/page-metadata.ts`、`i18n/seo.ts`、`messages/zh-TW.json`、`messages/en.json`
- **測試**
  - 新增單元測試 6 檔、22 個 it（含審查後 2 個）；新增 E2E 2 檔
  - 修改既有測試的清單與範圍見 design「授權修改的既有測試」
- **文件**：`nextjs-pickball/CLAUDE.md` 補一條；封存時追加術語表，含「Kitchen 全稱規則」的例外。
- **不動**：題庫、每日挑戰、後端、核心套件、資料庫、部署設定、`package.json`。
- **相依**：排在本批其他七個 change 之後，直接使用其中三個的成果：`improve-quiz-answer-feedback-a11y`（進度條名稱 `quiz.progressBarLabel`）、`add-next-step-and-live-share-entry`（`lib/share/share-text.ts`）、`add-share-preview-and-search-metadata`（公開頁清單與主要網址）。
- **已知限制**：好不好笑無法用測試判斷，文案定稿於 design，請使用者在推送前看過；所有連結共用同一張預覽圖。
