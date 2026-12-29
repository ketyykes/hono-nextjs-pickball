## ADDED Requirements

### Requirement: 球員已刪除而無法送出比分時的訊息

該場有球員不在名單上而使評分計算失敗時，系統 SHALL 沿用錯誤碼 `score.scoringFailed`，訊息 SHALL 說明可能是球員已從名單刪除，並請使用者重新配對本輪或產生下一輪，SHALL NOT 請使用者重新整理頁面。

#### Scenario: 名單缺少該場球員

- **WHEN** 名單缺少該場的一位球員時送出合法比分
- **THEN** 回傳失敗，錯誤碼為 `score.scoringFailed`，訊息為上述說明
- **驗收**：`packages/pickball-core/test/matchmaker/round-error-codes.test.ts`，it 名稱「回合、比分與換人的每條失敗路徑都帶對應的錯誤碼且訊息不變」
