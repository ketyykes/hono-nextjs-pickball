# Overview: expand-quiz-question-bank

## Scope

題庫增加 15 題球場上的情境判斷題，並平衡是非題的答案。

**Size**: small — 只有題庫資料與測試
**Frontend involved**: yes — 只有資料
**DB schema touched**: no
**Data migration**: no
**Cross-component flow**: no

---

## What Changes

- 每日挑戰從 5 天輪完一次變成 8 天
- 隨堂測驗重複的題目變少，也不能靠一路按「正確」拿高分

---

## Architecture

```
data/quiz/questions{,.en}.ts (25 -> 40) -> getQuestionBank(locale) -> useQuiz / getDailyQuestions
```
