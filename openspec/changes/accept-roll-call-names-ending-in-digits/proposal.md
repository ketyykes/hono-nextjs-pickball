# Proposal: accept-roll-call-names-ending-in-digits

## Why

球友常以數字區分同名的人，例如「小明2」「Amy2」。名單可以存這種名字，但接龍解析把任何含數字的行都當成說明文字而略過。結果是：名單上的「Amy2」明明寫在接龍上，仍被列為「未到」，依預設在確認後設為暫停出場；新名字則不會加入。開團文頁目前只能提醒大家「名字後面不要寫數字」。

## What Changes

- 接龍上的名字最後緊接一或兩位數字時，視為姓名的一部分。
- 數字在其他位置或超過兩位的行（多數時間、日期、費用、電話）照舊略過。
- 「不像姓名」的原因與開團文頁的兩處提醒改成新的規則。

沒有 **BREAKING** 變更，不改後端、比對規則與新名字的預設值。

不做：名字中間或前面的數字（「7號」）、名字後空一格的數字（「Amy 3.5」，可能是強度）。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `player-roster`：ADDED「接龍姓名最後的數字」；MODIFIED「接龍文字的解析」（「不是名字」的判定加上這個例外）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`lib/matchmaker/roll-call.ts`、`messages/{zh-TW,en}.json`（3 個 key 的文字）
- **測試**：`lib/matchmaker/roll-call.test.ts` 新增 1 個 it、`lib/matchmaker/roll-call.preview.test.ts` 新增 1 個 it
- **不動**：後端、核心套件、元件、`package.json`
