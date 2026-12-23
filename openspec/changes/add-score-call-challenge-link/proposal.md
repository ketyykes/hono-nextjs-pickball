# Proposal: add-score-call-challenge-link

## Why

打字練習站 [Monkeytype](https://www.semrush.com/website/monkeytype.com/overview/) 開頁就能反覆練，Semrush 估計 2025 年 12 月約 1,516 萬次造訪、平均停留近 12 分鐘。本站的報分練習也是這種短回合，但每個人的題目都不同，「我答對 8 題，換你」其實沒辦法比：題目難度不一樣。

## What Changes

- 分享成績的連結帶上這一輪的題目與題數。朋友打開後做同一組題目，結束時看到贏、平手或差幾題。
- 接受挑戰後可以把自己的成績再傳下去。

沒有 **BREAKING** 變更：不帶挑戰資料的網址照舊。不新增相依，不改後端，不蒐集資料。

不做：60 秒限時（報分要想清楚，不鼓勵搶快）；排行榜；防止改分數（題數寫在網址裡）；顯示對方名字。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `score-call-drill`：ADDED「報分練習的同題挑戰」；MODIFIED「報分練習的成績分享」（連結與文字）、「報分練習的作答與回饋」與「報分練習的成績與最佳紀錄」（驗收用的種子與按鍵，行為不變）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **新增**：`lib/quiz/score-call/challenge.ts`
- **修改**：`lib/quiz/score-call/session.ts`、`lib/quiz/shuffle.ts`、`lib/quiz/daily/challenge.ts`（固定種子的亂數移到 `shuffle.ts` 共用）、`components/quiz/{ScoreCallDrill,ScoreCallResult}.tsx`、`messages/{zh-TW,en}.json`（`quiz.scoreCall`）、`CLAUDE.md`
- **測試**：新增 3 個單元測試檔；`ScoreCallDrill.test.tsx` 只換寫死的題目答案（出題方式改變），`ScoreCallResult.test.tsx` 換分享內容；`tests/e2e/specs/score-call.spec.ts` 換分享內容並新增 1 個 test
- **不動**：後端、核心套件、出題規則（`question.ts`）、`package.json`
