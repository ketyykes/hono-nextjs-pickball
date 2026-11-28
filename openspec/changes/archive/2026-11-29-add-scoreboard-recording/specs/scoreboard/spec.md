# Specification: scoreboard

## MODIFIED Requirements

### Requirement: 比賽結束對話框的動作

比賽結束（`status === "finished"`）時自動開啟的比賽結束對話框（`nextjs-pickball/components/scoreboard/GameOverDialog.tsx`）SHALL 顯示勝方與終局比分，並依計分板是否綁定對戰場次提供不同的動作。

**綁定模式的判斷來源**：是否為綁定模式 MUST 以頁面傳入計分板元件的 `matchId` prop 判斷（非 `null` 即綁定），與設定列（`ScoreboardSetup`）同一個判斷來源；SHALL NOT 改以 reducer 的 `state.matchId` 判斷——prop 在 mount 當下即已知，`state.matchId` 要等讀取完成才有值，兩處若用不同來源，會出現設定列與對話框對「是否綁定」看法不一致的過渡期。

**獨立模式**（`matchId === null`）：對話框 MUST 提供「關閉」與「再來一局」兩個按鈕。「再來一局」SHALL 直接執行 RESET、不再經二次確認（「賽前設定與階段鎖定」RESET 二次確認規則的唯一例外：比賽已結束、終局比分已在對話框呈現，按下該按鈕即為明確意圖）。

**綁定模式**（`matchId !== null`）：對話框 SHALL NOT 渲染「再來一局」或任何會觸發 RESET 的動作，MUST 改以「返回對戰」為主要動作，並保留「關閉」。理由：對戰頁依該場分槽的 `finished` 狀態自動回填比分（見 `match-stage` capability），RESET 會把分槽改回 `setup` 並清空分數，使這場比分無法回填，登入時還會把清空後的分槽寫回雲端；綁定場次打完後的下一步一律是回對戰頁。

- 「返回對戰」MUST 為連到對戰頁（`/matchmaker`）的連結，寫法與設定列既有的「返回對戰」入口一致；按下後 SHALL 只導航，SHALL NOT 觸發 RESET、SHALL NOT 寫入任何分槽或 `scoreboard:current:v1`。
- 「關閉」MUST 只關閉對話框、保留 `finished` 狀態，讓使用者檢視終局分數；關閉後不提供重新開啟對話框的入口（既有行為）。

**專注模式**：對話框為 portal 至 `body` 的元素，不受專注模式隱藏設定列影響，上述兩種模式的動作在專注模式下 MUST 相同。綁定模式在專注模式下，比賽結束對話框的「返回對戰」即為不退出專注模式而回到對戰頁的入口；「對戰場次綁定與失效處理」所述設定列返回入口在專注模式下隱藏的規則不變。

**錄影中**：計分板 MUST 把錄影工作階段是否「錄影中」傳給對話框（見 `scoreboard-recording` capability）。錄影中時，對話框 MUST 在終局比分下方顯示「錄影仍在進行中」，並在動作區提供「停止錄影並存檔」按鈕；獨立模式、綁定模式與專注模式皆同。按下後 MUST 停止錄影並關閉對話框，讓錄影懸浮框顯示存檔畫面。未錄影時 SHALL NOT 顯示這段文字與按鈕。比賽結束 SHALL NOT 自動停止錄影：獨立模式按「再來一局」時照常 RESET，錄影與字幕記錄繼續；綁定模式按「返回對戰」時，依 `scoreboard-recording`「防止跳離與中斷處理」先開啟離開確認。

**場次失效**：綁定狀態為 `missing` 時計分板以失效說明取代整個畫面（「對戰場次綁定與失效處理」），不渲染比賽結束對話框；本 Requirement 不為失效狀態另設對話框分支。

實作位於 `nextjs-pickball/components/scoreboard/GameOverDialog.tsx` 與 `nextjs-pickball/components/scoreboard/Scoreboard.tsx`（把 `matchId` prop 與錄影中狀態、停止錄影的動作傳給對話框）。

#### Scenario: 綁定模式的比賽結束對話框提供返回對戰且不提供再來一局

- **GIVEN** `status === "finished"` 的計分狀態，且對話框收到 `matchId = "m1"`
- **WHEN** 渲染比賽結束對話框
- **THEN** 對話框內有名稱為「返回對戰」的連結且其 `href` 為 `/matchmaker`，有「關閉」按鈕，SHALL NOT 有「再來一局」按鈕
- **驗收**：`nextjs-pickball/components/scoreboard/GameOverDialog.test.tsx`，it 名稱「綁定模式顯示返回對戰連結且不顯示再來一局」

#### Scenario: 綁定模式按關閉後對話框關閉且不重置

- **GIVEN** `status === "finished"` 的計分狀態，且對話框收到 `matchId = "m1"`
- **WHEN** 使用者按下「關閉」
- **THEN** 對話框關閉，`onPlayAgain` 未被呼叫
- **驗收**：`nextjs-pickball/components/scoreboard/GameOverDialog.test.tsx`，it 名稱「綁定模式按關閉後對話框關閉且不呼叫 onPlayAgain」

#### Scenario: 獨立模式維持關閉與再來一局且再來一局不經二次確認

- **GIVEN** `status === "finished"` 的計分狀態，且對話框收到 `matchId = null`（或未傳入）
- **WHEN** 渲染比賽結束對話框並按下「再來一局」
- **THEN** 對話框有「關閉」與「再來一局」兩個按鈕、SHALL NOT 有「返回對戰」連結；按下「再來一局」後 `onPlayAgain` 恰被呼叫一次，且畫面上不出現二次確認的 `alertdialog`
- **驗收**：`nextjs-pickball/components/scoreboard/GameOverDialog.test.tsx`，it 名稱「獨立模式顯示再來一局且點擊即呼叫 onPlayAgain 而不經二次確認」

#### Scenario: 綁定場次打到結束後由對話框返回對戰且比分已回填

- **GIVEN** 訪客模式下名單有四位、已產生一輪 11 分制對戰，由某場地的「進入計分板」進入 `/scoreboard?match=<該場 matchId>`
- **WHEN** 我方連贏 11 球使比賽結束，使用者在比賽結束對話框按下「返回對戰」
- **THEN** 對話框內 SHALL NOT 有「再來一局」按鈕；按下後回到 `/matchmaker`，該場比分顯示 `11:0`、第一隊為勝方，且不再提供進入計分板的入口
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「綁定場次比賽結束時對話框以返回對戰取代再來一局且返回後比分已回填」

#### Scenario: 專注模式下綁定場次結束後可由對話框返回對戰

- **GIVEN** 同上的綁定場次，使用者已進入專注模式（設定列與其「返回對戰」不渲染）
- **WHEN** 我方連贏 11 球使比賽結束，使用者在比賽結束對話框按下「返回對戰」
- **THEN** 回到 `/matchmaker`，該場比分顯示 `11:0` 且第一隊為勝方
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「專注模式下綁定場次比賽結束後可由對話框返回對戰」

#### Scenario: 錄影中顯示錄影仍在進行中並提供停止錄影並存檔

- **GIVEN** `status === "finished"` 的計分狀態，對話框收到錄影中為 `true`；分別以 `matchId = null` 與 `matchId = "m1"` 渲染
- **WHEN** 渲染比賽結束對話框
- **THEN** 兩種模式的對話框皆出現「錄影仍在進行中」與名稱為「停止錄影並存檔」的按鈕；獨立模式仍有「再來一局」，綁定模式仍有「返回對戰」
- **驗收**：`nextjs-pickball/components/scoreboard/GameOverDialog.test.tsx`，it 名稱「錄影中顯示錄影仍在進行中並提供停止錄影並存檔」

#### Scenario: 按下停止錄影並存檔後呼叫停止並關閉對話框

- **GIVEN** 同上，獨立模式且錄影中
- **WHEN** 按下「停止錄影並存檔」
- **THEN** 停止錄影的 callback 恰被呼叫一次，對話框關閉，`onPlayAgain` 未被呼叫
- **驗收**：`nextjs-pickball/components/scoreboard/GameOverDialog.test.tsx`，it 名稱「按下停止錄影並存檔後呼叫停止並關閉對話框」

#### Scenario: 未錄影時不顯示錄影提示

- **GIVEN** `status === "finished"` 的計分狀態，對話框收到錄影中為 `false`（或未傳入）
- **WHEN** 渲染比賽結束對話框
- **THEN** 不出現「錄影仍在進行中」，也沒有「停止錄影並存檔」按鈕
- **驗收**：`nextjs-pickball/components/scoreboard/GameOverDialog.test.tsx`，it 名稱「未錄影時不顯示錄影提示」

#### Scenario: 比賽結束時錄影不自動停止，可由對話框停止錄影並存檔

- **GIVEN** 以 Desktop Chrome 與假攝影機開啟獨立計分板、目標分數 11 分，開始錄影
- **WHEN** 我方連贏 11 球使比賽結束；確認錄影仍在進行後，在對話框按「停止錄影並存檔」
- **THEN** 比賽結束對話框出現「錄影仍在進行中」且懸浮框仍顯示「錄影中」；按下後對話框關閉，懸浮框顯示「存影片」按鈕
- **驗收**：`nextjs-pickball/tests/e2e/recording/scoreboard-recording.spec.ts`，test 名稱「比賽結束時錄影不自動停止，可由對話框停止錄影並存檔」
