# Proposal: expand-quiz-question-bank

## Why

題庫只有 25 題：每日挑戰五天就輪完一次，隨堂測驗每次抽 10 題，玩第三次就會大量重複。11 題是非題中有 9 題答案是「正確」，一路按「正確」就能答對八成。現有題目多半考尺寸與名詞，很少考球場上真的會遇到的判斷。

可參考的題庫：USA Pickleball 的球員規則測驗有 50 題，歐洲匹克球聯盟的裁判測驗從 100 題以上抽題；大量免費練習題是駕照筆試類網站的主要內容（第三方估計每月數十萬到數百萬次造訪，不代表本站會有相同效果）。

每日挑戰還沒有上線，現在增加題目不會改變任何人已作答的題目。

## What Changes

- 題庫由 25 題增為 40 題，新增 15 題情境判斷題，中英文同步。
- 是非題的答案不再偏向「正確」（9／11 → 10／18）。
- 新題的答案同時符合 2026 與 2027 年版 USA Pickleball 規則書。

沒有 **BREAKING** 變更。不改抽題、計分、每日挑戰的演算法與介面。

不做：改寫既有 25 題；題目分類或難度選擇；結果頁直接連到爭議頁的單一條目；與「沒有報分就發球」有關的題目（站上說法由下一個 change `adopt-2027-rulebook` 更新）。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `quiz`：MODIFIED「題庫資料結構」（至少 40 題、是非題答案比例）、「題庫依語系分為資料模組」（允許新增題目）、「每題標記對應的指南段落」（新題的對應）與「`/quiz` 之 metadata」（描述不再寫題數）；ADDED「情境判斷題的答案與規則書一致」

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`data/quiz/questions.ts`、`data/quiz/questions.en.ts`（各新增 15 題，既有題目不動）、`messages/{zh-TW,en}.json`（`quiz.metaDescription` 拿掉題數）
- **測試**：`data/quiz/questions.test.ts`（題數門檻改為 40、新增 1 個 it）、`data/quiz/questions.rules.test.ts`（新增 1 個 it）、`data/quiz/guide-anchors.test.ts`（對應表加 15 筆）、`components/quiz/DailyChallenge.test.tsx`（不再假設當天第 1 題的題型）、`app/[locale]/metadata.test.ts`（描述）
- **不動**：後端、核心套件、元件、`package.json`
