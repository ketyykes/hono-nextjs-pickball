# Specification: match-stage

## ADDED Requirements

### Requirement: 尚未開打的計分板槽對齊該輪設定

進入計分板時，若該場已有計分板槽且 `status === "setup"`（與「開始計分後鎖定本輪目標分數」判定「尚未開始」的條件相同），而槽的 `targetScore` 或 `scoringMode` 與該輪不同，系統 MUST 在導向前把這兩項換成該輪的值並重建初始狀態（發球員編號等衍生欄位隨之重算）；先發球方、球員顯示資訊、場地編號與對戰方式 MUST 保留。兩項皆相同時 SHALL NOT 重寫；`status !== "setup"` 的槽 SHALL NOT 變更。判定與重建 MUST 由 `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 的純函式 `alignSetupSlot(existing, seed)` 提供（不需對齊時回傳 `null`），本機的 `ensureMatchSlot` 與雲端入口共用，SHALL NOT 各寫一份。對齊只發生在入口，已開著的計分板頁不會自動更新。

#### Scenario: 未開打的槽對齊目標分數與計分方式

- **GIVEN** 某場的槽為 `"setup"`、11 分制、發球得分制、雙打；該輪已改為 15 分制、落地得分制
- **WHEN** 以該輪建立的 seed 呼叫 `ensureMatchSlot`
- **THEN** 回傳值與 `scoreboard:matches:v1` 內該場的 `targetScore` 為 15、`scoringMode` 為 `"rally"`、`serverNumber` 為 1、`isFirstServiceOfGame` 為 `false`，`status` 仍為 `"setup"`、比分 0-0
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「尚未開打的槽再次進入時對齊該輪的目標分數與計分方式」

#### Scenario: 對齊時保留先發球方與球員顯示資訊

- **GIVEN** 某場的槽為 `"setup"`、先發球方已改為對方、場地編號 3、含球員顯示資訊；該輪的目標分數已不同，seed 的球員顯示資訊為另一組內容
- **WHEN** 呼叫 `ensureMatchSlot`
- **THEN** 結果的 `firstServer` 與 `servingTeam` 皆為 `"them"`，`teamPlayers`、`courtNumber`、`mode`、`matchId` 與原槽相同，`targetScore` 為該輪的值
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「對齊時保留先發球方、球員顯示資訊與場地編號」

#### Scenario: 設定相同時不重寫

- **GIVEN** 某場的槽為 `"setup"`，目標分數與計分方式與該輪相同
- **WHEN** 呼叫 `ensureMatchSlot`
- **THEN** 回傳原槽的內容，且沒有對 `scoreboard:matches:v1` 進行寫入
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「該輪設定與槽相同時不重寫槽」

#### Scenario: 不需對齊時 alignSetupSlot 回傳 null

- **WHEN** 分別以「已開打（`"playing"`）且設定不同」「已結束（`"finished"`）且設定不同」「`"setup"` 且設定相同」的槽呼叫 `alignSetupSlot`
- **THEN** 三者皆回傳 `null`
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「alignSetupSlot 對已開打或設定相同的槽回傳 null」

#### Scenario: 進過計分板但未開打的場次改設定後再進入採用新設定

- **GIVEN** 訪客產生 11 分制、發球得分制的一輪，進入第一場的計分板後不打球，返回對戰頁
- **WHEN** 把本輪改為 15 分制、落地得分，再進入同一場的計分板
- **THEN** 設定列顯示「本輪落地 15 分制」，隊伍面板名稱行含「落地 15 分制」
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「進過計分板但未開打的場次改了本輪設定後再進入採用新設定」（E2E 驗收，合併前 gate）

## MODIFIED Requirements

### Requirement: 場地區塊的計分板入口

對戰頁的每個場地區塊 SHALL 提供「進入計分板」入口，作為 `prd.md` 6.3 兩條比分來源中「場邊計分」那一條的起點。手動輸入比分的既有入口 MUST 原樣保留並可獨立完成一場——它是必要的 fallback（主持人可能在其他工具計分、臨時換人代打或賽後補登），SHALL NOT 因為計分板入口存在而被移除或隱藏（`prd.md` 6.3）。

點擊入口時系統 MUST 依序完成兩件事，且順序不可對調：

1. **寫入該場的計分板初始狀態（seed）** 至分槽 `scoreboard:matches:v1`：`matchId` 為該場次 id、`targetScore` 取自**該輪**的 `targetScore`、`mode` 取自該輪的對戰方式（單打／雙打）、`firstServer` 為預設值、`teamPlayers` 為兩隊球員的姓名與雙色漸層顯示資訊（見下方「隊伍球員顯示資訊」段落）。**該 `matchId` 已有條目時 SHALL NOT 以 seed 覆蓋**——覆蓋會讓「未完成的計分進度可離開後再進入接續」（`prd.md` 13.4）失效，且失效方式是靜默的分數歸零。條目已開始計分（`status !== "setup"`）時 MUST 原樣保留；仍為 `"setup"` 時只依「尚未開打的計分板槽對齊該輪設定」對齊該輪的目標分數與計分方式。
2. **導向 `/scoreboard?match=<matchId>`**。

先寫 seed 再導向是**必要順序**：計分板以「分槽有無該條目」判定綁定是否有效（見 `scoreboard` capability 的「對戰場次綁定與失效處理」Requirement），先導向會讓使用者看到一瞬間的「場次已失效」畫面。

隊伍對應 MUST 為：該場的**第一隊**對應計分板的 `us`（顯示為「我方」）、**第二隊**對應 `them`（顯示為「對方」）。此對應 MUST 由單一具名常數或函式表達並同時供入口與回填使用，SHALL NOT 在兩處各寫一次——兩處若不一致，回填的比分會左右顛倒，而比分本身仍是合法數字，任何驗證都攔不下來。

**已完成的場次 SHALL NOT 提供計分板入口**（`prd.md` 6.5：已完成場次不得再次送出相同比分）。

**隊伍球員顯示資訊**：`teamPlayers` 的 `us`／`them` 兩個陣列 MUST 分別為該場第一隊／第二隊的球員顯示資料，人數依對戰方式而定（單打各 1 筆、雙打各 2 筆），每筆 MUST 含該員姓名、`colorFrom`／`colorTo` 雙色漸層與前景文字色。前景文字色 MUST 於 seed 建立時以 `nextjs-pickball/lib/matchmaker/colors.ts` 的 `pickTextColor` 依該員的 `colorFrom`／`colorTo` 算好存入，SHALL NOT 由 `scoreboard` capability 重新計算——`scoreboard` capability 不得 import `lib/matchmaker/` 的既有單向相依（`matchmaker-scoreboard-binding` design Decision 2）因此必須維持，前景色只能由建立 seed 的這一端算好交過去。

回合僅保存球員 id（`RoundTeam.playerIds`），姓名與顏色須由傳入的名單解析。若某 id 在名單中找不到（該員已被移除），該筆球員顯示資料 MUST 以可判讀的替代文字與中性色呈現，SHALL NOT 拋錯、SHALL NOT 使該隊少一筆——跳過會讓雙打面板變成一人一格，使主持人誤以為排錯對戰（`prd.md` 第 11 節的錯誤處理精神）。此判斷與 `visual-export` capability 「名單中找不到球員時以替代文字呈現」的既有判斷同構，但兩者各自獨立實作，不跨 capability import（沿用 `matchmaker-scoreboard-binding` design Decision 6「各自實作而不跨 change import」的既有慣例）。

實作位於 M5 既有的場地區塊元件與 `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`（seed 建立、`ensureMatchSlot` 與隊伍對應的純函式層）。導向的對戰頁路由 MUST 取用 M5 既有的路由常數，SHALL NOT 另行寫死字串。

#### Scenario: 進入計分板時建立 seed 並帶入該輪目標分數

- **GIVEN** 目前回合為 15 分制、雙打，場地 2 的對戰尚未開始計分
- **WHEN** 使用者按下場地 2 的「進入計分板」
- **THEN** `scoreboard:matches:v1` 新增該場次的條目，其 `targetScore` 為 15、`mode` 為 `"doubles"`、`matchId` 為該場次 id、分數為 0-0、`status` 為 `"setup"`
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「seed 帶入該輪的 targetScore 與對戰方式且分數自 0-0 起手」

#### Scenario: 已有進度時再次進入不覆蓋

- **GIVEN** 場地 2 的計分板槽已有進度（8-5、`status === "playing"`）
- **WHEN** 使用者再次按下場地 2 的「進入計分板」
- **THEN** 該條目的分數、history 與 `targetScore` 完全不變，SHALL NOT 被 seed 覆蓋
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「已有進度的場次再次進入時保留既有進度不覆蓋」

#### Scenario: 隊伍對應為第一隊 us、第二隊 them

- **WHEN** 建立某場的 seed 並於回填時把計分板比分轉回該場的兩隊分數
- **THEN** `scores.us` 對應第一隊、`scores.them` 對應第二隊，來回轉換後兩隊分數與原輸入一致
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「第一隊對應 us、第二隊對應 them，來回轉換不顛倒」

#### Scenario: 已完成場次不提供計分板入口

- **GIVEN** 場地 1 的對戰已完成（已有最終比分與勝方）
- **WHEN** 檢視該場地區塊
- **THEN** 不出現「進入計分板」入口
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「已完成場次不顯示進入計分板入口」

#### Scenario: 手動輸入路徑不受影響

- **GIVEN** 某場尚未完成
- **WHEN** 使用者不經計分板，直接於該場地區塊填入兩隊比分並送出
- **THEN** 該場照常完成、評分更新並寫入歷史，流程與本次變更前一致
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「手動輸入比分的路徑仍可獨立完成一場」

#### Scenario: seed 依對戰方式帶入對應人數的球員顯示資訊

- **WHEN** 分別以單打與雙打的場次呼叫 seed 建立函式
- **THEN** 單打的 `teamPlayers.us`／`teamPlayers.them` 各為 1 筆，雙打的各為 2 筆，且每筆的姓名與 `match.teams` 對應隊伍的 `playerIds` 依序一致
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「seed 依對戰方式帶入對應人數的球員顯示資訊：單打 1 人、雙打 2 人」

#### Scenario: 球員顯示資訊的前景色由 pickTextColor 決定

- **WHEN** 某位球員的 `colorFrom` 與 `colorTo` 為兩個相異 hex 色碼
- **THEN** seed 中該員的球員顯示資料帶有這兩個色碼，且其 `foreground` 等於直接呼叫 `pickTextColor(colorFrom, colorTo)` 的回傳值（不硬寫顏色字串）
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「球員顯示資訊的前景色等於 pickTextColor 的回傳值」

#### Scenario: 名單中找不到球員時以替代文字呈現

- **WHEN** 某場次某隊的 `playerIds` 中有一個 id 不存在於傳入的名單
- **THEN** 該筆球員顯示資料以可判讀的替代文字與中性色呈現，該隊其餘球員與另一隊照常輸出，呼叫不拋出例外
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「名單中找不到該球員時球員顯示資訊以替代文字呈現且不拋錯」

### Requirement: 計分板入口的 seed 帶入該輪計分方式

進入計分板時建立的 seed（`buildMatchSlotSeed`，見「場地區塊的計分板入口」）MUST 以該輪的 `scoringMode` 作為計分板初始狀態的 `scoringMode`，使同一輪所有場地以相同的計分方式計分。已有條目時依「場地區塊的計分板入口」處理：已開始計分者原樣保留，仍為 `"setup"` 者依「尚未開打的計分板槽對齊該輪設定」對齊目標分數與計分方式。回填比分的流程不因計分方式而異。

#### Scenario: seed 帶入計分方式

- **GIVEN** 目前回合為落地得分制、雙打
- **WHEN** 建立某場的 seed
- **THEN** seed 的 `scoringMode` 為 `"rally"`、`serverNumber` 為 1、`isFirstServiceOfGame` 為 `false`；發球得分制的回合則為 `"sideOut"`、2、`true`
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「seed 帶入該輪的計分方式」

#### Scenario: 落地得分制的回合在計分板以落地得分制計分並回填

- **GIVEN** 本輪為落地得分制、11 分制
- **WHEN** 進入某場的計分板（預設我方先發），按對方的「贏這球+」11 次，再返回對戰頁
- **THEN** 計分板在第 11 次後以 0：11 結束（發球得分制下第一球只會換發，11 次後是 0：10 且未結束），對戰頁該場顯示為已完成且比分為 0：11
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「落地得分制的回合進入計分板後以落地得分制計分並回填比分」（E2E 驗收，合併前 gate）
