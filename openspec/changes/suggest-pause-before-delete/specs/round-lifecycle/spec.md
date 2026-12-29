## ADDED Requirements

### Requirement: 球員已刪除而無法送出比分時的訊息

該場有球員不在名單上而使評分計算失敗時，系統 SHALL 沿用錯誤碼 `score.scoringFailed`，訊息 SHALL 說明可能是球員已從名單刪除，並請使用者先送出其他場地的比分、再產生下一輪，SHALL NOT 請使用者重新整理頁面。

#### Scenario: 名單缺少該場球員

- **WHEN** 名單缺少該場的一位球員時送出合法比分
- **THEN** 回傳失敗，錯誤碼為 `score.scoringFailed`，訊息為上述說明
- **驗收**：`packages/pickball-core/test/matchmaker/round-error-codes.test.ts`，it 名稱「回合、比分與換人的每條失敗路徑都帶對應的錯誤碼且訊息不變」

## MODIFIED Requirements

### Requirement: 計分板結果的自動回填共用送出 pipeline

系統 SHALL 於使用者回到對戰頁時，把該輪中已判定勝負的計分板進度自動回填為該場的最終比分。回填 MUST 呼叫**與手動輸入完全相同的送出比分入口**（驗證 → 評分更新 → 寫入歷史 → 標示完成 → 記錄完成時間），SHALL NOT 另寫一條平行的寫入路徑——`prd.md` 6.3 明訂兩種完成方式「產生相同的後續結果」，兩條路徑各自實作必然在評分四捨五入、歷史欄位或完成時間的其中一處分岔，而分岔後的歷史紀錄無法事後辨識是由哪條路徑寫入的。

判定與轉換 MUST 抽為純函式（`nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`），輸入為目前回合、計分板槽集合與名單，輸出為「待送出清單」；實際送出仍由回合模組的既有入口執行。此分工使「回填與手動輸入結果一致」能以單元測試逐欄比對，而非只能靠 E2E 目視。

**回填條件**（四者皆成立才列入待送出清單）：

1. 該 `matchId` 的計分板槽存在且 `status === "finished"`。
2. 該 `matchId` 仍存在於目前回合的對戰清單中。
3. 該場次**尚未完成**。
4. 該場次的球員都還在名單上。缺人的場次送出必定失敗，SHALL NOT 擋住其他場次的回填。

已完成的場次 MUST 被略過，SHALL NOT 重複送出——重複送出會二次更新評分，使一場比賽對雙方 rating 造成兩倍變動，且歷史會出現兩筆同一場的紀錄（`prd.md` 6.5）。回填必須是**冪等**的：同一組回合與槽集合連續呼叫兩次，第二次的待送出清單 MUST 為空。

比分轉換 MUST 使用與計分板入口相同的隊伍對應（第一隊 ⟷ `us`、第二隊 ⟷ `them`，見 `match-stage` capability）。

回填成功後，該場次的計分板槽 MUST 被清除——保留已回填的槽會讓下一次回到對戰頁時再度命中條件 1，只靠條件 3 擋著；一旦回合資料因任何原因重建，就會發生重複送出。

#### Scenario: 回填與手動輸入產生逐欄相同的結果

- **GIVEN** 同一個回合與同一場次，比分為 11-7（第一隊勝）
- **WHEN** 分別以「手動輸入 11 與 7 後送出」與「該場計分板 `status === "finished"`、`scores` 為 `{ us: 11, them: 7 }` 後回到對戰頁」兩條路徑各跑一次
- **THEN** 兩者產生的回合物件與歷史紀錄逐欄相同（比分、勝方、賽前分數、賽後分數、對戰方式、雙打組成標示皆一致），僅完成時間可因取用時刻不同而相異
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「回填與手動輸入的送出結果逐欄相同」

#### Scenario: 只回填已判定勝負且尚未完成的場次

- **GIVEN** 該輪三場：`m1` 的槽為 `finished`、`m2` 的槽為 `playing`、`m3` 無槽
- **WHEN** 計算待送出清單
- **THEN** 清單只含 `m1`，`m2` 與 `m3` 皆不在其中
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「只有 finished 的槽才進入待送出清單」

#### Scenario: 已完成場次不重複送出

- **GIVEN** `m1` 的槽為 `finished`，且 `m1` 在回合中已標示為已完成
- **WHEN** 計算待送出清單
- **THEN** 清單為空；連續呼叫兩次的結果皆為空
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「已完成的場次不重複送出且連續呼叫為冪等」

#### Scenario: 球員已從名單刪除的場次略過

- **GIVEN** `m1` 與 `m2` 的槽皆為 `finished`，`m1` 有一位球員已不在名單上
- **WHEN** 計算待送出清單
- **THEN** 清單只含 `m2`
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「球員已從名單刪除的場次略過，不擋住其他場次」

#### Scenario: 槽對應的場次已不在回合中時略過

- **GIVEN** `scoreboard:matches:v1` 有 `gone` 的 `finished` 條目，但目前回合的對戰清單不含 `gone`
- **WHEN** 計算待送出清單
- **THEN** 清單不含 `gone`，且不拋錯
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「槽對應的場次已不在回合中時略過且不拋錯」

#### Scenario: 回填後清除該場次的計分板槽

- **GIVEN** `m1` 的槽為 `finished` 且該場尚未完成
- **WHEN** 完成回填送出
- **THEN** `scoreboard:matches:v1` 內 `m1` 的條目被移除，其他場次的條目不受影響
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「由計分板判定勝負後返回，比分自動回填且該場轉為已完成」

#### Scenario: E2E 由計分板完成一場並回填

- **GIVEN** 目前回合為 11 分制，場地 1 尚未完成
- **WHEN** 使用者進入場地 1 的計分板連續得分至 11-0、按「返回對戰」
- **THEN** 對戰頁的場地 1 顯示最終比分 11-0、勝方為第一隊、樣式為已完成，且該場不再提供「進入計分板」入口
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「由計分板判定勝負後返回，比分自動回填且該場轉為已完成」
