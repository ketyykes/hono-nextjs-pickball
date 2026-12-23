# Proposal: add-daily-quiz-challenge

## Why

`/quiz` 每次隨機抽 10 題，兩個人的分數無法比較，做完也沒有明天再來的理由。全站同一天同一組題目、不洩漏題目的純文字成績、連續天數，是本批研究中證據最充分的回訪與轉傳做法，而且只靠題庫與瀏覽器儲存就能完成，不需要後端。

依據（`~/pickball-e2e-resume/research/round-1.json`）：

- Wordle：玩家數 2021-11-01 為 90 人、2022-01-02 超過 30 萬人；2022-01-01～01-13 有 120 萬則成績貼上 Twitter（Wikipedia 彙整，<https://en.wikipedia.org/wiki/Wordle>）。
- Krillion：每天所有人同樣 7 題，免登入即可玩；作者**自述**每日活躍 600 萬人，未經獨立驗證（<https://www.euronews.com/2026/12/05/krillion-whos-playing-the-online-trivia-game-thats-blowing-up-the-internet>）。

以上是大型遊戲的案例，不代表本站會有相同效果；上線後也沒有統計可以驗證（本 change 不加追蹤）。

## What Changes

- **每日規則挑戰頁** `/quiz/daily`、`/en/quiz/daily`：以台北時間的日期決定挑戰編號與 5 題，全站同一天的題目、題序與選項順序都相同，中英兩語系也相同。25 題每 5 天輪完一次，同一輪內不重複。
- **只算第一次**：選完第 5 題就記錄當天結果；當天再進來直接顯示成績、錯題回顧與看規則連結，不再出題。作答中跨過午夜，仍算開始的那一天。
- **連續天數**：完成當天挑戰就累積，與分數無關；顯示目前與最佳連續天數。紀錄只存在這台裝置的瀏覽器，頁面會說明。儲存不可用時仍可作答，只是不保存。
- **分享成績**：例如「匹克球每日挑戰 #42　4/5　連續 7 天」、方格「■■□■■」與網址，不含題目。支援系統分享時用系統分享，否則複製。
- **測驗頁入口**：`/quiz` 標題下方加一個連結。既有的隨機 10 題行為不變，作為練習。
- 新增翻譯 key 在 `quiz.daily`（兩語系同 key）。不新增相依；沒有 **BREAKING** 變更。

不做：排行榜、答對率或任何後端彙總；與登入帳號同步；補玩舊題、推播、電子報；擴充題庫；彩色方塊等 emoji。

## Capabilities

### New Capabilities

- `daily-quiz`：每日挑戰的換日與出題規則、頁面、作答紀錄與連續天數、成績分享。

### Modified Capabilities

- `quiz`：ADDED「測驗頁提供前往每日挑戰的入口」「`useQuiz` 可由呼叫端提供出題函式」。既有的抽題與洗牌規定不變。
- `i18n`：MODIFIED「英文版各路由不含中日韓字元」（路由清單加入每日挑戰）與「client 元件只收到所需的 namespace」（`quiz` 範圍多一個傳入位置，範圍與成員不變）。主要網址與網站地圖的規定由 `add-share-preview-and-search-metadata` 新增，內容不隨頁數改變，所以不修改；每日挑戰列入公開頁由 `daily-quiz` 規範，網站地圖因此由 18 個網址變為 20 個。

`CLIENT_NAMESPACES`、hooks 歸屬清單與寫死漢字允許清單都不變（design D6）。

## Impact

路徑皆在 `nextjs-pickball/` 下。

- **產品程式碼**
  - 新增 `lib/quiz/shuffle.ts`、`lib/quiz/daily/challenge.ts`、`lib/quiz/daily/record.ts`、`lib/quiz/daily/storage.ts`、`components/quiz/DailyChallenge.tsx`、`components/quiz/DailyResultSummary.tsx`、`app/[locale]/quiz/daily/page.tsx`、`app/[locale]/quiz/daily/DailyQuizClient.tsx`
  - 修改 `hooks/useQuiz.ts`、`components/quiz/QuizShell.tsx`、`components/quiz/ResultScreen.tsx`、`app/[locale]/quiz/page.tsx`、`i18n/page-metadata.ts`、`messages/zh-TW.json`、`messages/en.json`、`i18n/seo.ts`
- **測試**
  - 新增單元測試 8 檔、27 個 it；新增 E2E 2 檔
  - 修改既有測試的清單與範圍見 design「授權修改的既有測試」
- **文件**：`nextjs-pickball/CLAUDE.md` 補路由與出題規則；合併時追加術語表。
- **不動**：題庫內容、後端、核心套件、資料庫、部署設定、`package.json`。
- **相依**：排在 `improve-quiz-answer-feedback-a11y`（題目卡、焦點）、`add-next-step-and-live-share-entry`（分享 helper、結果頁連結）、`add-share-preview-and-search-metadata`（主要網址、網站地圖）之後實作。
- **已知限制**：題庫只有 25 題，常客幾輪後就會記住答案，長期要靠擴充題庫；改裝置時間可以重玩，因為沒有排行榜，可接受。
