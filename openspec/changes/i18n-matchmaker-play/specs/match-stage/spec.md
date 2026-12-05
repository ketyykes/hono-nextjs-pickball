# Specification: match-stage

## MODIFIED Requirements

### Requirement: 計時器顯示與時間到提示

對戰頁 SHALL 提供「開始計時」操作入口與倒數顯示，實作為新元件
`nextjs-pickball/components/matchmaker/RoundTimerBanner.tsx`，由
`nextjs-pickball/app/[locale]/matchmaker/page.tsx` 掛載並傳入 `round?.timer ?? null`。
掛載 SHALL NOT 外包一層「目前回合是否存在」的條件式——該元件自行處理 `timer` 為 `null`
（不計時）與 `startedAt` 為 `null`（尚未開始）兩種早退並回傳 `null`，畫面結果相同；
而外包條件式會在回合有無之間製造 unmount／remount，把「同一次到期只播一次」所倚賴的
`useRef` 旗標清掉。

「開始計時」按鈕 MUST 位於 `RoundControls.tsx` 的計時設定區塊，**僅在**本輪已設定計時長度
（`timer !== null`）且尚未開始（`timer.startedAt === null`）時才顯示且可點擊，點擊 MUST
委派 `round-lifecycle` 的 `startTimer` 入口（經 `hooks/useRoundStore.ts` 接線）。`timer`
為 `null`（不計時）或已開始時，MUST **不顯示**該按鈕，SHALL NOT 顯示一顆恆為 `disabled`
且無說明文字的按鈕——這與目標分數選擇器「`disabled` 必須解釋原因」的精神不同：「開始計時」
是一次性操作而非持續可見的設定，不計時模式下永遠沒有「開始」這個動作可做，顯示一顆說明不出
理由的 `disabled` 按鈕反而製造疑惑。

倒數顯示 MUST 呈現剩餘時間的 `mm:ss`（`nextjs-pickball/lib/matchmaker/round-timer.ts` 的
`formatRemaining`），每秒更新一次，更新來源 MUST 為
`nextjs-pickball/hooks/useRoundTimer.ts`——本 hook 是本 change 唯一以 `setInterval`
持續取樣目前時間的位置，`round-timer.ts` 與其餘元件 SHALL NOT 各自另起計時器或直接讀取
目前時間。`startTimer` 的一次性 `now` 由 `useRoundStore` 注入（比照既有
`generateRound`／`submitScore`），不受本條約束。

倒數期間的畫面更新 SHALL NOT 使用 `aria-live`——每秒宣讀一次剩餘秒數對螢幕報讀器使用者是
干擾而非幫助。時間到（剩餘秒數為 `0`）時 MUST 改為顯示大字「時間到」與繁體中文提示文案
「時間到：領先者勝，同分可直接送出平手」（兩者 SHALL 取自翻譯檔 `matchStage.timer.expiredTitle` 與
`matchStage.timer.expiredMessage`，英文語系顯示對應英文；`RoundTimerBanner` SHALL NOT 匯入
`packages/pickball-core/src/matchmaker/labels.ts` 的 `ROUND_TIMER_EXPIRED_MESSAGE`），並 MUST 以 `role="alert"` 呈現使讀屏能即時播報。

該提示文案 MUST 與 `round-lifecycle` 目前實際接受的送出行為一致：計時回合的同分**可以直接
送出並永久記為平手**，因此文案 SHALL NOT 要求主持人再加賽（例如「平手請再打一球」）——
再打一球會讓最終送出的比分不再是時間到當下的比分，與計時制的意義相反。文案開頭的
「時間到：」前綴 MUST 保留，既有 E2E 以該子字串定位此區塊。文案中的「平手」二字是句子的一
部分，SHALL NOT 以樣板字串或翻譯參數拼接 `DRAW_LABEL`——`DRAW_LABEL` 的語意是「某一場的結果標籤」，
與本句的敘述用字不是同一件事，綁在一起會讓其中一邊改字時意外波及另一邊。

時間到的瞬間 MUST 播放一段由 Web Audio API 產生的短提示音，實作為例外層純瀏覽器 API 呼叫
`nextjs-pickball/lib/matchmaker/round-timer-sound.ts`（無分支決策，比照
`nextjs-pickball/lib/matchmaker/scene-canvas.ts` 的既有分層先例，以 E2E 驗收），SHALL NOT
加入任何音檔資產或第三方音效相依。同一次時間到 MUST 只播放一次，SHALL NOT 隨每次畫面重新
渲染而重複播放。

時間到的視覺呈現 MUST 為**靜態**文字，SHALL NOT 使用任何閃爍或脈動動畫——不製造動畫即完整
滿足「動態效果須尊重使用者的 `prefers-reduced-motion` 偏好」的精神（`prd.md` 12.5），
優於「先加一個動畫、再想辦法在 reduced motion 下關掉」的做法。

時間到 MUST NOT 自動結束任何場次或改變任何場次的 `status`——時間到只是提示，勝負仍由主持人
送出比分決定，`round-lifecycle` 既有的完成流程（手動輸入與計分板回填皆同）不受影響。

#### Scenario: 已設定計時長度且尚未開始時顯示開始計時按鈕

- **GIVEN** 回合已產生，`timer` 為 `{ durationMinutes: 10, startedAt: null }`
- **WHEN** 檢視 `RoundControls` 的計時區塊
- **THEN** 顯示「開始計時」按鈕且未帶 `disabled` 屬性
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「已設定計時長度且尚未開始時顯示可點擊的開始計時按鈕」

#### Scenario: 不計時或已開始時不顯示開始計時按鈕

- **WHEN** `timer` 為 `null`，或 `timer.startedAt` 已有值
- **THEN** 「開始計時」按鈕皆不存在於畫面中
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「不計時或計時已開始時不顯示開始計時按鈕」

#### Scenario: 點擊開始計時委派 startTimer

- **WHEN** 點擊「開始計時」
- **THEN** 注入的 `startTimer` 被呼叫一次
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「點擊開始計時會呼叫注入的 startTimer 一次」

#### Scenario: 倒數期間顯示剩餘時間且每秒遞減

- **GIVEN** `timer` 為 `{ durationMinutes: 10, startedAt: <目前時間> }`
- **WHEN** 經過 30 秒
- **THEN** 畫面顯示的剩餘時間從 `10:00` 遞減
- **驗收**：`nextjs-pickball/components/matchmaker/RoundTimerBanner.test.tsx`，it 名稱「倒數期間顯示 mm:ss 格式的剩餘時間且每秒遞減」

#### Scenario: 時間到顯示大字時間到與繁體中文提示

- **GIVEN** `timer` 已開始，且經過的時間達到 `durationMinutes`
- **WHEN** 檢視倒數顯示
- **THEN** 出現帶 `role="alert"` 的「時間到」大字與 `matchStage.timer.expiredMessage` 的文字
- **驗收**：`nextjs-pickball/components/matchmaker/RoundTimerBanner.test.tsx`，it 名稱「時間到時顯示帶 role alert 的時間到大字與繁體中文提示文案」

#### Scenario: 時間到提示文案說明同分可直接送出平手而非再打一球

- **GIVEN** `timer` 已開始，且經過的時間達到 `durationMinutes`
- **WHEN** 讀取 `role="alert"` 區塊內的提示文案文字
- **THEN** 文字含「同分」與「平手」，且不含「再打一球」
- **驗收**：`nextjs-pickball/components/matchmaker/RoundTimerBanner.test.tsx`，it 名稱「時間到提示文案說明同分可直接送出平手而非再打一球」

#### Scenario: 時間到播放提示音且同一次到期只播放一次

- **GIVEN** 注入的音效函式為可計數的假函式
- **WHEN** 計時由未到期轉為到期，且元件因其他狀態變動而重新渲染
- **THEN** 音效函式恰被呼叫一次
- **驗收**：`nextjs-pickball/components/matchmaker/RoundTimerBanner.test.tsx`，it 名稱「時間到時播放提示音，同一次到期不因重新渲染而重複播放」

#### Scenario: 計時到期不自動結束任何場次

- **GIVEN** 已產生一輪 10 分鐘計時的回合並開始計時
- **WHEN** 快轉至計時到期後，檢視各場地的場次狀態
- **THEN** 所有場次的狀態與到期前完全相同，仍可手動送出比分
- **驗收**：`nextjs-pickball/tests/e2e/specs/round-timer.spec.ts`，test 名稱「計時到期不自動結束任何場次，仍可手動送出比分」

#### Scenario: 開始計時後快轉至到期會顯示時間到並觸發一次提示音

- **GIVEN** 已產生一輪 10 分鐘計時的回合
- **WHEN** 點擊「開始計時」並以測試時鐘快轉至到期
- **THEN** 畫面出現帶 `role="alert"` 的「時間到」
- **AND** 已注入的 `AudioContext` 建構呼叫次數恰為 1
- **驗收**：`nextjs-pickball/tests/e2e/specs/round-timer.spec.ts`，test 名稱「開始計時後快轉至到期會顯示時間到並觸發一次提示音」

### Requirement: 對戰頁路由與 matchmaker 區段動線

系統 SHALL 於 `/matchmaker` 提供對戰頁（場次舞台），實作入口為
`nextjs-pickball/app/[locale]/matchmaker/page.tsx`。

matchmaker 區段（`/matchmaker` 與 `/matchmaker/players`）SHALL 共用同一個區段外框
`nextjs-pickball/app/[locale]/matchmaker/layout.tsx`，其中 MUST 包含區段導覽，使兩頁能互相切換，
並以 `aria-current="page"` 標示目前所在頁。SHALL NOT 只在對戰頁提供單向連結——
使用者建立名單後要回頭排對戰、排完對戰要回頭改名單，兩個方向都是常態動線。

區段導覽的分頁清單與 active 判定 MUST 抽為純函式
（`nextjs-pickball/lib/matchmaker/section-nav.ts`）並於該層 TDD，SHALL NOT 只寫在元件內——
依 `nextjs-pickball/CLAUDE.md` 的分層規範，元件的行為邏輯須下放到可單元測試的層級
（既有先例為 `lib/scoreboard/radio-navigation.ts`）。

本 change 新增第五個分頁「統計」（`/matchmaker/stats`），同樣掛載於同一個區段外框並顯示於
區段導覽，分頁清單與 active 判定沿用既有 `matchmakerSectionTabs()` 的推導方式
（`MATCHMAKER_SECTION_HREFS`／`MATCHMAKER_SECTION_LABEL_KEYS` 各新增一筆），SHALL NOT 另立
第二套判定邏輯。

#### Scenario: 對戰頁可經路由開啟

- **WHEN** 使用者開啟 `/matchmaker`
- **THEN** 顯示對戰頁的場次舞台區域，不出現 404
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「對戰頁可經 /matchmaker 開啟並顯示場次舞台」

#### Scenario: 區段導覽標示目前所在頁

- **WHEN** 以 `/matchmaker` 與 `/matchmaker/players` 兩個路徑分別呼叫分頁清單函式
- **THEN** 對應該路徑的分頁 `active` 為 `true`，另一個為 `false`
- **驗收**：`nextjs-pickball/lib/matchmaker/section-nav.test.ts`，it 名稱「目前路徑對應的分頁為 active，其餘分頁為非 active」

#### Scenario: 兩頁可互相切換

- **WHEN** 於對戰頁點擊區段導覽的「參賽者」，再於名單頁點擊「對戰」
- **THEN** 依序導向 `/matchmaker/players` 與 `/matchmaker`，兩頁皆顯示區段導覽
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「區段導覽可在對戰頁與參賽者名單頁之間來回切換」

#### Scenario: 統計分頁納入區段導覽並可點擊進入

- **WHEN** 於對戰頁點擊區段導覽的「統計」
- **THEN** 導向 `/matchmaker/stats`，且該分頁標示為 `aria-current="page"`
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「可由對戰頁的區段導覽點擊進入統計頁」

### Requirement: 目標分數選擇器

對戰頁 SHALL 提供目標分數選擇器，選項 MUST 為 11、15、21 三者，預設 MUST 為 11
（`prd.md` 6.3.1）。目標分數為**每輪設定**，同一輪的所有場地共用，於「產生本輪對戰」時
寫入該輪。

選擇器**是否鎖定** MUST 委派 `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 的鎖定判定
純函式（輸入為目前回合與計分板槽集合，輸出為布林值與繁體中文鎖定原因；判定條件見
`round-lifecycle` capability 的「開始計分後鎖定本輪目標分數」Requirement），SHALL NOT 在元件內
自行以「目前回合是否存在」判斷——鎖定條件在本次變更後同時取決於回合的場次狀態與計分板槽狀態，
兩處各判一次必然分岔，而分岔的失敗模式是「該鎖沒鎖」（本輪打到一半換分制）或「該開沒開」
（使用者無法在開打前修正誤選的分制，且沒有任何解除手段）。

鎖定生效時，選擇器 MUST 為 `disabled` 並顯示該輪已鎖定的目標分數，同時 MUST 顯示取自翻譯檔
`matchStage.controls.targetScoreLocked` 的鎖定原因（鎖定與否仍委派該純函式；`zh-TW` 為「本輪已開始計分，目標分數不可更改。」），SHALL NOT 只把控制項變灰而不
解釋原因（`prd.md` 12.3）。

**尚未鎖定時**（目前回合存在，但所有場次仍為 `pending`，且沒有任何計分板槽離開 `"setup"`）
選擇器 MUST 為 enabled；變更 MUST 委派回合 capability 的 `setTargetScore(round, n)`，
SHALL NOT 在 UI 層直接改寫回合物件。此為本次變更相對於前一版本行為的**放寬**：前一版採
「目前回合存在時一律鎖定」，其兩個前提（回合 capability 未承諾 `targetScore` 可事後修改、
且「開始計分」在當時無可觀察的定義）在本 milestone 皆已不成立——`setTargetScore` 已是回合
capability 的既有入口，計分板槽也讓「開始計分」有了明確且可觀察的判準。`prd.md` 6.3.1 的原文
（「該輪一旦有場次**開始計分**即不可更改」）因此得以逐字落實。

選擇器 MUST 以 `role="radiogroup"` + 三顆 `role="radio"`（帶 `aria-checked`）表達，並實作
WAI-ARIA APG 的 radio group 鍵盤模式：roving tabindex（僅選中項 `tabIndex=0`）、方向鍵
移動即選取並循環。索引計算 MUST 重用 `nextjs-pickball/lib/scoreboard/radio-navigation.ts`
的 `nextRadioIndex`，SHALL NOT 另寫一份。

目標分數的三個選項 MUST 取自回合 capability 匯出的具名常數（該 capability 的 Round schema
已把 `targetScore` 定為 `11 | 15 | 21`）。若該 capability 只匯出型別而沒有可迭代的選項清單，
MUST 於其模組補一個具名匯出再由本 capability 取用，SHALL NOT 在元件內另寫 `[11, 15, 21]`
字面量——matchmaker 側只能有一個來源。

#### Scenario: 選項為 11／15／21 且預設 11

- **WHEN** 尚無目前回合時檢視目標分數選擇器
- **THEN** 顯示 11、15、21 三個選項，`aria-checked="true"` 者為 11
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「目標分數選項為 11／15／21 且預設選中 11」

#### Scenario: 本輪已開始計分時鎖定

- **GIVEN** 目前回合的目標分數為 15，且該輪已開始計分（任一場次已完成，或任一計分板槽的 `status !== "setup"`）
- **WHEN** 檢視目標分數選擇器
- **THEN** 三顆選項皆帶 `disabled` 屬性，`aria-checked="true"` 者為 15
- **AND** 畫面顯示取自翻譯檔 `matchStage.controls.targetScoreLocked` 的鎖定原因（`zh-TW` 為「本輪已開始計分，目標分數不可更改。」）
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「本輪已開始計分時目標分數選擇器 disabled 並顯示鎖定原因」

#### Scenario: 回合存在但尚未開始計分時仍可更改

- **GIVEN** 目前回合存在、目標分數為 15，所有場次皆為 `pending`，且沒有任何計分板槽離開 `"setup"`
- **WHEN** 於目標分數選擇器選取 21
- **THEN** 三顆選項皆為 enabled，且回合 capability 的 `setTargetScore` 被以 `21` 呼叫一次
- **AND** 畫面不顯示鎖定說明
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「回合存在但尚未開始計分時目標分數選擇器 enabled 且變更委派 setTargetScore」

#### Scenario: 方向鍵導覽與 roving tabindex

- **GIVEN** 尚無目前回合、目標分數為 11
- **WHEN** 以 Tab 進入目標分數群組後按下方向鍵右鍵
- **THEN** 選取移到 15（移動即選取），且群組內僅選中項的 `tabIndex` 為 0
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「目標分數 radiogroup 支援方向鍵導覽與 roving tabindex」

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
