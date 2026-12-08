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

#### Scenario: 計分方式下拉展開時不被 navbar 遮擋

- **GIVEN** viewport 為 1280x800，「計分方式」目前選中第二個選項「落地得分」
- **WHEN** 再次展開「計分方式」下拉
- **THEN** 選單面板的上緣不小於 navbar 的下緣
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「計分方式下拉展開時不被 navbar 遮擋」（E2E 驗收，合併前 gate）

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

### Requirement: RWD 排版

系統 SHALL 依 `(orientation: landscape)` 切換兩種排版：橫式時兩隊面板左右並排，直式時上下排並顯示「建議橫向使用」提示橫幅。該橫幅 MUST 可關閉，且關閉狀態 MUST 存於 `sessionStorage`（分頁存活期間有效），SHALL NOT 使用 localStorage —— 換裝置方向的偏好不應跨分頁持久保留。

版面 SHALL 鎖定於視口高度且零垂直捲動：外層容器 MUST 使用 `h-dvh` + `overflow-hidden`（SHALL NOT 使用 `min-h-screen`／100vh —— 行動瀏覽器工具列展開時 100vh 大於可視高度），flex 鏈 MUST 補 `min-h-0` 使子項可收縮。手機直向、手機橫向、平板直向與桌機（含 1024x600 臨界尺寸）MUST 滿足 `scrollHeight <= clientHeight + 1`（容許 1px 次像素誤差），且「贏這球+」與 Undo／重置按鈕的 boundingBox MUST 完整落在 viewport 內（水平與垂直兩軸皆須檢查） —— `overflow-hidden` 使排版錯誤的失敗模式從「可捲動」變成「內容被裁切」，此驗收是唯一防線。

設定列（`ScoreboardSetup`）在窄視口下 MAY 折行為多列：未綁定時的設定控制項（比賽形式、先發球方、計分方式、目標分數）加上專注模式按鈕於 390px 寬視口無法單列容納，此折行為**預期行為而非缺陷**（實測折行後設定列約 115px，單列時約 60px）。折行後設定列高度增加，MUST 由多 viewport 零捲動驗收確認分數面板仍完整可見；SHALL NOT 為避免折行而縮減控制項尺寸或控制項間距 —— 縮減設定列容器自身的上下 padding 不在此限。

面板內的**所有**流體尺寸（分數字級、`gap`、`padding`）MUST 以同一基準收斂，即容器查詢單位（cqh/cqw）而非 `dvh`：`dvh` 反映整個視口高度，不會隨設定列折行擠壓掉的面板可用高度而縮小，與會縮小的分數字級步調不一致，內容總高度將超出面板實際可用高度。`justify-content: center` 在無 `safe` 關鍵字時會向頭尾**對稱溢出**，使相鄰面板在分隔線處互相重疊。

由於容器查詢單位在容器**自身**查不到自己（規格上會 fallback 回視口），`gap`／`padding` MUST 掛在 `@container-size` 容器的**內層 wrapper** 而非容器自身。容器自身 MUST 加 `overflow-hidden` 作為次像素殘差的最後防線，使溢出裁切在自己格內而不侵犯相鄰面板的可點擊區域。

**支援範圍下限為 390px 寬**（下方 Scenario 列出的四個 viewport 之最小寬度）。實測 320x568（初代 iPhone SE 尺寸）下名稱行會溢出面板頂部約 0.83px 並被裁切；該尺寸不在支援清單內，**此為已知且接受的限制**。成因是固定尺寸元素（名稱行 + 分數 + 發球指示 + 按鈕）的總高超出面板可用高度，屬結構性問題，SHALL NOT 以調整 `gap`／`padding` 係數嘗試補救 —— 真要支援 390px 以下需重新設計面板組成（例如在極矮面板隱藏發球指示文字），應另案提出。

分數字級 SHALL 隨面板實際可用高度流體縮放：每個 TeamPanel MUST 為 size container（`@container-size`，需 tailwindcss >= 4.3），分數字級 MUST 以容器查詢單位（cqh/cqw）搭配 `clamp()` 表達，`gap`／`padding` 同步流體化；SHALL NOT 以寬度斷點決定字級（如 `md:text-[14rem]` —— 平板直向與橫向手機以寬度誤中大字級正是溢出根因）。

上述禁令**僅及於字級**。`gap`／`padding` MAY 以 orientation 疊加寬度斷點分流密度：直向兩面板垂直對切、橫向並排，同一 cqh 係數在兩種形態下的「面板高度佔比」需求相差近兩倍（平板直向約 5.15%、桌機橫向約 2.83%），單一線性係數只能擇一。分流條件 MUST 精確到不牽動其他形態（實作採 `portrait:md:`，只命中「直向且寬 ≥768px」，手機直向與橫向手機皆不受影響）。字級 SHALL NOT 比照辦理 —— 字級已用 `min(37cqh,38cqw)` 讓兩種形態共用同一組平滑曲線，重新引入斷點正是先前的溢出根因。

實作位於 `nextjs-pickball/hooks/useOrientation.ts` 與 `nextjs-pickball/components/scoreboard/`。

#### Scenario: 橫式排版（landscape）

- **WHEN** `window.matchMedia("(orientation: landscape)").matches === true`
- **THEN** 兩隊面板左右並排（flex-row），分數大字，發球指示顯示
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「橫式 viewport 兩隊面板左右並排」

#### Scenario: 直式排版（portrait）

- **WHEN** `window.matchMedia("(orientation: landscape)").matches === false`
- **THEN** 兩隊面板上下排（flex-col），上方顯示「建議橫向使用」提示橫幅
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「直式 viewport 顯示「建議橫向使用」提示橫幅」

#### Scenario: 提示橫幅可關閉

- **WHEN** 使用者按下提示橫幅的關閉按鈕（`X` 圖示，accessible name「關閉提示」）
- **THEN** 橫幅消失，`sessionStorage["scoreboard:hint-dismissed"]` 設為 "1"；分頁存活期間不再顯示
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「直式提示橫幅可關閉並記入 sessionStorage」

#### Scenario: 多 viewport 零捲動

- **GIVEN** viewport 為 390x844（手機直向）、844x390（手機橫向）、768x1024（平板直向）或 1024x600（桌機臨界）之一
- **WHEN** 開啟 `/scoreboard`
- **THEN** `document.scrollingElement.scrollHeight <= clientHeight + 1`（容許次像素誤差），且「贏這球+」（兩顆）與「撤銷上一分」「重置比賽」按鈕的 boundingBox 完整落在 viewport 內
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「多 viewport 零捲動：整頁不可垂直捲動且核心按鈕完整可見」

#### Scenario: 設定列折行不破壞零捲動

- **GIVEN** viewport 為 390x844（手機直向），設定列因設定控制項而折為兩列（未綁定時的組成見「加入計分方式後的版面」）
- **WHEN** 開啟 `/scoreboard`
- **THEN** 仍滿足零捲動驗收，且兩顆「贏這球+」與 Undo／重置按鈕的 boundingBox 完整落在 viewport 內
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「多 viewport 零捲動：整頁不可垂直捲動且核心按鈕完整可見」（既有 test 涵蓋，本情境為其在設定列折行下的再確認）

#### Scenario: 核心按鈕不得被其他元素遮蔽

- **GIVEN** 任一支援的 viewport，**特別是高度最受限者**（Playwright `mobile-safari` project 的預設 viewport 為 390x664，是五個 project 中最矮；`mobile-chrome` 為 390x727）
- **WHEN** 點擊「贏這球+」、Undo 或重置按鈕
- **THEN** 點擊 MUST 實際命中目標按鈕，SHALL NOT 被隊伍面板名稱行或其他元素的 subtree 攔截
- **理由**：boundingBox 落在 viewport 內**不等於**可點擊 —— 兩個元素可以各自都在 viewport 內卻互相重疊。本 change 曾因設定列折行增高使 TeamPanel 內容溢出自身 box 約 10px、在分隔線處與相鄰面板碰頭，當時「多 viewport 零捲動」驗收全數通過卻仍無法點擊按鈕，即為此缺口的實例
- **與瀏覽器引擎無關**：同一組 390x664 尺寸下，webkit 與 chromium 引擎量測到的 `panelRect`／`buttonRect` 數值完全相同。`mobile-safari` 之所以是唯一失敗的 project，純粹因其預設 viewport 比 `mobile-chrome` 矮 63px，headroom 不足以吸收折行擠壓。驗收 SHALL NOT 僅跑高度較寬裕的 project 就宣告通過
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts` 的既有互動測試（Undo、重置二次確認、localStorage 持久化、連贏觸發 GameOverDialog）在 `--project=mobile-safari` 下 MUST 全數通過；Playwright 的 `subtree intercepts pointer events` 錯誤即為此情境失效的訊號

#### Scenario: 面板內容須保留邊界安全餘量

- **GIVEN** viewport 為 390x664（`mobile-safari` project 的預設尺寸，五個 project 中最矮）
- **WHEN** 量測兩個 TeamPanel 的 boundingBox 與其內容（名稱行、「贏這球+」按鈕）的 boundingBox
- **THEN** 內容距面板頂部與底部的餘量 MUST ≥ 4px
- **理由**：「有沒有重疊」是布林判定，餘量被壓到 0.94px 時它仍然回答「沒有」。本 change 曾一度處於這個狀態 —— 全部驗收皆綠，但任何 label 文案加長、按鈕 padding 微調或平台字型 hinting 差異都會使版面重新破裂，且因面板帶 `overflow-hidden` 而表現為靜默裁切。量化餘量使「防護正在變薄」本身成為可偵測的事件，SHALL NOT 僅以「目前沒有重疊」作為通過條件
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「面板內容不得貼齊邊界：底部餘量須保留安全值」。該 test MUST 自行 `setViewportSize(390, 664)` 而非依賴 project 預設值，使五個引擎都在已知最脆弱尺寸下受驗

#### Scenario: 分數字級隨面板高度縮放而非寬度斷點

- **GIVEN** TeamPanel 的可用高度因 orientation 切換、提示橫幅顯示／關閉而改變
- **WHEN** 檢視分數數字的字級來源
- **THEN** TeamPanel 根節點帶 `@container-size`，分數字級以 cqh/cqw + `clamp()` 表達；程式碼中不存在以寬度斷點（`md:` 等）指定分數字級的 class
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.contract.test.ts`（讀取原始碼的契約測試，剝除註解後斷言不存在 `sm|md|lg|xl:text-`，並反向驗證剝除邏輯未空轉）

### Requirement: 賽前設定與階段鎖定

系統 SHALL 於 `status === "setup"` 期間允許調整比賽形式（`mode`：單打／雙打）、先發球方（`firstServer`）與目標分數（`targetScore`：11／15／21），並 MUST 在 `playing` 與 `finished` 階段忽略這三個 action。計分方式（`scoringMode`）的調整與鎖定另見「計分方式設定與階段鎖定」。

`mode` 與 `firstServer` 中途變更會使 `serverNumber` 與發球權推導失去基準，已累積的分數隨之失去意義；`targetScore` 中途變更雖不影響既有分數的有效性，仍 MUST 一併鎖定 —— 各項賽前設定行為一致可避免使用者建立「有些設定改得動」的錯誤心智模型，並使 `finished → playing` 的反向狀態轉換不必存在（11 分制已判勝後改為 15 分制是否要讓比賽復活，是本規格刻意不引入的複雜度）。比賽中變更分制的唯一路徑為經二次確認的重置。

**綁定對戰場次時目標分數額外鎖定**：`matchId !== null` 時，系統 MUST 在**所有階段**（含 `setup`）忽略 `SET_TARGET_SCORE`。目標分數為每輪設定、同一輪所有場地共用（`prd.md` 6.3.1），若允許單一場地在 setup 階段改掉分制，同一輪的三個場地會打不同分制，回填後的歷史紀錄也會失去可比性。`mode` 同樣由該輪的對戰方式決定，UI MUST NOT 提供切換入口；`firstServer` 仍 SHALL 於 `setup` 階段可調整——先發球方是每場現場決定的事，且不影響回填的比分。

`matchId` MUST 隨 `mode`、`firstServer`、`targetScore` 一併被視為「重建初始狀態時要原樣帶入」的欄位：UNDO 以「重建初始 state 後 replay」實作（見「Undo 機制」Requirement），RESET 亦重建初始 state，兩者若未帶入 `matchId`，狀態會在使用者按下 Undo 或重置的瞬間**靜默脫離綁定**並改寫獨立槽 `scoreboard:current:v1`，同時汙染獨立計分板的進度。

UI MUST 以原生 `disabled` 屬性表達鎖定狀態（`nextjs-pickball/components/scoreboard/ScoreboardSetup.tsx` 的 `disabled={locked}`），未綁定時各控制項 MUST 有 `aria-label`（「比賽形式」「先發球方」「計分方式」「目標分數」）。綁定模式下目標分數 MUST 改以**唯讀文字**呈現（形如「本輪 15 分制」）而非 disabled 的 radiogroup，SHALL NOT 只把 radiogroup 設為 disabled —— disabled 的互動控制項仍向使用者暗示「這裡本來可以改」，而綁定模式下它永遠不會解鎖，唯讀文字才是誠實的表達，且少三顆按鈕可讓出高度預算給「返回對戰」入口（見「對戰場次綁定與失效處理」Requirement）。

目標分數 MUST 以 `role="radiogroup"` + 三顆 `role="radio"`（帶 `aria-checked`）表達 —— 三個分制為互斥單選，此語意使讀屏能告知「三選一」而非三個獨立開關。該群組 MUST 實作 WAI-ARIA APG 的 radio group 鍵盤模式：roving tabindex（僅選中項 `tabIndex=0`，使 Tab 進入群組即落在選中項、再按 Tab 離開整組）、方向鍵移動即選取並循環。索引計算 MUST 抽為純函式（`nextjs-pickball/lib/scoreboard/radio-navigation.ts`）並於該層 TDD，SHALL NOT 只寫在元件內 —— 依專案分層規範，元件的行為邏輯須下放到可單元測試的層級。此段僅適用於**未綁定**（`matchId === null`）的獨立計分板。

比賽形式、先發球方與計分方式的下拉選單 MUST 以 `position="popper"` 展開（`SelectContent` 的 prop），SHALL NOT 使用 shadcn 的預設值 `"item-aligned"` —— 後者會移動面板使**目前選中項**對齊觸發器，當選中的是第二個選項時面板整體上移約一格，而設定列緊貼 navbar 下方（觸發器 top 約 67px、navbar bottom 為 56px，僅 11px 間隙），面板上緣因此落入 navbar 範圍、第一個選項被遮掉一半。`popper` 固定在觸發器下方展開並自帶碰撞偵測，選中項不再影響面板位置。

此約束 MUST 於使用端（`ScoreboardSetup.tsx`）傳入，SHALL NOT 修改 `nextjs-pickball/components/ui/select.tsx` —— 該檔為 shadcn 原生元件，專案慣例為不自行修改其結構、更新走 shadcn CLI，且改動預設值會波及全站所有 Select。

重置（RESET）MUST 保留 `mode`、`firstServer`、`scoringMode`、`targetScore` 與 `matchId`、清空分數與 history、將 `status` 回到 `setup`，且 MUST 經二次確認才執行 —— 誤觸重置會讓整場比賽的分數消失且無法 Undo。**唯一例外**為獨立計分板（`matchId === null`）比賽結束對話框的「再來一局」：此時比賽已結束（`status === "finished"`）、終局比分已在對話框呈現，且該按鈕只在對話框內出現、按下本身即為明確意圖，SHALL 直接執行 RESET 而不再經二次確認；綁定對戰場次時比賽結束對話框 SHALL NOT 提供任何會觸發 RESET 的動作（見「比賽結束對話框的動作」Requirement）。ActionBar 的「重置」在任何階段、任何模式下仍 MUST 經二次確認。

UNDO 同樣 MUST 保留 `targetScore` 與 `matchId`：`UNDO` 以「重建初始 state 後 replay」實作（見「Undo 機制」Requirement），重建時若未帶入 `targetScore`，目標分數會靜默退回 11，使 15／21 分制的比賽在 Undo 後可能立即誤判為結束。此失效路徑僅在使用者按下 Undo 時顯現，正常計分完全正常，MUST 有獨立測試覆蓋。

#### Scenario: setup 階段可切換比賽形式

- **GIVEN** `status === "setup"` 且 `matchId === null`
- **WHEN** dispatch SET_MODE 切換為 singles
- **THEN** `mode` 更新，且 `serverNumber` 設為 1、`isFirstService` 設為 false（單打無 #2 發球員），`targetScore` 與 `matchId` 維持不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「setup 階段可切換 mode；切換到 singles 時 serverNumber=1、isFirstService=false」

#### Scenario: setup 階段可切換先發球方

- **GIVEN** `status === "setup"`
- **WHEN** dispatch SET_FIRST_SERVER
- **THEN** `firstServer` 更新，`mode`、`targetScore` 與 `matchId` 維持不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「setup 階段可切換 firstServer」

#### Scenario: setup 階段可切換目標分數

- **GIVEN** `status === "setup"` 且 `matchId === null`
- **WHEN** dispatch SET_TARGET_SCORE 切換為 15
- **THEN** `targetScore` 變為 15，`mode` 與 `firstServer` 維持不變，分數維持 0-0
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「setup 階段可切換 targetScore 且保留 mode 與 firstServer」

#### Scenario: 綁定對戰場次時 setup 階段仍不得變更目標分數

- **GIVEN** `matchId === "m1"`、`targetScore === 15` 且 `status === "setup"`
- **WHEN** dispatch SET_TARGET_SCORE 切換為 11
- **THEN** state 完全不變（`targetScore` 仍為 15）
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「綁定場次時 setup 階段 ignore SET_TARGET_SCORE」

#### Scenario: 綁定模式的目標分數以唯讀文字呈現

- **GIVEN** 以 `/scoreboard?match=<有效 matchId>` 開啟且該輪為 15 分制
- **WHEN** 檢視設定列
- **THEN** 設定列顯示「本輪 15 分制」唯讀文字，`role="radiogroup"` 的目標分數群組 SHALL NOT 存在，比賽形式的下拉選單亦 SHALL NOT 存在
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「綁定模式設定列以唯讀文字顯示目標分數且無比賽形式下拉」

#### Scenario: 下拉選單不得被 navbar 遮擋

- **GIVEN** 目前選中的是下拉選單的**第二個**選項（如比賽形式選「單打」、先發球方選「先發：對方」）
- **WHEN** 再次展開該下拉選單
- **THEN** 面板的上緣 MUST 不小於 navbar 的下緣，所有選項完整可見
- **理由**：「可互動」不等於「可見」。面板被遮住一半時選項仍可點擊，Playwright 的 `.click()` 也會照常通過（它只在 pointer events 真被攔截時失敗），因此功能測試對此類缺陷完全無感 —— 本 change 之前的 80 個 E2E 全數通過卻沒抓到。驗收 MUST 直接比較幾何座標，SHALL NOT 以「點得到」作為通過條件
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「下拉選單展開時不被 navbar 遮擋」

#### Scenario: 比賽進行中鎖定設定

- **GIVEN** `status === "playing"`
- **WHEN** dispatch SET_MODE、SET_FIRST_SERVER 或 SET_TARGET_SCORE
- **THEN** state 完全不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「playing 階段 ignore SET_MODE」、「playing 階段 ignore SET_FIRST_SERVER」與「playing 階段 ignore SET_TARGET_SCORE」

#### Scenario: 比賽結束後仍鎖定設定

- **GIVEN** `status === "finished"`
- **WHEN** dispatch SET_MODE、SET_FIRST_SERVER 或 SET_TARGET_SCORE
- **THEN** state 完全不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「finished 階段 ignore SET_MODE」、「finished 階段 ignore SET_FIRST_SERVER」與「finished 階段 ignore SET_TARGET_SCORE」

#### Scenario: UNDO 保留目標分數

- **GIVEN** `targetScore === 21`、比賽進行中且 `history.length > 0`
- **WHEN** dispatch UNDO
- **THEN** replay 後的 state 之 `targetScore` 仍為 21（SHALL NOT 退回 11），`status` 不因此誤判為 `finished`
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「UNDO 後保留 targetScore，不退回預設 11」

#### Scenario: UNDO 與 RESET 保留 matchId

- **GIVEN** `matchId === "m1"`、比賽進行中且 `history.length > 0`
- **WHEN** dispatch UNDO，接著 dispatch RESET
- **THEN** 兩次的結果 state 之 `matchId` 皆為 `"m1"`（SHALL NOT 退回 `null`）
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「UNDO 與 RESET 後保留 matchId，不退回 null」

#### Scenario: 重置需二次確認且解除鎖定

- **GIVEN** 比賽進行中，設定控制項為 disabled
- **WHEN** 使用者按下「重置」
- **THEN** 先顯示標題為「確定要重置比賽？」的 AlertDialog；確認後分數與 history 清空、`status` 回到 `setup`、設定控制項恢復 enabled，且 `mode`、`firstServer` 與 `targetScore` 維持不變
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「RESET 保留 mode、firstServer 與 targetScore，清空分數與 history、status 回 setup」；E2E 為 `nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「重置含二次確認；確認後 mode toggle 解鎖（enabled）」

#### Scenario: 目標分數群組支援方向鍵導覽與 roving tabindex

- **GIVEN** `status === "setup"`、`matchId === null`、目前選中 11 分制
- **WHEN** 焦點位於目標分數群組並按下 ArrowRight 或 ArrowDown
- **THEN** 選取移至 15 分制、焦點同步移到該按鈕；再按兩次依序到 21 並循環回 11。ArrowLeft／ArrowUp 反向循環；Home／End 跳至首／末項
- **AND** 任一時刻僅選中項的 `tabIndex` 為 0，其餘為 -1
- **驗收**：`nextjs-pickball/lib/scoreboard/radio-navigation.test.ts`（索引計算的純函式層）；E2E 為 `nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「目標分數 radiogroup 支援方向鍵導覽與 roving tabindex」

#### Scenario: 比賽中方向鍵不得變更目標分數

- **GIVEN** `status === "playing"`（設定控制項皆為 disabled）
- **WHEN** 於目標分數群組按下任一方向鍵
- **THEN** 選取不變 —— 按鈕雖為原生 `disabled`，但 `onKeyDown` 掛在群組容器上仍會收到事件，實作 MUST 自行 guard `locked` 狀態
- **驗收**：同上 E2E test 的後段

#### Scenario: 目標分數控制項於比賽中為 disabled

- **GIVEN** 比賽已開始（`status === "playing"`）且 `matchId === null`
- **WHEN** 檢視設定列
- **THEN** 「目標分數」控制項與其餘設定控制項同為原生 `disabled`，使用者無法變更分制
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`，test 名稱「比賽開始後三個賽前設定控制項皆為 disabled」（計分方式下拉的鎖定另由 test「計分方式在比賽開始後鎖定且重置後保留」驗收）

### Requirement: 計分板英文語系呈現

`/en/scoreboard` 的計分板介面 SHALL 以 `messages/en.json` 的 `scoreboard` namespace 呈現可見文字與 accessible name：兩隊面板、發球指示、設定列、動作列、重置與比賽結束對話框、Side Out 與換發球員提示、綁定失效說明、轉向提示。中文語系 MUST 與變更前逐字相同。`components/scoreboard/` 下 SHALL NOT 有寫死的漢字；`lib/scoreboard/` 只允許 `storage.ts`、`match-slots.ts`（開發者 log）與 `missing-player.ts`（儲存佔位值）三個逐檔永久項目。

#### Scenario: 英文面板與發球指示

- **GIVEN** 測試語系為 `en`，雙打、我方發球、我方 3 分、發球員 #2
- **WHEN** 渲染我方面板與發球指示
- **THEN** 名稱行含「Us」與「Play to 11」；按鈕文字為「Won rally +」、accessible name 以「Rally to Us」開頭；發球指示為「Server #2 · Left court」；面板文字與 accessible name 不含中日韓字元
- **驗收**：`nextjs-pickball/components/scoreboard/TeamPanel.en.test.tsx`，it 名稱「英文語系的隊伍面板顯示英文標籤、目標分數與贏球按鈕」；`nextjs-pickball/components/scoreboard/ServeIndicator.en.test.tsx`，it 名稱「英文語系的發球指示顯示發球員編號與英文場邊」

#### Scenario: 英文設定列

- **GIVEN** 測試語系為 `en`
- **WHEN** 分別渲染獨立模式與綁定模式（場地 2、目標 15 分）的設定列
- **THEN** 獨立模式的控制項 accessible name 為「Match format」「Serving first」「Scoring」「Target score」「Enter focus mode」，選項含「Doubles」「Singles」；綁定模式顯示「Court 2」「Round: play to 15」與「Back to matches」；皆不含中日韓字元
- **驗收**：`nextjs-pickball/components/scoreboard/ScoreboardSetup.en.test.tsx`，it 名稱「英文語系的設定列控制項與綁定模式標示為英文」；計分方式下拉另見同檔 it 名稱「英文計分方式下拉的名稱為 Scoring」

#### Scenario: 英文 Side Out 與換發球員提示

- **GIVEN** 測試語系為 `en`，計分板進行中
- **WHEN** 狀態依序變為「發球權換到對方、分數不變」與「同隊發球員 #1 換 #2、分數不變」
- **THEN** 依序顯示「Side Out · Their serve」與「Switch to server #2」
- **驗收**：`nextjs-pickball/components/scoreboard/Scoreboard.en.test.tsx`，it 名稱「英文語系的 Side Out 與換發球員提示為英文」

#### Scenario: 英文動作列與對話框

- **GIVEN** 測試語系為 `en`
- **WHEN** 按下重置開啟確認框；另渲染我方獲勝的比賽結束對話框（獨立與綁定模式）
- **THEN** 動作列 accessible name 為「Undo last point」「Reset match」「Open recording」；確認框為「Reset the match?」與「Cancel」「Reset」；結束對話框標題為「We win」，按鈕為「Play again」或「Back to matches」與「Close」；皆不含中日韓字元
- **驗收**：`nextjs-pickball/components/scoreboard/ActionBar.en.test.tsx`，it 名稱「英文語系的動作列與重置確認對話框為英文」；`nextjs-pickball/components/scoreboard/GameOverDialog.en.test.tsx`，it 名稱「英文語系的比賽結束對話框顯示英文勝方與動作」

#### Scenario: 英文綁定失效說明與轉向提示

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染綁定失效說明與直向的轉向提示
- **THEN** 失效說明的標題、說明與兩個出口（「Back to matches」「Use standalone scoreboard」）為英文；轉向提示為 `scoreboard.orientationHint.message` 的英文值、關閉鈕 accessible name 為「Dismiss hint」；皆不含中日韓字元
- **驗收**：`nextjs-pickball/components/scoreboard/MatchBindingNotice.en.test.tsx`，it 名稱「英文語系的綁定失效說明與兩個出口為英文」；`nextjs-pickball/components/scoreboard/OrientationHint.en.test.tsx`，it 名稱「英文語系的轉向提示與關閉按鈕為英文」

#### Scenario: 中文語系維持原文

- **GIVEN** 測試語系為預設的 `zh-TW`
- **WHEN** 渲染面板、發球指示、設定列、動作列、Side Out 與換發球員提示、比賽結束對話框、綁定失效說明與轉向提示
- **THEN** 文字與 accessible name 與變更前逐字相同（例：「贏這球 +」「我方贏這一球，當前 0 分」「Server #2 · 左場」「本輪 15 分制」「確定要重置比賽？」「Side Out · 換對方發球」「對方獲勝」「改用獨立計分板」「關閉提示」）；既有中文單元測試與 E2E 不改斷言仍通過
- **驗收**：各 `*.en.test.tsx` 內 it 名稱以「中文語系」開頭的 regression guard（見 test-plan），以及既有 `nextjs-pickball/tests/e2e/specs/scoreboard.spec.ts`、`scoreboard-binding.spec.ts`

#### Scenario: 英文計分板頁不含中日韓字元

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/en/scoreboard`，打出一分、按重置開啟確認框
- **THEN** `body` 內 `header` 以外的可見文字與所有按鈕的 accessible name 不含中日韓字元（計分板頁沒有 `main` landmark；navbar 所在的 `header` 先排除），「Won rally +」可見
- **驗收**：`nextjs-pickball/tests/e2e/i18n/scoreboard.spec.ts`，test 名稱「英文計分板的面板、設定列與對話框為英文且不含中日韓字元」（E2E 驗收，合併前 gate）

#### Scenario: 計分板的允許項目只剩逐檔永久項目

- **WHEN** 讀取寫死漢字的允許清單
- **THEN** 沒有 `removeIn` 為 `i18n-scoreboard` 的項目；涵蓋 `nextjs-pickball/components/scoreboard/` 的項目為零；涵蓋 `nextjs-pickball/lib/scoreboard/` 的項目恰為 `storage.ts`、`match-slots.ts`、`missing-player.ts` 三個逐檔項目且 `removeIn` 皆為 `null`
- **驗收**：`nextjs-pickball/i18n/hardcoded-han-scoreboard.test.ts`，it 名稱「計分板的允許項目只剩 3 個逐檔永久項目且沒有待 i18n-scoreboard 移除的項目」
