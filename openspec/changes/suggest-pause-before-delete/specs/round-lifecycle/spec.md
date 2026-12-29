## ADDED Requirements

### Requirement: 球員已刪除而無法送出比分時的訊息

該場有球員不在名單上而使評分計算失敗時，系統 SHALL 沿用錯誤碼 `score.scoringFailed`，訊息 SHALL 說明可能是球員已從名單刪除，並請使用者先送出其他場地的比分、再產生下一輪，SHALL NOT 請使用者重新整理頁面。

#### Scenario: 名單缺少該場球員

- **WHEN** 名單缺少該場的一位球員時送出合法比分
- **THEN** 回傳失敗，錯誤碼為 `score.scoringFailed`，訊息為上述說明
- **驗收**：`packages/pickball-core/test/matchmaker/round-error-codes.test.ts`，it 名稱「回合、比分與換人的每條失敗路徑都帶對應的錯誤碼且訊息不變」

### Requirement: 缺人的場次不列入自動回填

計分板結果自動回填時，除既有的條件外，該場的球員 MUST 都還在名單上才列入待送出清單。缺人的場次送出必定失敗，SHALL NOT 擋住其他場次的回填。

#### Scenario: 球員已從名單刪除的場次略過

- **WHEN** `m1` 與 `m2` 的計分板槽皆已判定勝負，`m1` 有一位球員已不在名單上，計算待送出清單
- **THEN** 清單只含 `m2`
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「球員已從名單刪除的場次略過，不擋住其他場次」
