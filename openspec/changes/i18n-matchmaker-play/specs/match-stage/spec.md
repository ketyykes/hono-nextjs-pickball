# Specification: match-stage

## ADDED Requirements

### Requirement: 對戰頁與區段導覽依語系呈現

matchmaker 區段導覽（`MatchmakerTabs`）的 `aria-label` 與五個分頁名稱、對戰頁的標題與說明、空白球場（`EmptyStage`）與本輪無場次（`EmptyMatches`）的標題、說明、按鈕與連結文字 SHALL 取自翻譯檔（`matchmakerNav`、`matchStage`）：`/en` 顯示英文，`/` 與變更前逐字相同。分頁的 `href` 與 active 判定不變；`lib/matchmaker/section-nav.ts` 回傳 `labelKey`，由元件翻譯（見 `i18n`「對戰分配區段的邏輯模組只回傳翻譯 key」）。

#### Scenario: 英文語系的區段導覽

- **GIVEN** 測試語系為 `en`，目前路徑為 `/matchmaker`
- **WHEN** 渲染 `MatchmakerTabs`
- **THEN** 導覽的可及名稱為 `en.json` 的 `matchmakerNav.ariaLabel`；五個連結文字依序為 `matchmakerNav.tabs` 的 `play`、`players`、`history`、`data`、`stats` 英文值；第一個連結帶 `aria-current="page"`；整個導覽的文字不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/MatchmakerTabs.en.test.tsx`，it 名稱「英文語系下區段導覽的可及名稱與五個分頁名稱為英文」

#### Scenario: 中文分頁清單與 active 判定不變

- **WHEN** 以 `/matchmaker` 與 `/matchmaker/stats` 呼叫 `matchmakerSectionTabs`，並以 `tests/zh-text/section-nav.ts` 換回中文名稱
- **THEN** 結果與變更前相同：依序為對戰、參賽者、歷史、資料、統計五筆，`href` 與 active 不變
- **驗收**：`nextjs-pickball/lib/matchmaker/section-nav.test.ts`，it 名稱「目前路徑對應的分頁為 active，其餘分頁為非 active」「分頁清單依序為對戰、參賽者、歷史、資料與統計五筆」「統計頁路徑下只有統計分頁為 active」

#### Scenario: 英文對戰頁的標題與空白球場

- **GIVEN** 前後端 dev server 皆已啟動；訪客的本機名單為空，沒有本機回合
- **WHEN** 開啟 `/en/matchmaker`
- **THEN** 頁面標題與說明、區段導覽、空白球場的標題與說明、「加入參賽者」連結皆為 `en.json` 的值；這些區塊的文字不含中日韓字元
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-play.spec.ts`，test 名稱「英文對戰頁的標題、區段導覽與空白球場為英文」（E2E 驗收，合併前 gate）

### Requirement: 本輪設定控制項依語系呈現

`RoundControls` 的群組標籤與 `aria-label`、場地數加減按鈕、對戰方式選項、計時選項（含不計時）、開始計時、產生本輪對戰、重設／再排、人數不足說明，以及目標分數與計時的鎖定原因 SHALL 取自翻譯檔。英文的計時選項與人數不足說明 MUST 以 ICU plural 處理單複數；對戰方式以列舉值經 ICU select 取字，SHALL NOT 以 `FORMAT_LABEL` 拼句。元件 SHALL NOT 匯入 `labels.ts` 的中文標籤；目標分數是否鎖定仍依 `isTargetScoreLocked` 的 `locked`，顯示的原因改取翻譯檔。

#### Scenario: 英文語系下本輪設定的標籤與選項

- **GIVEN** 測試語系為 `en`，尚無回合，可出場人數足夠
- **WHEN** 渲染 `RoundControls`
- **THEN** 對戰方式、目標分數、計時三個 radiogroup 的可及名稱，場地數標籤與加減按鈕的可及名稱，對戰方式兩個選項，計時四個選項（`10 minutes` 等，第一個為不計時），以及產生本輪對戰按鈕，都是 `en.json` 的值；元件文字不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.en.test.tsx`，it 名稱「英文語系下本輪設定的群組標籤、選項與操作按鈕為英文」

#### Scenario: 英文語系下人數不足說明的單複數

- **GIVEN** 測試語系為 `en`
- **WHEN** 以單打、可出場 1 人渲染；再以雙打、可出場 3 人渲染
- **THEN** 兩次的說明分別等於以 `{ format: "singles", required: 2, available: 1 }` 與 `{ format: "doubles", required: 4, available: 3 }` 渲染 `matchStage.controls.insufficientPlayers` 的英文結果；前者的可出場人數為單數形、後者為複數形；兩者皆不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.en.test.tsx`，it 名稱「英文語系下人數不足說明依對戰方式與人數呈現英文單複數」

#### Scenario: 英文語系下的鎖定原因

- **GIVEN** 測試語系為 `en`，目前回合已有一場完成
- **WHEN** 渲染 `RoundControls`
- **THEN** 目標分數區塊顯示 `matchStage.controls.targetScoreLocked` 的英文值；計時區塊顯示 `matchStage.controls.timerLocked` 的英文值
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.en.test.tsx`，it 名稱「英文語系下計分已開始時目標分數與計時的鎖定原因為英文」

#### Scenario: 中文本輪設定逐字不變

- **GIVEN** 測試語系為 `zh-TW`
- **WHEN** 執行既有的本輪設定測試
- **THEN** 選項文字、計時選項、人數不足說明與兩種鎖定原因與變更前逐字相同
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「計時選項為不計時／10／15／20 分鐘且預設選中不計時」「可出場人數不足一場時產生按鈕 disabled 並顯示繁體中文原因」「本輪已開始計分時目標分數選擇器 disabled 並顯示鎖定原因」「本輪已開始計分時計時控制項 disabled 並顯示鎖定原因」

### Requirement: 場地卡依語系呈現

`CourtCard`、`ScoreEntry`、`PlayerTile` 的下列文字 SHALL 取自翻譯檔：
- 場地標題、隊名、勝與平手標籤、雙打組成標示、計分中標示。
- 計分板入口（繼續計分、進入計分板）與建立計分板失敗訊息。
- 換人操作的文字與可及名稱。
- 比分輸入的標籤與送出按鈕。
- 性別、強度標示，以及觸頂、觸底標示。

`/en` 顯示英文，`/` 與變更前逐字相同。隊名、雙打組成、平手與性別以列舉值向 `matchmakerLabels` 取字，SHALL NOT 匯入 `labels.ts` 的中文標籤。完成時間（`HH:mm`）與強度分數（兩位小數）與語系無關，格式維持原狀。

#### Scenario: 英文語系下場地標題、隊名與勝負標籤

- **GIVEN** 測試語系為 `en`；一場已完成的單打（第一隊勝），以及一場平手的已完成場次
- **WHEN** 渲染 `CourtCard`
- **THEN** 場地標題、兩隊隊名、勝標籤、平手標籤皆為 `en.json` 的值；場地卡文字除球員姓名外不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.en.test.tsx`，it 名稱「英文語系下場地標題、隊名、勝與平手標籤為英文」

#### Scenario: 英文語系下雙打組成標示

- **GIVEN** 測試語系為 `en`
- **WHEN** 依序以組成為 `mixed`、`mens`、`womens`、`general` 的雙打場次渲染 `CourtCard`
- **THEN** 組成標示依序為 `matchmakerLabels.doublesComposition` 四個 key 的英文值
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.en.test.tsx`，it 名稱「英文語系下雙打組成標示為英文」

#### Scenario: 英文語系下計分板入口、計分中標示與換人操作

- **GIVEN** 測試語系為 `en`；一場有計分板槽的 pending 場次、一場沒有槽的 pending 場次；休息名單沒有可換的人
- **WHEN** 渲染 `CourtCard`
- **THEN** 有槽的場次顯示計分中標示與「繼續計分」的英文值；沒有槽的場次顯示「進入計分板」的英文值；換人觸發器的可及名稱為以球員姓名渲染 `matchStage.court.swapTriggerNoCandidate` 的英文結果
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.en.test.tsx`，it 名稱「英文語系下計分板入口、計分中標示與換人操作為英文」

#### Scenario: 英文語系下比分輸入與球員格

- **GIVEN** 測試語系為 `en`；一場 pending 單打，其中一位球員強度為 8.00
- **WHEN** 渲染 `CourtCard`
- **THEN** 兩個比分欄位的標籤依序為以 `team` 為 `teamA`、`teamB` 渲染 `matchStage.scoreEntry.teamScore` 的英文結果，送出按鈕為英文；球員格的性別、強度字樣與已達上限標示為英文，強度數字仍為 `8.00`
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.en.test.tsx`，it 名稱「英文語系下比分輸入與球員格的性別、強度與觸頂標示為英文」

#### Scenario: 中文場地卡逐字不變

- **GIVEN** 測試語系為 `zh-TW`
- **WHEN** 執行既有的場地卡測試
- **THEN** 隊名、組成標示、平手、換人可及名稱（例如「替 王小明 換人（無可換之人）」）與變更前逐字相同
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「雙打場次顯示男雙女雙混雙或一般雙打的組成標示」「休息名單無 active 球員可換時換人操作停用並顯示無可換之人」

### Requirement: 休息名單與計時提示依語系呈現

`MatchStage` 的休息名單標題、`RestingPanel` 的休息次數與兩種空名單文案、`RoundTimerBanner` 的時間到大字與提示 SHALL 取自翻譯檔，`/en` 顯示英文，`/` 與變更前逐字相同。英文休息次數 MUST 以 ICU plural 處理單複數。`RoundTimerBanner` SHALL NOT 匯入 `ROUND_TIMER_EXPIRED_MESSAGE`；倒數的 `mm:ss` 格式與語系無關，維持原狀。

#### Scenario: 英文語系下休息次數的單複數

- **GIVEN** 測試語系為 `en`；休息名單兩人，休息次數分別為 1 與 3
- **WHEN** 渲染 `RestingPanel`
- **THEN** 兩人的休息次數分別等於以 `count` 為 1 與 3 渲染 `matchStage.resting.restCount` 的英文結果，前者為單數形、後者為複數形
- **驗收**：`nextjs-pickball/components/matchmaker/RestingPanel.en.test.tsx`，it 名稱「英文語系下休息次數以英文單複數呈現」

#### Scenario: 英文語系下休息名單為空的兩種文案

- **GIVEN** 測試語系為 `en`
- **WHEN** 以空休息名單、`hasActivePlayers` 為 `true` 渲染；再以 `false` 渲染
- **THEN** 依序顯示 `matchStage.resting.allPlaying` 與 `matchStage.resting.allPaused` 的英文值
- **驗收**：`nextjs-pickball/components/matchmaker/RestingPanel.en.test.tsx`，it 名稱「英文語系下休息名單為空時區分全員出場與全員暫停出場的英文文案」

#### Scenario: 英文語系下時間到提示

- **GIVEN** 測試語系為 `en`；計時已到期
- **WHEN** 渲染 `RoundTimerBanner`
- **THEN** `role="alert"` 內顯示 `matchStage.timer.expiredTitle` 與 `matchStage.timer.expiredMessage` 的英文值，不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/RoundTimerBanner.en.test.tsx`，it 名稱「英文語系下時間到大字與提示為英文」

#### Scenario: 中文休息名單與計時提示逐字不變

- **GIVEN** 測試語系為 `zh-TW`
- **WHEN** 執行既有的休息名單與計時提示測試
- **THEN** 文案與變更前逐字相同
- **驗收**：`nextjs-pickball/components/matchmaker/RestingPanel.test.tsx`，it 名稱「休息名單顯示姓名顏色標記與累計休息次數」「休息名單為空時區分本輪全員出場與全員暫停出場兩種文案」；`nextjs-pickball/components/matchmaker/RoundTimerBanner.test.tsx`，it 名稱「時間到時顯示帶 role alert 的時間到大字與繁體中文提示文案」

### Requirement: 英文對戰頁在手機寬度不溢出

`/en/matchmaker` 在 320px 與 375px 寬的視窗中，若畫面有雙打場次、休息名單與本輪設定，頁面 SHALL NOT 出現水平捲動，也就是 `document.documentElement.scrollWidth` 不大於 `clientWidth`。本輪設定的按鈕、計分板入口與換人觸發器的文字 SHALL NOT 超出自身外框，也就是元素的 `scrollWidth` 不大於 `clientWidth`。英文字串比中文長，本條以 E2E 把關。

#### Scenario: 英文對戰頁在窄螢幕不溢出

- **GIVEN** 前後端 dev server 皆已啟動；訪客的本機名單有 5 位英文姓名的參賽者，本機回合含一場雙打未完成場次，一人休息
- **WHEN** 以 320px 與 375px 寬開啟 `/en/matchmaker`
- **THEN** 兩種寬度下頁面都沒有水平捲動；本輪設定區與場地卡內的每個按鈕與換人觸發器都沒有文字溢出
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-play.spec.ts`，test 名稱「英文對戰頁在 320 與 375 寬度下不產生水平捲動且按鈕文字不溢出」（E2E 驗收，合併前 gate）

#### Scenario: 英文對戰頁的場地卡與本輪設定不含中日韓字元

- **GIVEN** 同上一個 Scenario 的名單與回合
- **WHEN** 以桌面寬度開啟 `/en/matchmaker`
- **THEN** 區段導覽、頁面標題區、本輪設定區、場地卡與休息名單的文字都不命中 `CJK_PATTERN`。匯出與列印區塊屬 change `i18n-matchmaker-data`，不在本檢查內
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-play.spec.ts`，test 名稱「英文對戰頁的本輪設定、場地卡與休息名單為英文」（E2E 驗收，合併前 gate）
