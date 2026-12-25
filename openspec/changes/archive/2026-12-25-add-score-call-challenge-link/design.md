# Design: add-score-call-challenge-link

## Context

- 題目由 `createQuestion(stage, random)` 產生，題號對應的難度固定，與對錯無關。目前 `random` 是 `Math.random`。
- 練習以 `ssr: false` 載入，可直接讀 `window.location`。

## Goals

- 兩個人比的是同一組題目。

## Non-Goals

見 proposal「不做」。

## Decisions

### D1：每一題各用「種子＋題號」產生亂數

整輪共用一串亂數時，先做練習題、React 開發模式重複執行初始化，都會讓後面的題目錯開。每題各自起算就沒有順序問題。練習題不計分，繼續用一般亂數。

### D2：放在網址的 `#` 之後

不送到伺服器，頁面維持靜態，主要網址不受影響；切換語系時會保留。即時看板的分享碼也用同樣做法。

### D3：再試一次就離開挑戰

同一組題目做第二次等於背答案，比較沒有意義。用 `history.replaceState` 移除片段，重新整理才不會又回到挑戰。挑戰途中或結束後重新整理、切換語系，會從第一題重做同一組題目：途中本來就該留在同一個挑戰，結束後重做則刻意接受。

### D4：每次都附種子，不另外做「挑戰」按鈕

成績頁已有分享按鈕，多一顆只會讓人選。

### D5：出題規則改了，舊連結的題目會變

連結只帶種子。雙方各在改版前後作答時題目可能不同，影響小，不做版本號；在 `CLAUDE.md` 註明。

## 文案

以下 key 都在 `quiz.scoreCall` 下；`shareText` 為修改，其餘新增。

| key | zh-TW | en |
|---|---|---|
| `shareText` | 匹克球報分練習，我這一輪答對 {count} 題。同一組題目，換你報報看： | Pickleball score-calling practice: I got {count} right this round. Same questions, your turn: |
| `challengeNotice` | 收到同題挑戰：對方答對 {count} 題，你這一輪的計分題和對方一樣。 | Same-question challenge: they got {count} right. Your counted questions are the same as theirs. |
| `challengeWon` | 你贏了，比對方多答對 {count} 題。 | You win by {count}. |
| `challengeTied` | 平手，你們都答對 {count} 題。 | It's a tie: {count} each. |
| `challengeLost` | 對方答對 {target} 題，比你多 {count} 題。 | They got {target} right, {count} more than you. |

### D6：同頁改開挑戰時補上歷史紀錄狀態

使用者自己改變網址片段時，瀏覽器新增的歷史紀錄沒有 Next.js 的狀態；Next.js 16.2.9 按上一頁遇到這種紀錄會直接忽略，網址變了畫面不變。所以接受挑戰時以 `history.replaceState` 寫回目前網址，讓 Next.js 補上狀態。

## 新增翻譯用語（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）

| 中文 | English |
|---|---|
| 同題挑戰 | same-question challenge |

### 審查處置（2026-12-24）

critical 0、warning 3、suggestion 5，全部處理：

- 主 spec 兩個 Scenario 的種子與按鍵改列 MODIFIED。
- 補上歷史紀錄狀態（D6），E2E 加上一頁的檢查。
- 補上第一次使用、練習途中改開挑戰、保留查詢字串的測試。
- 挑戰提示在開頭併入標題說明；題數放寬為四位數；重新整理的行為寫進 D3；刪除過時註解。
- 審查者以 4,000 個種子確認正解位置與輸贏分布平均，20 萬個種子的轉換零錯誤。

## Risks

- [Risk] 有人改網址上的題數 → Mitigation：只是朋友間比較，畫面不宣稱成績經過驗證。
- [Risk] 聊天軟體把 `#` 之後截掉 → Mitigation：片段只含英數字、`=` 與 `-`；被截掉時就是一般練習。
