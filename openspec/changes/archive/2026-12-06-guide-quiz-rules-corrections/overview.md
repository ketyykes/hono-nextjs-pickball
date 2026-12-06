# Overview: guide-quiz-rules-corrections

## Scope

把首頁指南九處、測驗題庫七題與 2026 USA Pickleball Official Rulebook 不符的敘述改正，中英文同步修改；每一處都先寫「新說法存在、舊說法不存在」的失敗測試再改內容。這是使用者 2026-12-06 授權修改中文內容的勘誤 change（runbook R1），排在 L8 之後、L9 開放英文入口之前。

**Size**: medium — 影響 2 個 capability（`quiz`、`pickleball-guide-page`），tasks 15 項（含 verify 第 1 輪新增的 4.8），無新依賴、無架構變更。
**Frontend involved**: yes — 首頁與測驗頁的可見文字改變（版面與互動不變），附 UI Mockups。
**DB schema touched**: no — 只改靜態資料模組與翻譯檔，不碰 D1、LocalStorage 與 API。
**Data migration**: no — 題庫與指南是原始碼內的靜態資料，沒有使用者資料要轉換。
**Cross-component flow**: no — 資料流與 L7、L8 相同（server 依語系選資料、元件渲染），沒有新增流程。

---

## What Changes

- 測驗題庫七題：`serve-05`、`serve-01`、`serve-02`、`score-01`、`score-04`、`foul-04` 中英同步改寫，`score-03` 只改中文；正解索引與真假一律不變
- 指南：`guide` namespace 八個 key（`serve.p3` 只改中文）、`brands` 的 JOOLA 產地
- 新增兩支內容守門測試：`data/quiz/questions.rules.test.ts`、`messages/guide-rules.test.ts`
- 中文首頁快照在指南 GREEN commit 內更新，差異以 python 替換比對證明只含勘誤文字
- delta：MODIFIED 三條「中文內容不變」的句子加上勘誤例外；ADDED 兩條「規則敘述與 2026 規則書一致」

下圖對照勘誤前後，同一份內容在兩個語系的狀態。

```
=== Before ===
            zh (questions.ts / zh-TW.json)    en (questions.en.ts / en.json)
serve-05    Fault, side out           (x)     Fault, loss of serve   (half)
score-01    receiver only earns serve (x)     at most earns serve    (half)
starter.tip indoor holes smaller      (x)     indoor holes smaller   (x)
JOOLA       Germany                   (?)     Germany                (?)
            -> zh and en disagree; both disagree with the rulebook

=== After ===
            zh                                en
serve-05    Fault, loss of serve: singles     same, server 1 / server 2
            side out; doubles S1 -> S2
score-01    no point; singles / S1 / S2       same
starter.tip indoor holes larger               same
JOOLA       USA (from German TT brand)        same
            -> both match the 2026 rulebook; ids and answers unchanged
```

---

## UI Mockups

以 `/quiz` 的 `serve-05` 揭曉解說與首頁「入門套組」提示卡為例；版面、按鈕、互動完全不變，只有文字不同（英文頁同理）。

```
=== State 1: /quiz serve-05 revealed (before) ===
┌──────────────────────────────────────────────┐
│ Q: serve lands on the Kitchen line?          │
│ [Fault, side out             ] <- correct    │ <- zh option 0 (wrong)
│ [In, play continues          ]               │
│ Explanation: ... fault, side out.            │ <- wrong for doubles S1
└──────────────────────────────────────────────┘
              │
              │ content corrected (same index 0)
              ▼
=== State 2: /quiz serve-05 revealed (after) ===
┌──────────────────────────────────────────────┐
│ Q: serve lands on the Kitchen line?          │
│ [Fault, loss of serve        ] <- correct    │ <- zh option 0 fixed
│ [In, play continues          ]               │
│ Explanation: server loses the serve;         │
│ singles: side out; doubles: S1 -> S2,        │
│ only S2's fault is a side out.               │
└──────────────────────────────────────────────┘


=== State 3: home #starter tip card (before) ===
┌──────────────────────────────────────────────┐
│ What to look for                             │
│ ... indoor balls: smaller holes;             │ <- reversed
│     outdoor balls: larger holes ...          │
└──────────────────────────────────────────────┘
              │
              │ content corrected
              ▼
=== State 4: home #starter tip card (after) ===
┌──────────────────────────────────────────────┐
│ What to look for                             │
│ ... indoor balls: larger holes, lighter;     │
│     outdoor balls: smaller, more holes,      │
│     harder shell ...                         │
└──────────────────────────────────────────────┘
```

---

## Architecture

內容的來源與守門測試的對應關係；箭頭為「被誰讀取」。產品程式碼的資料流不變，只有資料內容改變。

```
 2026 USAP Rulebook + official sources (design: verification basis)
                         │ final text (verbatim)
          ┌──────────────┴───────────────┐
          ▼                              ▼
 data/quiz/questions.ts          messages/zh-TW.json guide.*
 data/quiz/questions.en.ts       messages/en.json    guide.*
          │                      data/guide/brands{,.en}.ts
          │                              │
   ┌──────┴────────┐              ┌──────┴─────────────────┐
   ▼               ▼              ▼                        ▼
 questions      questions.en   guide-rules.test.ts     page.zh-text
 .rules.test    .test (parity) (new, 9 its)            snapshot (update
 (new, 9 its)   (unchanged)                            in GREEN only)
   │                              │
   ▼                              ▼
 /quiz, /en/quiz (via getQuestionBank)   /, /en (via t.rich, getGuideData)
```
