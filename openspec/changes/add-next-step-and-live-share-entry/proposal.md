# Proposal: add-next-step-and-live-share-entry

## Why

讀完指南、看完互動體驗、做完測驗的訪客，頁面終點沒有通往工具頁的連結，只能自己回頭找導覽列。即時看板是主揪傳給整群球友的公開頁，看的人最可能是下一個開場的主揪，但看板內容本身沒有開場入口，只有頁首導覽列的「對戰分配」，看的人不容易聯想到自己也能開場。主揪在手機上分享看板時，也只能先複製連結再切換到聊天軟體。

參考做法：Reclub 的俱樂部公開頁不登入也看得到活動（<https://reclub.co/clubs/@pickleballacesquad>），Score7 的每場賽事有公開頁與分享連結（<https://www.score7.io/>）。「觀眾看到公開頁後自己變成主揪」是研究的推論，沒有直接數據；本站也沒有點擊統計，上線後無法量測成效。

## What Changes

- **首頁結語**：三張文字卡之後加三個連結「做規則測驗」「開計分板」「安排球聚對戰」。
- **測驗結果頁**：加「開計分板打一場」連結，排在「回到指南」之前。
- **互動體驗結尾**：「回到完整指南」旁加「測驗看看學會多少」連結；既有按鈕的外觀與返回過場不變。
- **即時看板**：有內容（含暫時無法更新）與連結失效兩種畫面的底部加「我也要安排球聚對戰」，連到 `/matchmaker`；載入中不顯示。
- **分享對話框**：瀏覽器支援系統分享時多一顆「分享」按鈕，旁邊附公開範圍提醒；複製與 QR code 不變。使用者取消不顯示錯誤，系統分享失敗時改為複製連結。對話框內容超出視窗時可在框內捲動，標題與關閉鈕固定不動（原本沒有高度上限，多一列後在小型手機會被裁掉）。
- **共用 helper**：新增 `nextjs-pickball/lib/share/share-text.ts`，回傳 `shared`／`copied`／`cancelled`／`failed`，之後的每日挑戰可直接使用。
- 不新增相依；沒有 **BREAKING** 變更。

不做：改看板的公開欄位、分享碼位置、到期時間或 noindex；追蹤參數與點擊統計；賽後公開戰報頁；navbar；頁尾連結。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `pickleball-guide-page`：ADDED「結語的下一步入口」；MODIFIED「首頁的英文語系呈現」（「中文首頁逐字不變」的例外加上這三個入口）
- `quiz`：ADDED「結果頁的開計分板入口」
- `tour-experience`：ADDED「結尾的測驗入口」；MODIFIED「互動體驗的英文語系呈現」（「中文逐字不變」的例外加上測驗入口）
- `live-board`：ADDED「看板頁的開場入口」；MODIFIED「看板頁的唯讀呈現」（原文寫 `unavailable` 時「只顯示」連結無法使用）
- `match-stage`：ADDED「分享對話框的系統分享按鈕」

`i18n` 不需 delta：文案都放在各頁既有的 namespace，`CLIENT_NAMESPACES` 不變。

## Impact

以下路徑除另註明外皆在 `nextjs-pickball/` 下。

- **產品程式碼**：新增 `lib/share/share-text.ts`；修改 `components/guide/Conclusion.tsx`、`components/quiz/ResultScreen.tsx`、`components/tour/stages/ClosingStage.tsx`、`components/live-board/LiveBoardView.tsx`、`components/matchmaker/LiveShareSection.tsx`、`messages/zh-TW.json`、`messages/en.json`
- **測試**（新增 8 檔）：`lib/share/share-text.test.ts`、`components/matchmaker/LiveShareSection.share.test.tsx`、`components/guide/Conclusion.next-step.test.tsx`、`components/quiz/ResultScreen.next-step.test.tsx`、`components/tour/stages/ClosingStage.test.tsx`、`components/live-board/LiveBoardView.next-step.test.tsx`、`tests/e2e/specs/next-step.spec.ts`、`tests/e2e/i18n/next-step.spec.ts`；兩個 `next-step.spec.ts` 共用的 helper `tests/e2e/helpers/next-step.ts`
- **既有測試**（授權修改 5 檔，逐行列在 design）：兩份中文文字快照、`tests/e2e/specs/scoreboard.spec.ts`、`tests/e2e/specs/quiz.spec.ts`、`tests/e2e/user-data/live-board.spec.ts`
- **文件**：`CLAUDE.md`（`lib/` 目錄約定加一項）；合併後術語表 `docs/i18n-runbook-l1-l9.md` 追加
- **不動**：後端、核心套件、資料庫、`i18n/**`、`app/**` 的頁面檔、`package.json`、部署設定
- **順序**：在 `trim-font-css-and-cache-static-assets`、`improve-quiz-answer-feedback-a11y`、`show-hero-before-hydration` 封存之後開工；`improve-quiz-answer-feedback-a11y` 也改 `ResultScreen.tsx`，以合併後的版本為底
