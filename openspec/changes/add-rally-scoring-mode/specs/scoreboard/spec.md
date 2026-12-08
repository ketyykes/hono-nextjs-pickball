# Specification: scoreboard

## ADDED Requirements

### Requirement: 計分規則 — 落地得分制

計分方式為落地得分制（`scoringMode === "rally"`）時，系統 SHALL 讓贏得該球的一方 +1 分（不論是否為發球方），並由贏球方取得或保有發球權。雙打 SHALL NOT 有第二發球員與 0-0-2 起手：`serverNumber` 恆為 1、`isFirstServiceOfGame` 恆為 `false`。目標分數、贏 2 分與不設上限沿用 `isGameWon`；致勝分 SHALL NOT 要求在發球時取得（不採 freeze）。發球位置沿用 `getServeSide`（發球方分數偶數右場、奇數左場）。實作位於 `packages/pickball-core/src/scoreboard/`。

#### Scenario: 發球方贏球得分且續發

- **GIVEN** 落地得分制、我方發球、比分 3：2
- **WHEN** 我方贏得這一球
- **THEN** 比分為 4：2，發球方仍為我方
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「落地得分制：發球方贏球 +1 且續發」

#### Scenario: 接發方贏球得分並取得發球權

- **GIVEN** 落地得分制、我方發球、比分 3：2
- **WHEN** 對方贏得這一球
- **THEN** 比分為 3：3，發球方改為對方
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「落地得分制：接發方贏球 +1 並取得發球權」

#### Scenario: 雙打沒有第二發球員

- **GIVEN** 落地得分制雙打、我方發球
- **WHEN** 對方贏一球，接著我方贏一球
- **THEN** 兩次都直接換發（發球方依序為對方、我方），`serverNumber` 始終為 1
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「落地得分制：雙打連續失球都直接換發，發球員編號維持 1」

#### Scenario: 雙打起手沒有 0-0-2

- **WHEN** 以雙打、落地得分制建立初始狀態
- **THEN** `serverNumber` 為 1、`isFirstServiceOfGame` 為 `false`
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「落地得分制雙打起手為發球員 1 且沒有 0-0-2」

#### Scenario: 接發方取得致勝分

- **GIVEN** 落地得分制、11 分制、對方發球、比分我方 10：對方 9
- **WHEN** 我方贏得這一球
- **THEN** 比分為 11：9，`status` 為 `"finished"`，勝方為我方
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「落地得分制：接發方取得致勝分時比賽結束」

#### Scenario: 取得發球權後依該隊分數決定發球位置

- **GIVEN** 落地得分制、我方發球、比分 2：0
- **WHEN** 對方贏得這一球
- **THEN** 發球方為對方、對方 1 分，`getServeSide(1)` 為左場
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「落地得分制：取得發球權後依該隊分數決定發球位置」

### Requirement: 計分方式設定與階段鎖定

系統 SHALL 於 `status === "setup"` 且未綁定對戰場次（`matchId === null`）時接受 `SET_SCORING_MODE`，並 MUST 在 `playing`、`finished` 階段與綁定對戰場次的所有階段忽略它：計分方式中途變更會使已累積的分數與發球權失去基準，綁定場次的計分方式不由單一場地決定。`scoringMode` MUST 列入賽前設定（`MatchSettings`）：`SET_MODE`、`SET_FIRST_SERVER`、`SET_TARGET_SCORE`、UNDO 的重建與 RESET 都 MUST 原樣保留，否則按下 Undo 會靜默退回發球得分制。`createInitialState` 未指定時為 `"sideOut"`。

#### Scenario: setup 階段切換計分方式

- **GIVEN** 雙打、`setup` 階段、發球得分制
- **WHEN** dispatch `SET_SCORING_MODE` 為 `"rally"`，再改回 `"sideOut"`
- **THEN** 第一次之後 `scoringMode` 為 `"rally"`、`serverNumber` 為 1、`isFirstServiceOfGame` 為 `false`；改回後 `serverNumber` 為 2、`isFirstServiceOfGame` 為 `true`；比賽形式、先發球方與目標分數不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「setup 階段可切換計分方式並重建起手狀態」

#### Scenario: 比賽開始後不可切換

- **GIVEN** `status` 為 `"playing"` 或 `"finished"`
- **WHEN** dispatch `SET_SCORING_MODE`
- **THEN** state 不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「playing 與 finished 階段忽略 SET_SCORING_MODE」

#### Scenario: 綁定對戰場次時不可切換

- **GIVEN** `matchId` 不為 `null`、`setup` 階段
- **WHEN** dispatch `SET_SCORING_MODE` 為 `"rally"`
- **THEN** state 不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「綁定對戰場次時任何階段都忽略 SET_SCORING_MODE」

#### Scenario: Undo 與重置保留計分方式

- **GIVEN** 落地得分制、已打三球
- **WHEN** dispatch UNDO；再 dispatch RESET
- **THEN** UNDO 後 `scoringMode` 仍為 `"rally"` 且比分等於以落地得分制重播前兩球的結果；RESET 後 `scoringMode` 仍為 `"rally"`、比分 0：0
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「落地得分制下 Undo 與重置後仍為落地得分制」

#### Scenario: 變更其他設定時保留計分方式

- **GIVEN** `setup` 階段、落地得分制
- **WHEN** 依序 dispatch `SET_MODE`、`SET_FIRST_SERVER`、`SET_TARGET_SCORE`
- **THEN** 每次之後 `scoringMode` 都是 `"rally"`
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「變更比賽形式、先發球方或目標分數時保留計分方式」

### Requirement: 計分方式的設定控制項

未綁定的計分板設定列 SHALL 提供計分方式下拉選單（`aria-label`「計分方式」，選項「發球得分」「落地得分」），位於先發球方之後、目標分數之前。比賽開始後 MUST 以原生 `disabled` 鎖定；`SelectContent` MUST 使用 `position="popper"`（理由同「賽前設定與階段鎖定」）。綁定對戰場次時 SHALL NOT 渲染此控制項。選取後 MUST dispatch `SET_SCORING_MODE`。實作位於 `nextjs-pickball/components/scoreboard/ScoreboardSetup.tsx`。

#### Scenario: 未綁定時顯示並隨比賽開始鎖定

- **WHEN** 以 `matchId` 為 `null` 渲染設定列，分別給 `locked` 為 `false` 與 `true`
- **THEN** 兩者都有名稱為「計分方式」的下拉；`locked` 為 `true` 時該下拉為 disabled
- **驗收**：`nextjs-pickball/components/scoreboard/ScoreboardSetup.test.tsx`，it 名稱「未綁定時顯示計分方式下拉並在比賽開始後停用」

#### Scenario: 綁定對戰場次時不顯示

- **WHEN** 以非 `null` 的 `matchId` 渲染設定列
- **THEN** 畫面上沒有名稱為「計分方式」的控制項
- **驗收**：`nextjs-pickball/components/scoreboard/ScoreboardSetup.test.tsx`，it 名稱「綁定對戰場次時不顯示計分方式下拉」

#### Scenario: 選擇落地得分後依落地得分制計分

- **GIVEN** 開啟 `/scoreboard`、雙打、我方先發
- **WHEN** 在「計分方式」選擇「落地得分」，按下對方的「贏這球+」
- **THEN** 對方 1 分、發球指示移到對方面板，且不出現 Side Out 提示
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「落地得分制下接發方贏球直接得分並取得發球權」（E2E 驗收，合併前 gate）

#### Scenario: 比賽開始後鎖定、重置後保留

- **GIVEN** 已選擇「落地得分」
- **WHEN** 打一球；再經二次確認重置
- **THEN** 打一球後「計分方式」下拉為 disabled；重置後恢復可操作且仍為「落地得分」
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「計分方式在比賽開始後鎖定且重置後保留」（E2E 驗收，合併前 gate）

### Requirement: 落地得分制的發球指示與提示

落地得分制下發球指示 SHALL 只顯示發球位置（`scoreboard.serve.sideOnly`），雙打亦 SHALL NOT 顯示發球員編號；發球得分制雙打 MUST 維持顯示發球員編號。「視覺回饋 Toast」的規則不變：落地得分制每一球都會改變分數，因此 SHALL NOT 顯示換發或換發球員提示，發球權的移轉由發球指示與分數顏色表達。

#### Scenario: 落地得分制雙打不顯示發球員編號

- **GIVEN** 雙打、落地得分制、我方發球、我方 2 分
- **WHEN** 渲染我方面板
- **THEN** 發球指示為「右場」，不含「Server #」
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.test.tsx`，it 名稱「落地得分制雙打的發球指示不顯示發球員編號」

#### Scenario: 發球得分制雙打仍顯示發球員編號

- **GIVEN** 雙打、發球得分制、我方發球、發球員 #2、我方 0 分
- **WHEN** 渲染我方面板
- **THEN** 發球指示為「Server #2 · 右場」
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.test.tsx`，it 名稱「發球得分制雙打的發球指示仍顯示發球員編號」

#### Scenario: 落地得分制換發時不顯示提示

- **GIVEN** 落地得分制、我方發球
- **WHEN** 對方贏得這一球
- **THEN** 不出現「Side Out」或「換發球員」提示
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「落地得分制下接發方贏球直接得分並取得發球權」（E2E 驗收，合併前 gate）

### Requirement: 計分方式可見性

落地得分制時，隊伍面板名稱行的目標分數文字 SHALL 改為帶計分方式的寫法（中文「落地 15 分制」，取自 `scoreboard.panel.targetScoreRally`），使專注模式下仍看得出計分方式；發球得分制 MUST 維持現行文字（「15 分制」）不變。SHALL NOT 為此新增獨立的列或區塊（理由同「目標分數可見性」）。

#### Scenario: 落地得分制的名稱行

- **GIVEN** 落地得分制、`targetScore` 為 15
- **WHEN** 渲染我方面板
- **THEN** 名稱行含「落地 15 分制」
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.test.tsx`，it 名稱「落地得分制的名稱行顯示落地與目標分數」

#### Scenario: 發球得分制的名稱行不變

- **GIVEN** 發球得分制、`targetScore` 為 15
- **WHEN** 渲染我方面板
- **THEN** 名稱行含「15 分制」且不含「落地」
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.test.tsx`，it 名稱「發球得分制的名稱行維持只顯示目標分數」

#### Scenario: 專注模式下仍看得出落地得分制

- **GIVEN** 已選擇「落地得分」、21 分制
- **WHEN** 進入專注模式
- **THEN** 兩個隊伍面板的名稱行都顯示「落地 21 分制」
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「專注模式下名稱行仍顯示落地得分制」（E2E 驗收，合併前 gate）

### Requirement: 計分方式欄位的向後相容

`ScoreboardStateSchema` 的 `scoringMode` MUST 帶預設值 `"sideOut"`：欄位加入前寫入 `scoreboard:current:v1`、場次分槽與雲端 `scoreboard_current` 的資料不含此欄位，讀回時 MUST 補為發球得分制，SHALL NOT 判為損壞而清除，也 SHALL NOT 因此變更 storage key 版本或新增資料庫 migration。欄位值不在 `"sideOut"`／`"rally"` 內時 MUST 視為驗證失敗。後端 `PUT /api/scoreboard/current` MUST 保存並回傳 `scoringMode`。

#### Scenario: 舊資料補為發球得分制

- **GIVEN** `scoreboard:current:v1` 內是一份不含 `scoringMode` 的進行中比賽
- **WHEN** 讀取計分板狀態
- **THEN** 讀回的狀態 `scoringMode` 為 `"sideOut"`，其餘欄位不變，key 未被清除
- **驗收**：`nextjs-pickball/lib/scoreboard/storage.test.ts`，it 名稱「舊版資料缺 scoringMode 時補為 sideOut 且不清除 key」

#### Scenario: 未知的計分方式視為損壞

- **GIVEN** `scoreboard:current:v1` 內的 `scoringMode` 為 `"freeze"`
- **WHEN** 讀取計分板狀態
- **THEN** 回傳 `null` 並清除該 key
- **驗收**：`nextjs-pickball/lib/scoreboard/storage.test.ts`，it 名稱「scoringMode 為未知值時 read 回 null 並清 key」

#### Scenario: 雲端保存落地得分制

- **GIVEN** 已登入
- **WHEN** PUT 一份 `scoringMode` 為 `"rally"` 的狀態，再 GET
- **THEN** GET 回傳的資料 `scoringMode` 為 `"rally"`
- **驗收**：`hono-pickball/test/scoreboard-current.test.ts`，it 名稱「PUT 落地得分制的狀態後 GET 取回 scoringMode 為 rally」

#### Scenario: 雲端接受不含計分方式的舊版請求

- **GIVEN** 已登入
- **WHEN** PUT 一份不含 `scoringMode` 的狀態，再 GET
- **THEN** PUT 成功；GET 回傳的資料經 `ScoreboardStateSchema` 解析後 `scoringMode` 為 `"sideOut"`
- **驗收**：`hono-pickball/test/scoreboard-current.test.ts`，it 名稱「PUT 不含 scoringMode 的狀態仍被接受並視為 sideOut」

#### Scenario: 重新整理後保留落地得分制

- **GIVEN** 已選擇「落地得分」並打了兩球
- **WHEN** 重新整理頁面
- **THEN** 「計分方式」仍為「落地得分」，比分與發球方不變
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「重新整理後保留落地得分制」（E2E 驗收，合併前 gate）

### Requirement: 落地得分制的英文呈現

英文語系下計分方式下拉的名稱 SHALL 為「Scoring」、選項為「Side-out」「Rally」；落地得分制的名稱行 SHALL 為「Rally to {targetScore}」。新增文案 MUST 以相同 key 同時存在於 `messages/zh-TW.json` 與 `en.json`，元件 SHALL NOT 寫死中文或英文。

#### Scenario: 英文設定列的計分方式下拉

- **WHEN** 以英文語系渲染未綁定的設定列
- **THEN** 有名稱為「Scoring」的下拉，目前值顯示「Side-out」
- **驗收**：`nextjs-pickball/components/scoreboard/ScoreboardSetup.en.test.tsx`，it 名稱「英文計分方式下拉的名稱為 Scoring」

#### Scenario: 英文落地得分制的名稱行

- **GIVEN** 英文語系、落地得分制、`targetScore` 為 15
- **WHEN** 渲染我方面板
- **THEN** 名稱行含「Rally to 15」
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.en.test.tsx`，it 名稱「英文落地得分制的名稱行顯示 Rally to 與目標分數」

#### Scenario: 英文計分板切換為落地得分

- **WHEN** 開啟 `/en/scoreboard`，在「Scoring」選擇「Rally」
- **THEN** 兩個面板的名稱行顯示「Rally to 11」，頁面沒有中文字
- **驗收**：`nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts`，test 名稱「英文計分板切換為 Rally 後名稱行顯示 Rally to」（E2E 驗收，合併前 gate）

### Requirement: 加入計分方式後的版面

加入計分方式下拉後，「RWD 排版」與「計分板英文介面的版面」的零捲動、核心按鈕可見與 390x664 邊界餘量 ≥ 4px MUST 仍成立，兩種計分方式皆然。390 寬下設定列 MUST 維持兩列：計分方式下拉、目標分數 radiogroup 與專注模式按鈕位於同一列。SHALL NOT 為此縮減既有控制項的尺寸或間距。

#### Scenario: 390 寬設定列仍為兩列

- **GIVEN** viewport 為 390x844
- **WHEN** 開啟 `/scoreboard`
- **THEN** 「計分方式」下拉、目標分數 radiogroup 與專注模式按鈕的 boundingBox 垂直範圍互相重疊，且位於比賽形式下拉的下方
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「加入計分方式後 390 寬設定列仍為兩列」（E2E 驗收，合併前 gate）

#### Scenario: 落地得分制保留邊界餘量

- **GIVEN** viewport 為 390x664、已選擇「落地得分」
- **WHEN** 量測兩個面板與其名稱行、贏球鈕的 boundingBox
- **THEN** 內容距面板頂部與底部的餘量皆 ≥ 4px，且整頁零捲動
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「落地得分制在 390x664 面板內容保留邊界餘量」（E2E 驗收，合併前 gate）

#### Scenario: 英文落地得分制多 viewport 零捲動

- **GIVEN** viewport 為 390x844、844x390、768x1024、1024x600 之一
- **WHEN** 開啟 `/en/scoreboard` 並選擇「Rally」
- **THEN** 零捲動，兩顆贏球鈕與 Undo、重置按鈕完整落在 viewport 內
- **驗收**：`nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts`，test 名稱「英文落地得分制在四種 viewport 皆零捲動且核心按鈕完整可見」（E2E 驗收，合併前 gate）

## MODIFIED Requirements

### Requirement: 計分規則 — Traditional Side-Out

計分方式為發球得分制（`scoringMode === "sideOut"`，預設值）時，系統 SHALL 依 2026 USA Pickleball 官方 Traditional（side-out）規則計分：僅發球方可得分；比賽到**使用者設定的目標分數**（`targetScore`，可選 11／15／21，預設 11），需贏 2 分（延長賽持續到差距 ≥ 2）。三種分制的延長賽規則一致，且 SHALL NOT 設定分數上限（cap）—— 官方規則的 11／15／21 分制皆為 win by 2 且無 cap。落地得分制的得分與發球權規則見「計分規則 — 落地得分制」Requirement；目標分數與勝利判定兩種計分方式共用。

勝利判定 `isGameWon(scores, targetScore)` 的第二個參數 MUST 為必填，SHALL NOT 提供預設值 —— 給定預設值會讓任何漏傳的呼叫點靜默退回 11 分制，且既有測試會直接通過而失去 TDD 紅燈。

實作位於 `packages/pickball-core/src/scoreboard/rules.ts` 與 `packages/pickball-core/src/scoreboard/reducer.ts`；驗收錨點為 `nextjs-pickball/lib/scoreboard/rules.test.ts` 與 `nextjs-pickball/lib/scoreboard/reducer.test.ts`。

#### Scenario: 發球方得分

- **WHEN** 使用者按下「贏這球+」且當前發球方與按鈕對應隊伍相同
- **THEN** 該隊分數 +1，發球權不變，`history` push 一筆 RALLY_WON
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「發球方贏 → 該方 +1，發球權不變」

#### Scenario: 接發方贏球 — 單打 side-out

- **WHEN** 單打模式，使用者按下接發方的「贏這球+」
- **THEN** 分數不變，發球權移交給接發方（side-out）
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「接發方贏 → side-out，雙方分數不變」

#### Scenario: 接發方贏球 — 雙打 server #1 失球

- **WHEN** 雙打，目前發球員為 #1，接發方贏球
- **THEN** 發球權不轉移，同隊改由 #2 接手發球（serverNumber 1→2）
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「發球方 #1 輸 → 同隊 #2 接手」

#### Scenario: 接發方贏球 — 雙打 server #2 失球

- **WHEN** 雙打，目前發球員為 #2，接發方贏球
- **THEN** side-out，對方獲得發球權，serverNumber 重置為 1
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「發球方 #2 輸 → side-out 給對方，serverNumber 重置為 1」

#### Scenario: 0-0-2 起手規則

- **WHEN** 雙打比賽開始（isFirstServiceOfGame=true，serverNumber=2），開賽方失球
- **THEN** 直接 side-out，不給該隊 #1 機會（isFirstServiceOfGame 變 false）
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「預設為雙打、我方先發、0-0-2 起手」

#### Scenario: 發球位置推導

- **GIVEN** 發球方當局得分為 N
- **WHEN** 顯示發球指示
- **THEN** N 為偶數 → 從右場發（right）；N 為奇數 → 從左場發（left）
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「發球方分數偶數時從右場發」與「發球方分數奇數時從左場發」

#### Scenario: 首球由 setup 轉入 playing

- **WHEN** `status === "setup"` 時發生第一次 RALLY_WON
- **THEN** `status` 變 `"playing"` 並記錄第一筆 history
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「首次 RALLY_WON 從 setup → playing 並記錄 history」

#### Scenario: 勝利條件

- **WHEN** 任一方分數 ≥ `targetScore` 且差距 ≥ 2
- **THEN** `status` 變 `"finished"`，GameOverDialog 自動開啟顯示勝方與比分
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「達到勝利條件時 → status=finished, winner 設定」

#### Scenario: 15 分制與 21 分制的勝利判定

- **GIVEN** `targetScore` 為 15 或 21
- **WHEN** 呼叫 `isGameWon({ us, them }, targetScore)`
- **THEN** 15 分制下 `{us:15, them:13}` → 我方勝、`{us:15, them:14}` → 未勝（延長）、`{us:16, them:14}` → 我方勝；21 分制下 `{us:21, them:19}` → 我方勝、`{us:21, them:20}` → 未勝
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「15 分制：達 15 且差距 ≥ 2 → 勝，差距 1 → 延長」與「21 分制：達 21 且差距 ≥ 2 → 勝，差距 1 → 延長」

#### Scenario: 未達目標分數不判勝

- **GIVEN** `targetScore` 為 15
- **WHEN** 比分達到 11-0
- **THEN** `isGameWon` 回傳未勝，`status` 維持 `"playing"`，GameOverDialog 不開啟
- **驗收**：`nextjs-pickball/lib/scoreboard/rules.test.ts`，it 名稱「15 分制：11-0 尚未達標 → 未贏」；E2E 為 `nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「15 分制下連贏 11 球不觸發 GameOverDialog」

#### Scenario: 結束後不再接受計分

- **WHEN** `status === "finished"` 時再 dispatch RALLY_WON
- **THEN** state 不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「finished 後 RALLY_WON 被 ignore」
