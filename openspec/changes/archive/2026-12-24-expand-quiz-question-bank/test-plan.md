# Test Plan: expand-quiz-question-bank

> 路徑皆在 `nextjs-pickball/` 下。3 個 it 皆為真紅燈。

## quiz

### Requirement: 題庫資料結構

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 題庫至少提供 40 題 | 題庫提供足夠題目且 id 唯一 | 長度至少 40 | 題數決定重複的頻率 | unit |
| 是非題答案為正確的佔四成到六成 | 是非題的答案不偏向一邊 | `true` 的比例 | 一路按「正確」不應拿高分 | unit |

### Requirement: 情境判斷題的答案與規則書一致

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 情境判斷題的正解與兩版規則書一致 | 情境判斷題的正解與規則 | 兩語系 15 題的正解逐題寫死 | 規則網站的答案錯了會傷害可信度 | unit |

## 既有測試涵蓋（regression guard）

- 逐題結構一致、英文不含中日韓字元、錨點存在且一致：`questions.en.test.ts`、`guide-anchors.test.ts`
- 每日挑戰中英同題：`lib/quiz/daily/challenge.test.ts`
- 作答流程與水平捲動：既有 E2E

## Coverage gaps

- 解說文字是否易懂、規則是否過時無法以測試驗證，由審查逐題對照規則書
