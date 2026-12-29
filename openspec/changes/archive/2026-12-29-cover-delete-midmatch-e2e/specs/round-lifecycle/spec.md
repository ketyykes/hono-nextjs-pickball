## MODIFIED Requirements

### Requirement: 缺人的場次不列入自動回填

計分板結果自動回填時，除既有的條件外，該場的球員 MUST 都還在名單上才列入待送出清單。缺人的場次送出必定失敗，SHALL NOT 擋住其他場次的回填。

#### Scenario: 球員已從名單刪除的場次略過

- **WHEN** `m1` 與 `m2` 的計分板槽皆已判定勝負，`m1` 有一位球員已不在名單上，計算待送出清單
- **THEN** 清單只含 `m2`
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「球員已從名單刪除的場次略過，不擋住其他場次」

#### Scenario: 刪除場上球員後在瀏覽器中操作

- **GIVEN** 兩個場地各有一場未打完的比賽
- **WHEN** 刪除場地 1 的一位球員，再依序用計分板打完場地 1 與場地 2 並返回，最後手動送出場地 1
- **THEN** 場地 2 的比分自動帶回並完成；場地 1 仍可輸入比分，送出時顯示 `errors.score.scoringFailed`
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「刪除場上球員後該場說明原因，其他場地的比分照常回填」（E2E 驗收，合併前 gate）
