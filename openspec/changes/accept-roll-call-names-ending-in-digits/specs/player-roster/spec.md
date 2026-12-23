## ADDED Requirements

### Requirement: 接龍姓名最後的數字

`parseRollCall` 取出的名字最後若有一或兩位數字（半形或全形），且緊接在字母或漢字之後，SHALL 視為姓名的一部分並原樣保留。數字在其他位置、超過兩位或與名字之間有空白時，SHALL 維持不像姓名的判定。編號與逐行兩種模式 MUST 使用同一條規則。

#### Scenario: 名字最後的一或兩位數字視為姓名

- **GIVEN** 編號接龍依序為 `Amy2`、`小明02`、`小華２`、`Bob3 +1`、`Amy Chen2`、`7號`、`小明2號`、`費用200`、`時間7-9`、`Amy 3.5`、`0912345678`，以及沒有編號的 `Amy2` 與 `費用200` 兩行
- **WHEN** 分別呼叫 `parseRollCall`
- **THEN** 編號接龍的姓名為前五個（`Bob3` 的同行者 1），其餘六行未採用，原因為 `rollCall.reasonNotName`；沒有編號時姓名只有 `Amy2`
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.test.ts`，it 名稱「名字最後緊接的一或兩位數字視為姓名，其他含數字的行仍略過」

#### Scenario: 名字帶數字的參賽者不再誤列為未到

- **GIVEN** 名單有出場中的 `Amy` 與 `Amy2`，接龍為 `1. Amy2` 與 `2. 小明2`
- **WHEN** 解析後呼叫 `previewRollCall`
- **THEN** 到場為 `Amy2`，未到為 `Amy`，新名字為 `小明2` 且預設勾選，沒有需要確認的項目
- **驗收**：`nextjs-pickball/lib/matchmaker/roll-call.preview.test.ts`，it 名稱「名字最後帶數字的參賽者列為到場，不與沒有數字的同名者混淆」
