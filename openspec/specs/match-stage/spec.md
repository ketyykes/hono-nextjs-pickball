# match-stage Specification

## Purpose
定義「匹克球對戰分配機」對戰頁（`/matchmaker`）的畫面與操作：matchmaker 區段動線、本輪設定控制項（對戰方式、場地數、目標分數、計分方式、計時）及其鎖定與跟隨目前回合的規則、產生／重設／再排本輪的入口、單打 1x1 與雙打 2x2 的滿版色塊場地、休息名單、空白狀態、手動輸入比分、完成場次的呈現、換人操作、計時提示，以及進入計分板的入口與分槽對齊。本 capability 只負責呈現與操作入口；分配決策屬 `match-allocation`，回合狀態與比分驗證屬 `round-lifecycle`，評分計算屬 `match-rating`。響應式、無障礙與中英語系呈現也在本 capability 內。

## Requirements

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

### Requirement: 本輪設定控制項的預設值與範圍

對戰頁 SHALL 提供本輪設定控制項：對戰方式、場地數、計時。預設對戰方式 MUST 為單打、預設場地數
MUST 為 1、場地數合法範圍 MUST 為 1～8（含兩端）（`prd.md` 4.2、4.3、13.3）；預設計時 MUST
為不計時。

上述預設值與範圍 MUST 取自 `match-allocation` capability 已匯出的具名常數
（`DEFAULT_FORMAT`、`DEFAULT_COURT_COUNT`、`MIN_COURT_COUNT`、`MAX_COURT_COUNT`），
SHALL NOT 在 UI 層另行寫死——該 capability 的規格已明訂「SHALL 由本 capability 以具名常數
匯出，供上層 UI 取用，SHALL NOT 由 UI 各自寫死」。

場地數的加減與夾值 MUST 由純函式模組 `nextjs-pickball/lib/matchmaker/round-settings.ts`
承載並於該層 TDD。加減按鈕在觸及上下限時 MUST 為 `disabled`，SHALL NOT 讓超界值傳入分配
引擎——引擎對超界 `courtCount` 是拋錯而非夾值，UI 讓它有機會被觸發等於把程式錯誤丟給使用者。

對戰方式 MUST 只有單打與雙打兩個選項，SHALL NOT 出現任何以性別篩選出場人選的模式
（僅混雙／僅男雙／僅女雙），與 `prd.md` 4.2 的產品決策一致。

計時控制項 MUST 提供四個選項（不計時、10、15、20 分鐘），選項清單 MUST 取自
`round-lifecycle` capability 匯出的具名常數（`ROUND_TIMER_DURATION_OPTIONS`），
SHALL NOT 在元件內另寫一份 `[10, 15, 20]` 字面量。計時控制項的**是否鎖定**
MUST 與目標分數選擇器共用同一個判定——`nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`
的 `isTargetScoreLocked`（見 `round-lifecycle` capability 的「回合計時器」與「開始計分後
鎖定本輪目標分數」兩個 Requirement），SHALL NOT 在本 capability 為計時另判一次「是否已
開始計分」。鎖定生效時計時控制項 MUST 為 `disabled` 並顯示繁體中文鎖定原因，SHALL NOT
只把控制項變灰而不解釋——與目標分數選擇器的既有精神一致（`prd.md` 12.3）。

#### Scenario: 預設為單打與 1 個場地

- **WHEN** 建立一組全新的本輪設定
- **THEN** 對戰方式為 `DEFAULT_FORMAT`（單打）、場地數為 `DEFAULT_COURT_COUNT`（1）
- **AND** 這兩個值取自 `match-allocation` 匯出的常數而非字面量
- **驗收**：`nextjs-pickball/lib/matchmaker/round-settings.test.ts`，it 名稱「預設為單打與 1 個場地且取用分配引擎匯出的常數」

#### Scenario: 場地數加減夾在合法範圍內

- **WHEN** 對場地數 8 再加一、或對場地數 1 再減一
- **THEN** 結果仍分別為 8 與 1，且回報「不可再加」／「不可再減」
- **AND** 場地數 4 加一為 5、減一為 3
- **驗收**：`nextjs-pickball/lib/matchmaker/round-settings.test.ts`，it 名稱「場地數加減夾在 1～8 並回報是否已達邊界」

#### Scenario: 邊界時加減按鈕為 disabled

- **WHEN** 場地數為 1
- **THEN** 減號按鈕帶 `disabled` 屬性、加號按鈕可用
- **AND** 場地數為 8 時加號按鈕帶 `disabled` 屬性、減號按鈕可用
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「場地數為 1 時減號 disabled、為 8 時加號 disabled」

#### Scenario: 對戰方式只有單打與雙打

- **WHEN** 檢視對戰方式控制項的可選項目
- **THEN** 只有「單打」與「雙打」兩個選項，不存在任何性別限定模式
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「對戰方式只提供單打與雙打且無性別限定模式選項」

#### Scenario: 計時選項為不計時／10／15／20 分鐘且預設不計時

- **WHEN** 尚無目前回合時檢視計時控制項
- **THEN** 顯示不計時、10、15、20 分鐘四個選項，`aria-checked="true"` 者為不計時
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「計時選項為不計時／10／15／20 分鐘且預設選中不計時」

#### Scenario: 本輪已開始計分時計時設定鎖定

- **GIVEN** 目前回合的計時為 10 分鐘，且該輪已開始計分（任一場次已完成，或任一計分板槽的 `status !== "setup"`）
- **WHEN** 檢視計時控制項
- **THEN** 四顆選項皆帶 `disabled` 屬性，`aria-checked="true"` 者為 10 分鐘
- **AND** 畫面顯示繁體中文鎖定原因
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「本輪已開始計分時計時控制項 disabled 並顯示鎖定原因」

---

### Requirement: 產生本輪與重設／再排的操作入口

對戰頁 SHALL 提供「產生本輪對戰」主要操作入口。按下後 MUST 委派回合 capability 的產生
pipeline，SHALL NOT 在 UI 層重新實作候選排序、配對、重複迴避或評分——這些規則已由
`match-allocation` 與評分 capability 以純函式定型並逐條測試過，UI 複製一份等於製造第二個
真相來源（`prd.md` 6.1）。

「重設／再排」入口 MUST **只在**目前回合存在**且**仍有未完成場次時顯示；不符合此條件時
SHALL NOT 顯示（`prd.md` 6.2）。

可出場人數不足以組成一場（單打 < 2 人、雙打 < 4 人，含全員暫停出場與名單為空）時，
「產生本輪對戰」MUST 為 `disabled`，並 MUST 顯示繁體中文說明目前為何無法產生與該怎麼做，
SHALL NOT 只顯示技術錯誤碼或靜默無反應（`prd.md` 第 11 節、12.3）。

#### Scenario: 產生本輪委派回合 capability

- **WHEN** 可出場人數足夠時按下「產生本輪對戰」
- **THEN** 回合 capability 的產生函式被呼叫一次，並帶入目前的對戰方式、場地數與目標分數
- **AND** UI 自身不呼叫任何分配或評分函式
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「按下產生本輪對戰會以目前設定呼叫回合產生函式一次」

#### Scenario: 人數不足時停用並說明原因

- **WHEN** 對戰方式為雙打、可出場人數為 3
- **THEN** 「產生本輪對戰」帶 `disabled` 屬性
- **AND** 顯示繁體中文說明（指出雙打每場需 4 人、目前可出場人數，並提示可前往名單頁調整）
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「可出場人數不足一場時產生按鈕 disabled 並顯示繁體中文原因」

#### Scenario: 沒有可重排的場次時不顯示重設入口

- **WHEN** 目前回合不存在，或目前回合的所有場次皆已完成
- **THEN** 畫面上不存在「重設／再排」入口
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「無目前回合或場次全部完成時不顯示重設再排入口」

#### Scenario: 有未完成場次時顯示重設入口

- **WHEN** 目前回合存在且至少一場未完成
- **THEN** 顯示「重設／再排」入口，按下後委派回合 capability 的重排 pipeline
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「目前回合仍有未完成場次時顯示重設再排入口並委派回合 capability」

---

### Requirement: 單打場地的滿版色塊呈現

單打每場 MUST 以**兩個 1x1 方型色塊左右排列**呈現，SHALL NOT 使用傳統垂直卡片列表作為主要
對戰呈現（`prd.md` 7.1、7.2、13.3）。

每格 MUST 顯示該員的姓名、性別與強度分數三項資訊；背景 MUST 使用該員自訂的雙色漸層
（`colorFrom` → `colorTo`），前景文字色 MUST 由 `nextjs-pickball/lib/matchmaker/colors.ts`
的 `pickTextColor` 決定，SHALL NOT 另寫一套亮度判斷（`prd.md` 4.1.1）。

色塊的版面推導（每格屬於哪一隊、位於第幾列第幾欄）MUST 抽為純函式
（`nextjs-pickball/lib/matchmaker/stage-layout.ts`），色塊的樣式推導（漸層、前景色、完成
場次的減弱）MUST 抽為純函式（`nextjs-pickball/lib/matchmaker/tile-style.ts`），兩者皆於該層
TDD。

#### Scenario: 單打為兩格左右排列

- **WHEN** 以一場單打對戰呼叫版面推導函式
- **THEN** 回傳兩格，第一格屬第一隊、第二格屬第二隊，兩格同列（`row` 相同）、`column` 相異
- **驗收**：`nextjs-pickball/lib/matchmaker/stage-layout.test.ts`，it 名稱「單打回傳兩格且兩格同列左右相鄰分屬兩隊」

#### Scenario: 每格顯示姓名、性別與強度分數

- **WHEN** 渲染一場單打對戰
- **THEN** 每格內同時出現該員姓名、性別文字（男／女／其他）與兩位小數的強度分數
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「每個色塊顯示姓名、性別與強度分數」

#### Scenario: 色塊背景為雙色漸層且文字自動對比

- **WHEN** 以某位參賽者呼叫色塊樣式函式
- **THEN** `background` 為由 `colorFrom` 到 `colorTo` 的線性漸層
- **AND** `color` 等於 `pickTextColor(colorFrom, colorTo)` 的回傳值
- **驗收**：`nextjs-pickball/lib/matchmaker/tile-style.test.ts`，it 名稱「色塊背景為雙色漸層且前景取 pickTextColor 的結果」

#### Scenario: 不以垂直卡片列表呈現

- **GIVEN** viewport 為 1280x800，畫面上有一場單打對戰
- **WHEN** 量測兩個球員色塊的 boundingBox
- **THEN** 兩格的寬高比接近 1（容許 ±0.15），且兩格的垂直中心相同（左右排列而非上下堆疊）
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「單打場地為兩個接近正方形的色塊且左右排列」

---

### Requirement: 雙打場地的 2x2 色塊呈現

雙打每場 MUST 以**四個 1x1 方型色塊排成 2x2** 呈現，SHALL NOT 縮小為一般列表卡片
（`prd.md` 7.3、13.3）。

同一隊的兩格 MUST 相鄰於同一列：上排兩格為第一隊、下排兩格為第二隊，中央為隊伍比分與送出
控制區。此為 `prd.md` 7.3「對角或左右兩格代表同一隊」二選一的落地結果，選擇理由與被否決的
對角配置見 design Decision 4。

雙打場次 MUST 顯示由 `match-allocation` 產生的組成標示（男雙／女雙／混雙／一般雙打）。
該標示為**事後顯示用途**，SHALL NOT 被 UI 拿來影響任何選人或排列。

#### Scenario: 雙打為四格 2x2

- **WHEN** 以一場雙打對戰呼叫版面推導函式
- **THEN** 回傳四格，`row` 取值為 0 與 1 各兩格、`column` 取值為 0 與 1 各兩格
- **驗收**：`nextjs-pickball/lib/matchmaker/stage-layout.test.ts`，it 名稱「雙打回傳四格並排成 2x2」

#### Scenario: 同隊兩格位於同一列

- **WHEN** 以一場雙打對戰呼叫版面推導函式
- **THEN** 上排（`row` 為 0）兩格皆屬第一隊、下排（`row` 為 1）兩格皆屬第二隊
- **驗收**：`nextjs-pickball/lib/matchmaker/stage-layout.test.ts`，it 名稱「雙打上排兩格為第一隊下排兩格為第二隊」

#### Scenario: 顯示雙打組成標示

- **WHEN** 渲染一場 `doublesComposition` 為 `mixed` 的雙打對戰
- **THEN** 該場次顯示「混雙」文字標示
- **AND** `mens`／`womens`／`general` 分別顯示為「男雙」／「女雙」／「一般雙打」
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「雙打場次顯示男雙女雙混雙或一般雙打的組成標示」

---

### Requirement: 休息名單輔助區

對戰頁 SHALL 於輔助區域顯示本輪休息名單，每筆 MUST 至少包含姓名、顏色標記與該員目前的
累計休息次數（`prd.md` 7.4）。

休息名單為空時 MUST 顯示可判讀的空狀態文案，且「本輪全員出場」與「目前沒有任何可出場的
參賽者（全員暫停出場）」MUST 為**兩段不同的文案**——分配引擎不把暫停者列入休息名單
（`match-allocation` 的「暫停出場者不進入候選池」Requirement），因此兩種情況的休息名單
同樣為空，只給一段文案會讓使用者把「全員暫停」誤讀為「大家都上場了」。

#### Scenario: 休息名單顯示三項資訊

- **WHEN** 本輪有 2 人休息
- **THEN** 每筆顯示姓名、該員雙色漸層的顏色標記，以及「休息 N 次」的累計次數
- **驗收**：`nextjs-pickball/components/matchmaker/RestingPanel.test.tsx`，it 名稱「休息名單顯示姓名顏色標記與累計休息次數」

#### Scenario: 兩種空狀態文案不同

- **WHEN** 休息名單為空且仍有可出場參賽者
- **THEN** 顯示「本輪全員出場」類文案
- **AND** 休息名單為空且沒有任何可出場參賽者時，顯示另一段指出「全員暫停出場」的文案
- **驗收**：`nextjs-pickball/components/matchmaker/RestingPanel.test.tsx`，it 名稱「休息名單為空時區分本輪全員出場與全員暫停出場兩種文案」

---

### Requirement: 空白球場狀態

尚無目前回合時，對戰頁 MUST 顯示空白球場狀態，SHALL NOT 顯示任何假名單、假比分或假場次
（`prd.md` 7.5、13.1）。

空白狀態 MUST 提供操作入口，且入口內容依名單狀態分流：
- 已有可出場參賽者時 MUST 提供「建立第一輪」，按下即等同「產生本輪對戰」。
- 名單為空（或全員暫停出場）時 MUST 以「貼上接龍點名」為主要動作（見 `player-roster`「對戰頁的接龍點名入口」），
  並保留導向 `/matchmaker/players` 的「加入參賽者」為次要入口，
  SHALL NOT 只給一顆按不動的「建立第一輪」——那會讓使用者停在死路上。

手機斷點下，空白狀態各入口的觸控高度 MUST 不小於 44px。

#### Scenario: 有參賽者但尚無回合

- **GIVEN** 名單有 4 位可出場參賽者、尚未產生任何回合
- **WHEN** 開啟 `/matchmaker`
- **THEN** 顯示空白球場與「建立第一輪」入口
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「有可出場參賽者但尚無回合時顯示空白球場與建立第一輪入口」

#### Scenario: 名單為空時導向加入參賽者

- **GIVEN** 名單為空
- **WHEN** 開啟 `/matchmaker`
- **THEN** 空白狀態提供「加入參賽者」入口，點擊後導向 `/matchmaker/players`
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「名單為空時空白狀態提供前往參賽者名單的入口」

#### Scenario: 名單為空時以貼上接龍為主要動作

- **GIVEN** 名單為空、尚無回合
- **WHEN** 渲染空白球場
- **THEN** 依序提供主要樣式的「貼上接龍點名」按鈕與次要樣式的「加入參賽者」連結，說明文字告知可貼上接龍；沒有「建立第一輪」
- **驗收**：`nextjs-pickball/components/matchmaker/EmptyStage.test.tsx`，it 名稱「名單為空時以貼上接龍點名為主要動作並保留加入參賽者連結」

#### Scenario: 全員暫停出場時同樣可貼上接龍

- **GIVEN** 名單有 2 位參賽者，皆為暫停出場
- **WHEN** 渲染空白球場，開啟「貼上接龍點名」並貼上其中一位的名字後預覽
- **THEN** 同時提供「加入參賽者」連結；預覽把該位標示為恢復出場
- **驗收**：`nextjs-pickball/components/matchmaker/EmptyStage.test.tsx`，it 名稱「全員暫停出場時同樣提供貼上接龍點名並可恢復出場」

#### Scenario: 有可出場者時只有建立第一輪

- **GIVEN** 名單有可出場參賽者、尚無回合
- **WHEN** 渲染空白球場
- **THEN** 只提供「建立第一輪」，沒有「貼上接龍點名」與「加入參賽者」
- **驗收**：`nextjs-pickball/components/matchmaker/EmptyStage.test.tsx`，it 名稱「有可出場參賽者時只提供建立第一輪」

#### Scenario: 空白狀態不顯示假資料

- **GIVEN** 名單為空、無任何本機資料
- **WHEN** 開啟 `/matchmaker`
- **THEN** 畫面上不存在任何球員色塊、比分欄位或場地區塊
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「空白狀態不顯示任何球員色塊或比分欄位」

### Requirement: 手動輸入比分與送出

每個未完成場次 MUST 提供兩個比分欄位（分別對應第一隊與第二隊）與一個送出控制
（`prd.md` 6.3）。手動輸入是 `prd.md` 6.3 明訂**不得移除**的 fallback，MUST 能獨立完成一場，
SHALL NOT 依賴場邊計分路徑存在。

比分欄位 MUST 設定 `inputMode="numeric"` 以在行動裝置喚起數字鍵盤（`prd.md` 12.3）。

送出 MUST 委派回合 capability 的送出 pipeline（記錄最終比分 → 更新評分 → 寫入歷史），
SHALL NOT 在 UI 層自行更新任何評分或歷史資料。比分驗證規則（空白、非數字、平局、場次已完成）
歸屬回合 capability，UI SHALL NOT 複製一份——**含「兩隊比分相同是否可送出」這條規則本身**：
計時回合（`round.timer !== null`）下兩隊比分相同 MUST 被 pipeline 接受為平局，非計時回合維持
拒絕，UI 元件 SHALL NOT 依 `round.timer` 自行攔截或另外判斷，一律把欄位原樣往上傳、讓
`round-lifecycle` 的 `validateScoreInput` 決定是否接受（見該 capability 的「比分驗證」）。
UI 的責任是把 pipeline 回傳的驗證失敗以**繁體中文**呈現在該場次區塊內，並帶 `role="alert"`
使讀屏能即時播報（`prd.md` 6.3.2、第 11 節、12.5）；非計時回合的平局拒絕訊息 MUST 明確指出
「非計時回合不得送出平局」，不得只顯示「無法判定勝方」這類未區分原因的舊文案。

已完成場次的比分欄位與送出控制 MUST 為 `disabled`，使同一份比分無法再次送出
（`prd.md` 6.5）。

#### Scenario: 比分欄位喚起數字鍵盤

- **WHEN** 渲染一場未完成的對戰
- **THEN** 兩個比分欄位皆帶 `inputMode="numeric"`，且各有可讀的標籤或 `aria-label` 指出屬於哪一隊
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「比分欄位為 inputMode numeric 並標示所屬隊伍」

#### Scenario: 送出委派回合 capability

- **WHEN** 於某場次填入 11 與 7 後按下送出
- **THEN** 回合 capability 的送出函式被呼叫一次，帶入該場次識別與兩隊分數
- **AND** UI 自身不呼叫任何評分或歷史寫入函式
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「送出比分會以場次識別與兩隊分數呼叫回合送出函式一次」

#### Scenario: 驗證失敗以繁體中文呈現

- **WHEN** 送出 pipeline 回傳驗證失敗（欄位空白、非數字或平局）
- **THEN** 該場次區塊內出現 `role="alert"` 的繁體中文訊息，說明原因與可採取的修正方式
- **AND** 訊息不含未經轉譯的技術錯誤碼
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「送出失敗時於該場次以 role alert 顯示繁體中文錯誤訊息」

#### Scenario: 已完成場次不可再送出

- **WHEN** 場次狀態為已完成
- **THEN** 兩個比分欄位與送出控制皆帶 `disabled` 屬性
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「已完成場次的比分欄位與送出按鈕皆為 disabled」

#### Scenario: 兩隊比分相同時 UI 仍照常委派送出不自行攔截

- **WHEN** 於某場次的兩個比分欄位皆填入 `11` 後按下送出（不論本回合是否為計時制）
- **THEN** 回合 capability 的送出函式仍被呼叫一次，帶入該場次識別與兩隊相同的分數
- **AND** UI 自身不因兩隊比分相同而提前阻擋送出或另外顯示錯誤
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「兩隊比分相同時 UI 仍照常委派送出而不自行攔截」

---

### Requirement: 完成場次的視覺與資訊

已完成的場次 MUST 以**半透明、低飽和度**樣式呈現，與未完成場次形成明顯區隔
（`prd.md` 6.5）。該樣式 MUST 由 `nextjs-pickball/lib/matchmaker/tile-style.ts` 的純函式
推導，SHALL NOT 散落在各元件的 class 字串裡。

已完成場次 MUST 顯示最終比分、勝方與完成時間。勝方 MUST 以**文字標籤**標示（例如「勝」），
SHALL NOT 僅以顏色或飽和度差異表達——色彩不得作為唯一資訊來源（`prd.md` 12.5）。

平局場次（`match.winner === "draw"`，僅計時回合可能出現）MUST NOT 為任一隊顯示「勝」文字
標籤，MUST 改顯示可判讀的「平手」文字標籤，理由與上一段相同——色彩（若有）不得為唯一資訊
來源，且顯示任一隊「勝」會誤導使用者以為該隊真的獲勝。

#### Scenario: 完成場次為半透明低飽和

- **WHEN** 以 `completed: true` 呼叫色塊樣式函式
- **THEN** 回傳的樣式相對未完成版本降低了不透明度並降低了飽和度
- **AND** `completed: false` 時不帶這兩項減弱
- **驗收**：`nextjs-pickball/lib/matchmaker/tile-style.test.ts`，it 名稱「已完成場次的色塊樣式降低不透明度與飽和度」

#### Scenario: 完成場次顯示比分勝方與時間

- **WHEN** 渲染一場已完成、比分 11:7、第一隊獲勝的對戰
- **THEN** 顯示 11 與 7 兩個分數、勝方所屬隊伍，以及該場次的完成時間
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「已完成場次顯示最終比分勝方與完成時間」

#### Scenario: 勝方以文字標示

- **WHEN** 渲染一場已完成的對戰
- **THEN** 勝方隊伍帶有可讀的文字標籤，非勝方沒有該標籤
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「勝方以文字標籤標示而非僅以顏色區分」

#### Scenario: 平局場次不顯示任一隊勝方標籤而顯示平手標籤

- **WHEN** 渲染一場已完成、比分 11:11、`winner` 為 `"draw"` 的對戰
- **THEN** 第一隊與第二隊皆不出現「勝」文字標籤
- **AND** 畫面另外顯示可判讀的「平手」文字標籤
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「平局場次不顯示任一隊勝方標籤而顯示平手標籤」

### Requirement: 強度分數觸頂與觸底標示

參賽者的 `rating` 達到上限 8.00 或下限 1.00 時，色塊 MUST 明確標示「已達上限」或「已達下限」，
SHALL NOT 靜默卡住讓使用者誤以為功能故障（`prd.md` 6.4.6、13.4）。

標示 MUST 以文字（可搭配圖示）表達，SHALL NOT 只用顏色（`prd.md` 12.5）。

判定 MUST 抽為純函式（`nextjs-pickball/lib/matchmaker/rating-bounds.ts`）並於該層 TDD；
上下限值 MUST 取自評分 capability 匯出的界限常數，SHALL NOT 在本檔另寫 `1` 與 `8` 字面量
（見 design Open Questions）。

#### Scenario: 達上限時判定為觸頂

- **WHEN** 以 `rating` 為 8.00 呼叫判定函式
- **THEN** 回傳觸頂狀態
- **驗收**：`nextjs-pickball/lib/matchmaker/rating-bounds.test.ts`，it 名稱「rating 為上限時判定為已達上限」

#### Scenario: 達下限時判定為觸底

- **WHEN** 以 `rating` 為 1.00 呼叫判定函式
- **THEN** 回傳觸底狀態
- **驗收**：`nextjs-pickball/lib/matchmaker/rating-bounds.test.ts`，it 名稱「rating 為下限時判定為已達下限」

#### Scenario: 未觸界時不標示

- **WHEN** 以 `rating` 為 1.01、4.50 或 7.99 呼叫判定函式
- **THEN** 皆回傳「未觸界」，不產生任何標示
- **驗收**：`nextjs-pickball/lib/matchmaker/rating-bounds.test.ts`，it 名稱「rating 介於上下限之間時不判定為觸界」

#### Scenario: 色塊顯示觸界標示

- **WHEN** 渲染一場包含 `rating` 為 8.00 與 1.00 兩位參賽者的對戰
- **THEN** 前者色塊顯示「已達上限」文字、後者顯示「已達下限」文字
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「色塊在觸頂或觸底時顯示已達上限或已達下限標示」

---

### Requirement: 對戰頁的響應式三斷點

對戰頁 SHALL 依 `prd.md` 7.6 提供三種斷點行為：

| 裝置 | 版面 |
|---|---|
| 桌面（寬 ≥ 1024px） | 場地內容置於中央，休息名單為右側欄，兩者左右並排 |
| 平板（768px ≤ 寬 < 1024px） | 場地內容優先佔滿寬度，休息名單移至場地內容下方 |
| 手機（寬 < 768px） | 單欄呈現，色塊、比分欄位與按鈕需適合觸控 |

手機斷點下，比分欄位與主要按鈕的可觸控區域 MUST 不小於 44x44 CSS px，且頁面 MUST NOT
橫向溢出（`document.scrollingElement` 的 `scrollWidth <= clientWidth + 1`，容許次像素誤差）。

支援範圍下限為 **390px 寬**（與既有 `site-navbar` 規格一致）。

#### Scenario: 桌面斷點左右並排

- **GIVEN** viewport 為 1280x800、目前回合有 2 場對戰
- **WHEN** 檢視場地內容與休息名單的 boundingBox
- **THEN** 休息名單的左緣不小於場地內容的右緣（左右並排，非上下堆疊）
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「桌面斷點場地內容與休息名單左右並排」

#### Scenario: 平板斷點休息名單下移

- **GIVEN** viewport 為 768x1024
- **WHEN** 檢視場地內容與休息名單的 boundingBox
- **THEN** 休息名單的上緣不小於場地內容的下緣（位於下方）
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「平板斷點休息名單移至場地內容下方」

#### Scenario: 手機斷點單欄且觸控友善

- **GIVEN** viewport 為 390x844
- **WHEN** 量測比分欄位與送出按鈕的 boundingBox 與整頁捲動寬度
- **THEN** 每個控制項的寬與高皆不小於 44px，且 `scrollWidth <= clientWidth + 1`
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「手機斷點觸控目標不小於 44px 且不橫向溢出」

---

### Requirement: 對戰頁的可用性與無障礙

主要按鈕 MUST 具備清楚的 hover、focus 與 disabled 狀態；停用狀態 MUST 以 `disabled` 屬性
表達，SHALL NOT 只把視覺變淡而仍可被點擊或被 Tab 聚焦（`prd.md` 12.3）。

所有互動控制 MUST 具備可辨識的文字或 `aria-label`；所有功能 SHALL NOT 只能以滑鼠操作
（`prd.md` 12.3、12.5）。

色彩 SHALL NOT 作為唯一資訊來源：場地 MUST 有可讀的場地標題（例如「第 1 場地」），每支隊伍
MUST 有文字隊伍標籤（例如「第一隊」／「第二隊」），球員色塊 MUST 顯示姓名（`prd.md` 12.5）。

#### Scenario: 鍵盤可聚焦且停用狀態正確

- **GIVEN** 對戰頁的主要按鈕中有一顆為停用狀態
- **WHEN** 以 Tab 逐一走過頁面控制項
- **THEN** 可用按鈕能取得 focus 並顯示可見的 focus 樣式；停用按鈕帶 `disabled` 屬性且不會取得 focus
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「主要按鈕可由鍵盤聚焦並顯示 focus 樣式，停用者帶 disabled 屬性」

#### Scenario: 互動控制皆有可讀名稱

- **WHEN** 蒐集對戰頁上所有 button、input 與連結
- **THEN** 每個元素皆具備非空的可存取名稱（文字內容或 `aria-label`）
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「對戰頁所有互動控制皆具備可存取名稱」

#### Scenario: 場地與隊伍有文字標籤

- **WHEN** 渲染一場雙打對戰
- **THEN** 出現場地標題文字與兩支隊伍各自的文字標籤，兩者不倚賴顏色辨識
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「場地與隊伍皆有文字標籤使色彩不是唯一資訊來源」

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

### Requirement: 計分中場次的標示與返回後呈現

對戰頁 SHALL 依每場的計分板槽狀態呈現該場的進行情形，使主持人在多場地並行時能一眼看出哪幾場正在場邊計分：

| 計分板槽狀態 | 場地區塊呈現 |
|---|---|
| 無條目 | 一般未開始樣式，提供「進入計分板」與手動輸入兩個入口 |
| `status === "setup"` 或 `"playing"` | 標示「計分中」並顯示當前比分，入口文案為「繼續計分」 |
| `status === "finished"` 且該場尚未完成 | 返回時自動回填後轉為已完成（見 `round-lifecycle` capability） |

「計分中」標示 SHALL NOT 只以顏色表達，MUST 併同文字（`prd.md` 12.5：色彩不可作為唯一資訊來源）。

回到對戰頁時，已判定勝負的場次 MUST 呈現最終比分、勝方與完成時間並套用已完成樣式；尚未結束的場次 MUST 保留進度且可再次進入接續計分（`prd.md` 6.3.1、13.4）。

實作位於 M5 既有的場地區塊元件與 `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`。

#### Scenario: 計分中的場次標示為計分中並顯示當前比分

- **GIVEN** 場地 2 的計分板槽為 `status === "playing"`、比分 8-5
- **WHEN** 檢視對戰頁的場地 2 區塊
- **THEN** 顯示文字「計分中」與比分 8-5，入口文案為「繼續計分」
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「計分中的場次顯示計分中標示與當前比分」

#### Scenario: 未結束的進度可離開後再進入接續

- **GIVEN** 使用者在場地 2 的計分板計到 8-5 後按「返回對戰」
- **WHEN** 再次按下場地 2 的「繼續計分」
- **THEN** 計分板顯示 8-5 而非 0-0，`targetScore` 仍為該輪設定值
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「未完成的計分進度可離開後再進入接續」

#### Scenario: 多場地同時計分互不覆蓋

- **GIVEN** 目前回合有場地 1 與場地 2 兩場
- **WHEN** 使用者於場地 1 計到 5-2、返回對戰頁、再進入場地 2 計到 3-1、返回對戰頁
- **THEN** 場地 1 顯示 5-2、場地 2 顯示 3-1，兩者互不覆蓋；再次進入場地 1 時顯示 5-2
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「多場地同時計分時各場進度互不覆蓋」

### Requirement: 本輪場次為空時的畫面說明

目前回合存在但 `round.matches` 為空陣列時，對戰頁 MUST 顯示可判讀的繁體中文說明與下一步，SHALL NOT 顯示空白的場地網格或任何假資料。此狀態與「空白球場狀態」（`round` 為 `null`）**不同**——後者是「尚未產生任何回合」，本狀態則是「回合已存在，但該輪目前一場對戰都排不出來」，兩者的成因、文案與下一步皆不同，SHALL NOT 沿用「空白球場狀態」既有的元件、`data-testid` 或文案（見 design Decision 1）。

此狀態為**已由程式碼證實可達**的狀態，而非假設性邊界：`nextjs-pickball/lib/matchmaker/round.ts` 的 `resetIncompleteMatches` 在候選池不足以組成任何一場時，依 `nextjs-pickball/lib/matchmaker/candidates.ts` 的 `selectPlaying` 與 `nextjs-pickball/lib/matchmaker/allocation.ts` 既有的邊界行為（「人數不足與空名單 SHALL NOT 拋錯」）回傳空的 `matches` 陣列，`resetIncompleteMatches` 本身**不因此判定失敗**（`ok: true`）。例如：目前回合僅剩一場 `pending` 場次，主持人於按下「重設／再排」前把其中一位對戰中的球員設為暫停出場（或自名單移除），候選池即不足以再組出任何一場，重排後 `round.matches` 為空陣列而 `round` 本身仍非 `null`。

說明 MUST 指出下一步，至少提供前往參賽者名單（`/matchmaker/players`）的入口，SHALL NOT 只顯示技術訊息或留白（`prd.md` 12.3、第 11 節）。

實作位於 `nextjs-pickball/components/matchmaker/EmptyMatches.tsx`（新增，純呈現、無 props）與 `nextjs-pickball/components/matchmaker/MatchStage.tsx`（判斷並掛入）。

#### Scenario: 回合存在但無場次時顯示說明與下一步入口

- **WHEN** 目前回合存在且 `matches` 為空陣列
- **THEN** 畫面顯示繁體中文說明，指出本輪目前沒有任何場次
- **AND** 畫面提供前往參賽者名單的入口
- **AND** 不顯示任何場地卡片
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「回合存在但本輪無場次時顯示說明文字與前往參賽者名單入口」

#### Scenario: 回合存在且有場次時不顯示此說明

- **WHEN** 目前回合存在且至少有一個場次
- **THEN** 不出現本輪場次為空的說明
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「回合存在且有場次時不顯示本輪場次為空的說明」

### Requirement: 場地區塊的換人操作

對戰頁的每個場地區塊，在**該場次為 `pending` 且尚未於計分板開始計分**時，SHALL 為每位在場
球員提供「換人」操作，選項為該輪休息名單中目前 `active` 的球員（`prd.md` 6.3 的「臨時換人
代打」）。選取後 MUST 委派 `round-lifecycle` 的 `swapMatchPlayer`（見該 capability 的
「臨時換人」Requirement），SHALL NOT 在本元件內直接改寫回合物件或另行判斷換人是否合法。

「尚未於計分板開始計分」的判定 MUST 與該場地區塊是否已顯示「計分中」標示一致（見
「計分中場次的標示與返回後呈現」Requirement 的計分板槽狀態）：計分板槽存在即代表主持人
已在該場地實際開打，此時 SHALL NOT 顯示換人操作——場次的 `status` 欄位在本輪仍可能是
`"pending"`（`round-lifecycle` 明訂 `scoring` 的實際產生屬後續 milestone），僅以 `status`
判斷會讓已經開打的場次仍顯示換人操作。

已完成場次（`status === "completed"`）SHALL NOT 顯示換人操作。

換人操作 MUST 具備可辨識文字或 `aria-label`，且該可存取名稱 MUST 能區分是替哪一位球員換人
（`prd.md` 12.5：色彩不是唯一資訊來源；一個場地區塊同時有多個球員格，操作必須可被讀屏使用者
逐一分辨）；MUST 可由鍵盤操作，SHALL NOT 只能以滑鼠觸發。

該輪休息名單中沒有任何 `active` 球員可供替換時，換人操作 MUST 以 `disabled` 表達且顯示
可見文字說明原因（例如「無可換之人」），SHALL NOT 隱藏操作或只把視覺變淡而仍可觸發
（`prd.md` 12.3）。

換人被拒絕時（`swapMatchPlayer` 回傳 `ok: false`），MUST 顯示繁體中文錯誤訊息，帶
`role="alert"` 使讀屏能即時播報，SHALL NOT 只顯示技術錯誤碼。

實作位於 `nextjs-pickball/components/matchmaker/CourtCard.tsx`。

#### Scenario: pending 且未開始計分的場次每位球員格提供換人操作

- **GIVEN** 一場 `pending` 且沒有計分板槽的雙打場次
- **WHEN** 檢視該場地區塊
- **THEN** 四位球員格皆各自提供一個換人操作
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「pending 且未開始計分的場次每位球員格皆提供換人操作」

#### Scenario: 選擇休息名單中的球員後委派換人

- **GIVEN** 某球員格的換人操作列出休息名單中的 active 球員 C
- **WHEN** 選取 C
- **THEN** 呼叫換人的回呼函式，並帶入該場次 id、被換出者 id 與 C 的 id
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「選擇休息名單中的球員後呼叫 onSwapPlayer 並帶入場次 id、換出者與換入者 id」

#### Scenario: 已完成場次不顯示換人操作

- **GIVEN** 某場次 `status` 為 `"completed"`
- **WHEN** 檢視該場地區塊
- **THEN** 不出現任何換人操作
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「已完成場次不顯示換人操作」

#### Scenario: 已在計分板開始計分的場次不顯示換人操作

- **GIVEN** 某場次 `status` 仍為 `"pending"`，但該場次已有計分板槽
- **WHEN** 檢視該場地區塊
- **THEN** 不出現任何換人操作
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「已有計分板槽的場次不顯示換人操作」

#### Scenario: 無可換之人時操作停用並顯示文字說明

- **GIVEN** 該輪休息名單中沒有任何 `active` 球員
- **WHEN** 檢視 `pending` 且未開始計分場次的換人操作
- **THEN** 操作帶 `disabled` 屬性，且顯示可見文字說明目前無可換之人
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「休息名單無 active 球員可換時換人操作停用並顯示無可換之人」

#### Scenario: 換人操作具備可存取名稱且可由鍵盤操作

- **GIVEN** 對戰頁存在一個 `pending` 且未開始計分、雙打的場地區塊
- **WHEN** 以 Tab 依序走訪該場地區塊的換人操作
- **THEN** 每個操作皆能取得 focus，且各自的可存取名稱含所屬球員姓名而彼此不同
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「換人操作具備可存取名稱且可由鍵盤操作，並能區分不同球員」

#### Scenario: 換人被拒絕時顯示繁體中文錯誤訊息

- **GIVEN** 換人的回呼函式回傳的結果為 `ok: false`
- **WHEN** 該結果被傳回場地區塊
- **THEN** 場地區塊出現帶 `role="alert"` 的繁體中文錯誤訊息，不含技術錯誤碼
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「換人被拒絕時顯示帶 role alert 的繁體中文錯誤訊息」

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

### Requirement: 手動比分輸入的鍵盤送出與場地區分

每個場地的手動比分輸入 MUST 可由鍵盤獨立完成送出：在任一比分欄位按 Enter MUST 與點擊「送出比分」走**同一個**送出路徑，
以該場次識別與兩欄的**原始字串**委派回合 capability（與「手動輸入比分與送出」相同，UI SHALL NOT 自行驗證、SHALL NOT 先轉成數字）；
按 Enter SHALL NOT 造成頁面重新載入或導覽。已完成場次的比分欄位與送出按鈕為 disabled，按 Enter SHALL NOT 送出。

同一頁有多個場地時，比分控制項 MUST 可依場地區分：每個場地的兩個比分欄位與送出按鈕 MUST 包在同一個 `role="group"` 的容器內，
該群組的可存取名稱 MUST 為「第 N 場地比分」（N 為該場地的場地編號）。欄位與按鈕本身的可存取名稱 MUST 維持「第一隊比分」「第二隊比分」「送出比分」——
場地資訊由群組提供，SHALL NOT 改寫進個別控制項的名稱。

#### Scenario: 在比分欄位按 Enter 送出

- **GIVEN** 一場未完成的場次，id 為 `match-42`
- **WHEN** 在第一隊比分欄位輸入「11」、第二隊比分欄位輸入「7」，並在第二隊比分欄位按 Enter
- **THEN** 回合送出函式被呼叫恰好一次，參數為 `("match-42", "11", "7")`
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「在比分欄位按 Enter 會以場次識別與兩隊分數送出一次」

#### Scenario: 按 Enter 與按送出按鈕同樣原樣上傳空白欄位

- **GIVEN** 一場未完成的場次，id 為 `match-42`
- **WHEN** 只在第一隊比分欄位輸入「11」並在該欄位按 Enter
- **THEN** 回合送出函式以 `("match-42", "11", "")` 被呼叫一次——空白欄位傳原始空字串，是否拒絕交由回合 capability 判斷
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「只填一欄比分按 Enter 時與按送出按鈕同樣傳遞原始空字串」

#### Scenario: 已完成場次按 Enter 不送出

- **GIVEN** 一場已完成的場次
- **WHEN** 對其比分欄位觸發 Enter
- **THEN** 回合送出函式未被呼叫
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「已完成場次的比分欄位按 Enter 不會送出」

#### Scenario: 比分控制項包在以場地編號命名的群組內

- **GIVEN** 一場場地編號為 2 的場次
- **WHEN** 渲染該場地
- **THEN** 存在可存取名稱為「第 2 場地比分」的 group，且第一隊比分欄位、第二隊比分欄位與「送出比分」按鈕皆位於該 group 內；三者自身的可存取名稱維持「第一隊比分」「第二隊比分」「送出比分」
- **驗收**：`nextjs-pickball/components/matchmaker/CourtCard.test.tsx`，it 名稱「比分欄位與送出按鈕包在以場地編號命名的群組內」

#### Scenario: E2E 多場地時依場地群組定位並以 Enter 送出

- **GIVEN** 對戰頁有兩個場地的未完成場次
- **WHEN** 以可存取名稱「第 2 場地比分」的 group 定位，於其中填入「11」與「7」並在第二隊比分欄位按 Enter
- **THEN** 第 2 場地進入完成狀態（該 group 內的欄位與按鈕皆 disabled），第 1 場地的比分欄位仍可輸入
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「多場地時可依場地群組定位比分欄位並以 Enter 送出」

### Requirement: 本輪設定跟隨目前回合

對戰頁的本輪設定列（對戰方式、場地數、目標分數、計時、計分方式）顯示的值，與按下「產生本輪對戰」時送出的值 MUST 為同一份設定，
且 MUST 由「目前回合」與「使用者於本次進入對戰頁後變更過的設定」兩者解析而來，SHALL NOT 在每次進入對戰頁時無條件回到預設值——
否則使用者離開對戰頁再回來時，設定列會與舞台上的回合不一致，直接產生下一輪等於靜默改掉賽制、場地數與分制。

解析規則 MUST 由純函式 `nextjs-pickball/lib/matchmaker/round-settings.ts` 的 `resolveRoundSettings(draft, round)` 承載並於該層 TDD，
`draft` 為使用者於本次進入對戰頁後變更過的設定（尚未變更過為 `null`），`round` 為目前回合（不存在為 `null`）：

- **目前回合不存在**：`draft` 不為 `null` 時取 `draft`；否則為一組全新的本輪設定（預設值見「本輪設定控制項的預設值與範圍」）。
- **目前回合存在**：對戰方式與場地數在 `draft` 不為 `null` 時取 `draft` 的值，否則取目前回合的 `format` 與 `courtCount`；
  目標分數 MUST 取目前回合的 `targetScore`，計時 MUST 取目前回合的計時長度（回合為不計時則為不計時），計分方式 MUST 取目前回合的 `scoringMode`（見「本輪設定的計分方式跟隨目前回合」），不論 `draft` 為何——
  回合存在時這三個控制項顯示的本來就是回合的值，且變更委派回合 capability 寫入回合，下一輪 MUST 沿用畫面上看到的值。

頁面層 MUST 以該函式的回傳值同時作為設定列的顯示值與「產生本輪對戰」的輸入，SHALL NOT 另外保存一份會與目前回合分岔的完整設定。
本 Requirement SHALL NOT 新增任何儲存 key：使用者變更過但尚未用來產生回合的設定，在離開對戰頁後即不保留。
訪客模式與登入（雲端回合）模式 MUST 行為一致；雲端回合載入完成前不得以預設值取代回合的設定。

目標分數選擇器的方向鍵導覽 MUST 以畫面上選中的值起算（目前回合存在時即為回合的目標分數），SHALL NOT 以設定物件內的值起算——
與計時控制項的方向鍵導覽一致。

#### Scenario: 回合存在且未變更過設定時取回合的設定

- **GIVEN** 目前回合為雙打、3 個場地、目標分數 21、計時 15 分鐘（尚未開始）
- **AND** 使用者於本次進入對戰頁後尚未變更過設定
- **WHEN** 解析本輪設定
- **THEN** 結果為雙打、3 個場地、目標分數 21、計時 15 分鐘
- **驗收**：`nextjs-pickball/lib/matchmaker/round-settings.test.ts`，it 名稱「回合存在且未變更過設定時取回合的對戰方式、場地數、目標分數與計時」

#### Scenario: 回合不計時時解析結果為不計時

- **GIVEN** 目前回合的計時為不計時（`timer` 為 `null`）
- **AND** 使用者變更過的設定計時為 10 分鐘
- **WHEN** 解析本輪設定
- **THEN** 結果的計時為不計時
- **驗收**：`nextjs-pickball/lib/matchmaker/round-settings.test.ts`，it 名稱「回合不計時時解析出的計時為不計時，不論變更過的設定為何」

#### Scenario: 變更過的對戰方式與場地數優先於回合

- **GIVEN** 目前回合為單打、1 個場地、目標分數 21、計時 20 分鐘
- **AND** 使用者變更過的設定為雙打、2 個場地、目標分數 15、不計時
- **WHEN** 解析本輪設定
- **THEN** 結果為雙打、2 個場地、目標分數 21、計時 20 分鐘
- **驗收**：`nextjs-pickball/lib/matchmaker/round-settings.test.ts`，it 名稱「變更過設定時對戰方式與場地數取變更值，目標分數與計時仍取回合」

#### Scenario: 沒有回合時取變更過的設定或預設值

- **GIVEN** 目前回合不存在
- **WHEN** 使用者尚未變更過設定時解析本輪設定
- **THEN** 結果等於一組全新的本輪設定
- **AND** 使用者變更過的設定為雙打、2 個場地、目標分數 15、計時 10 分鐘時，結果與之相同
- **驗收**：`nextjs-pickball/lib/matchmaker/round-settings.test.ts`，it 名稱「沒有回合時取變更過的設定，未變更過則為預設值」

#### Scenario: 目標分數方向鍵以畫面選中值起算

- **GIVEN** 目前回合的目標分數為 15、所有場次皆為 `pending` 且沒有計分板槽
- **AND** 傳入元件的設定物件目標分數為 11
- **WHEN** 於目標分數群組按下方向鍵右鍵
- **THEN** 回合 capability 的 `setTargetScore` 被以 `21` 呼叫一次，focus 落在 21
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「目標分數方向鍵以畫面選中值起算，而非以尚未同步的 settings 起算」

#### Scenario: E2E 離開對戰頁再回來時設定列與目前回合一致

- **GIVEN** 訪客以雙打、2 個場地、目標分數 15 產生本輪
- **WHEN** 經區段導覽切到「參賽者」再切回「對戰」
- **THEN** 對戰方式「雙打」為選中、減少場地數按鈕可用（場地數為 2）、目標分數 15 為選中
- **AND** 直接按下「產生本輪對戰」後，新一輪仍為 2 個場地
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「離開對戰頁再回來時本輪設定與目前回合一致」

#### Scenario: E2E 回合存在時變更的目標分數與計時沿用到下一輪

- **GIVEN** 訪客以預設設定產生本輪（目標分數 11、不計時），且尚未開始計分
- **WHEN** 在本輪改選目標分數 21 與計時 10 分鐘後按下「產生本輪對戰」
- **THEN** 新一輪的目標分數 21 與計時 10 分鐘為選中，且顯示「開始計時」
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「回合存在時變更的目標分數與計時沿用到下一輪」

### Requirement: 對戰頁與區段導覽依語系呈現

matchmaker 區段導覽（`MatchmakerTabs`）的 `aria-label` 與五個分頁名稱、對戰頁的標題與說明、空白球場（`EmptyStage`）與本輪無場次（`EmptyMatches`）的標題、說明、按鈕與連結文字 SHALL 取自翻譯檔（`matchmakerNav`、`matchStage`，空白球場的「貼上接龍點名」取自 `players.rollCall`）：`/en` 顯示英文，`/` 顯示中文。分頁的 `href` 與 active 判定不變；`lib/matchmaker/section-nav.ts` 回傳 `labelKey`，由元件翻譯（見 `i18n`「對戰分配區段的邏輯模組只回傳翻譯 key」）。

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

#### Scenario: 英文語系的空白球場入口

- **GIVEN** 測試語系為 `en`，名單為空
- **WHEN** 渲染 `EmptyStage`
- **THEN** 說明、「貼上接龍點名」按鈕與「加入參賽者」連結皆為 `en.json` 的值，整個區塊不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/EmptyStage.en.test.tsx`，it 名稱「英文語系的空白球場以英文提供貼上接龍與加入參賽者」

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

### Requirement: 目標分數選擇器

對戰頁 SHALL 提供目標分數選擇器，選項 MUST 為 11、15、21 三者，預設 MUST 為 11（`prd.md` 6.3.1）。目標分數為**每輪設定**，同一輪的所有場地共用，於「產生本輪對戰」時寫入該輪。

目標分數的三個選項 MUST 取自回合 capability 匯出的具名常數（該 capability 的 Round schema 已把 `targetScore` 定為 `11 | 15 | 21`）。若該 capability 只匯出型別而沒有可迭代的選項清單，MUST 於其模組補一個具名匯出再由本 capability 取用，SHALL NOT 在元件內另寫 `[11, 15, 21]` 字面量——matchmaker 側只能有一個來源。

#### Scenario: 選項為 11／15／21 且預設 11

- **WHEN** 尚無目前回合時檢視目標分數選擇器
- **THEN** 顯示 11、15、21 三個選項，`aria-checked="true"` 者為 11
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「目標分數選項為 11／15／21 且預設選中 11」

### Requirement: 目標分數選擇器的鎖定委派與說明

選擇器**是否鎖定** MUST 委派 `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 的鎖定判定純函式 `isTargetScoreLocked`（輸入為目前回合與計分板槽集合，輸出只有 `{ locked }`；判定條件見 `round-lifecycle` capability 的「開始計分後鎖定本輪目標分數」），SHALL NOT 在元件內自行以「目前回合是否存在」判斷——兩處各判一次必然分岔，失敗模式是「該鎖沒鎖」（本輪打到一半換分制）或「該開沒開」（無法在開打前修正誤選的分制）。

鎖定生效時，選擇器 MUST 為 `disabled` 並顯示該輪已鎖定的目標分數，同時 MUST 顯示取自翻譯檔 `matchStage.controls.targetScoreLocked` 的鎖定原因（`zh-TW` 為「本輪已開始計分，目標分數不可更改。」），SHALL NOT 只把控制項變灰而不解釋原因（`prd.md` 12.3）。

#### Scenario: 本輪已開始計分時鎖定

- **GIVEN** 目前回合的目標分數為 15，且該輪已開始計分（任一場次已完成，或任一計分板槽的 `status !== "setup"`）
- **WHEN** 檢視目標分數選擇器
- **THEN** 三顆選項皆帶 `disabled` 屬性，`aria-checked="true"` 者為 15
- **AND** 畫面顯示取自翻譯檔 `matchStage.controls.targetScoreLocked` 的鎖定原因（`zh-TW` 為「本輪已開始計分，目標分數不可更改。」）
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「本輪已開始計分時目標分數選擇器 disabled 並顯示鎖定原因」

### Requirement: 目標分數選擇器在開始計分前可更改

**尚未鎖定時**（目前回合存在，但所有場次仍為 `pending`，且沒有任何計分板槽離開 `"setup"`）選擇器 MUST 為 enabled；變更 MUST 委派回合 capability 的 `setTargetScore(round, n)`，SHALL NOT 在 UI 層直接改寫回合物件。這是相對於更早版本的**放寬**：更早版本採「目前回合存在時一律鎖定」，其兩個前提（回合 capability 未承諾 `targetScore` 可事後修改、且「開始計分」在當時無可觀察的定義）皆已不成立——`setTargetScore` 已是回合 capability 的既有入口，計分板槽也讓「開始計分」有了明確且可觀察的判準。`prd.md` 6.3.1 的原文（「該輪一旦有場次**開始計分**即不可更改」）因此得以逐字落實。

#### Scenario: 回合存在但尚未開始計分時仍可更改

- **GIVEN** 目前回合存在、目標分數為 15，所有場次皆為 `pending`，且沒有任何計分板槽離開 `"setup"`
- **WHEN** 於目標分數選擇器選取 21
- **THEN** 三顆選項皆為 enabled，且回合 capability 的 `setTargetScore` 被以 `21` 呼叫一次
- **AND** 畫面不顯示鎖定說明
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「回合存在但尚未開始計分時目標分數選擇器 enabled 且變更委派 setTargetScore」

### Requirement: 目標分數選擇器的鍵盤操作

選擇器 MUST 以 `role="radiogroup"` + 三顆 `role="radio"`（帶 `aria-checked`）表達，並實作 WAI-ARIA APG 的 radio group 鍵盤模式：roving tabindex（僅選中項 `tabIndex=0`）、方向鍵移動即選取並循環。索引計算 MUST 重用 `nextjs-pickball/lib/scoreboard/radio-navigation.ts` 的 `nextRadioIndex`，SHALL NOT 另寫一份。

#### Scenario: 方向鍵導覽與 roving tabindex

- **GIVEN** 尚無目前回合、目標分數為 11
- **WHEN** 以 Tab 進入目標分數群組後按下方向鍵右鍵
- **THEN** 選取移到 15（移動即選取），且群組內僅選中項的 `tabIndex` 為 0
- **驗收**：`nextjs-pickball/tests/e2e/specs/match-stage.spec.ts`，test 名稱「目標分數 radiogroup 支援方向鍵導覽與 roving tabindex」

### Requirement: 計分方式選擇器

對戰頁的本輪設定 SHALL 在目標分數之後提供計分方式選擇器：`role="radiogroup"`（`aria-label`「計分方式」）內兩顆 `role="radio"`「發球得分」「落地得分」，預設選中「發球得分」。選項 MUST 取自 `round-lifecycle` 匯出的 `ROUND_SCORING_MODE_OPTIONS`，SHALL NOT 在元件內另寫字面量清單。鍵盤操作 MUST 比照「目標分數選擇器的鍵盤操作」：roving tabindex、方向鍵移動即選取並循環，索引計算重用 `nextRadioIndex`。實作位於 `nextjs-pickball/components/matchmaker/RoundControls.tsx`。

#### Scenario: 選項與預設值

- **WHEN** 尚無目前回合時檢視計分方式選擇器
- **THEN** 顯示「發球得分」「落地得分」兩個選項，`aria-checked="true"` 者為「發球得分」
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「計分方式選項為發球得分與落地得分且預設選中發球得分」

#### Scenario: 計分方式方向鍵導覽與 roving tabindex

- **GIVEN** 尚無目前回合、計分方式為發球得分
- **WHEN** 焦點在選中項時按下方向鍵右鍵，再按一次
- **THEN** 第一次選取移到「落地得分」，第二次循環回「發球得分」；群組內僅選中項的 `tabIndex` 為 0
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「計分方式 radiogroup 支援方向鍵導覽與 roving tabindex」

### Requirement: 計分方式選擇器的鎖定與變更委派

選擇器是否鎖定 MUST 重用目標分數選擇器所委派的 `isTargetScoreLocked` 的同一個結果，SHALL NOT 在元件內另判。鎖定時兩顆選項 MUST 為 `disabled`、顯示該輪的計分方式，並顯示取自翻譯檔 `matchStage.controls.scoringModeLocked` 的原因（`zh-TW` 為「本輪已開始計分，計分方式不可更改。」）。未鎖定且回合存在時，變更 MUST 委派回合 store 的 `setScoringMode`，SHALL NOT 在 UI 層改寫回合物件；尚無回合時只更新本輪設定。

#### Scenario: 本輪已開始計分時鎖定計分方式

- **GIVEN** 目前回合為落地得分制，且已有一場完成
- **WHEN** 檢視計分方式選擇器
- **THEN** 兩顆選項皆 `disabled`，`aria-checked="true"` 者為「落地得分」，畫面顯示「本輪已開始計分，計分方式不可更改。」
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「本輪已開始計分時計分方式選擇器 disabled 並顯示鎖定原因」

#### Scenario: 尚未開始計分時變更委派回合 store

- **GIVEN** 目前回合存在、場次皆為 `pending`、沒有計分板槽離開 `"setup"`
- **WHEN** 選取「落地得分」
- **THEN** `setScoringMode` 被以 `"rally"` 呼叫一次，`onSettingsChange` 未被呼叫，畫面不顯示鎖定說明
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「回合存在但尚未開始計分時變更計分方式委派 setScoringMode」

#### Scenario: 尚無回合時只更新本輪設定

- **GIVEN** 尚無目前回合
- **WHEN** 選取「落地得分」
- **THEN** `onSettingsChange` 被以 `scoringMode: "rally"` 的設定呼叫一次，`setScoringMode` 未被呼叫
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`，it 名稱「尚無回合時變更計分方式只更新本輪設定」

#### Scenario: 開始計分後對戰頁鎖定計分方式

- **GIVEN** 本輪為落地得分制，其中一場已在計分板打了一球
- **WHEN** 回到對戰頁
- **THEN** 計分方式的兩顆選項為 `disabled`，並顯示鎖定原因
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「本輪開始計分後計分方式控制項停用並說明原因」（E2E 驗收，合併前 gate）

### Requirement: 本輪設定的計分方式跟隨目前回合

本輪設定（`nextjs-pickball/lib/matchmaker/round-settings.ts` 的 `RoundSettings`）SHALL 含 `scoringMode`，`createRoundSettings` 的預設值取自 `DEFAULT_SCORING_MODE`。`resolveRoundSettings` 在回合存在時 MUST 一律取回合的 `scoringMode`（與目標分數相同：控制項顯示與寫入的是回合的值，取回合才能保證下一輪沿用畫面上看到的值）；沒有回合時取使用者變更過的設定，未變更過則為預設值。「產生本輪對戰」MUST 把解析後的 `scoringMode` 交給回合 store。

#### Scenario: 預設為發球得分制

- **WHEN** 呼叫 `createRoundSettings()`
- **THEN** `scoringMode` 為 `"sideOut"`
- **驗收**：`nextjs-pickball/lib/matchmaker/round-settings.test.ts`，it 名稱「每輪設定預設計分方式為發球得分制」

#### Scenario: 回合存在時取回合

- **GIVEN** 變更過的設定 `scoringMode` 為 `"sideOut"`，目前回合為 `"rally"`；另一情境為沒有回合、變更過的設定為 `"rally"`
- **WHEN** 呼叫 `resolveRoundSettings`
- **THEN** 前者結果為 `"rally"`；後者結果為 `"rally"`
- **驗收**：`nextjs-pickball/lib/matchmaker/round-settings.test.ts`，it 名稱「回合存在時計分方式取回合，沒有回合時取變更過的設定」

#### Scenario: 選擇落地得分後產生的回合為落地得分制

- **GIVEN** 訪客的本機名單足夠產生一場
- **WHEN** 在對戰頁選「落地得分」後產生本輪對戰，再重新整理
- **THEN** 計分方式選擇器選中「落地得分」，`matchmaker:round:v1` 的回合 `scoringMode` 為 `"rally"`
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「產生本輪前選擇落地得分後新回合為落地得分制且重新整理後保留」（E2E 驗收，合併前 gate）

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

### Requirement: 計分方式選擇器依語系呈現

英文語系下計分方式選擇器的名稱 SHALL 為「Scoring」、選項為「Side-out」「Rally」，鎖定原因為 `en.json` 的 `matchStage.controls.scoringModeLocked`。新增文案 MUST 以相同 key 同時存在於兩個翻譯檔，元件 SHALL NOT 寫死中文或英文；加入選擇器後「英文對戰頁在手機寬度不溢出」MUST 仍成立。

#### Scenario: 英文選擇器與鎖定原因

- **GIVEN** 英文語系、目前回合已開始計分
- **WHEN** 渲染本輪設定
- **THEN** 有名稱為「Scoring」的 radiogroup，選項為「Side-out」「Rally」，鎖定原因為英文且不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/RoundControls.en.test.tsx`，it 名稱「英文語系的計分方式選擇器與鎖定原因為英文」

#### Scenario: 英文對戰頁選擇 Rally 後進入計分板

- **WHEN** 在 `/en/matchmaker` 選「Rally」產生本輪，進入第一場的計分板
- **THEN** 設定列顯示「Round: rally to 11」，頁面沒有中文字；對戰頁在 390 寬下沒有水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-play.spec.ts`，test 名稱「英文對戰頁選擇 Rally 後進入計分板顯示 Round: rally to」（E2E 驗收，合併前 gate）

### Requirement: 尚未開打的計分板槽對齊該輪設定

進入計分板時，若該場已有計分板槽且 `status === "setup"`（與「開始計分後鎖定本輪目標分數」判定「尚未開始」的條件相同），而槽的 `targetScore` 或 `scoringMode` 與該輪不同，系統 MUST 在導向前把這兩項換成該輪的值並重建初始狀態（發球員編號等衍生欄位隨之重算）；先發球方、球員顯示資訊、場地編號與對戰方式 MUST 保留。兩項皆相同時 SHALL NOT 重寫；`status !== "setup"` 的槽 SHALL NOT 變更。判定與重建 MUST 由 `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 的純函式 `alignSetupSlot(existing, seed)` 提供（不需對齊時回傳 `null`），本機的 `ensureMatchSlot`、雲端入口與計分板頁（經 `alignSlotWithRound`）共用，SHALL NOT 各寫一份。計分板頁另依 `scoreboard`「綁定場次的計分板頁重讀本輪設定的時機」對齊。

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

### Requirement: 依目前回合判定綁定槽是否需要對齊

`nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` SHALL 匯出純函式 `alignSlotWithRound(existing, round)`：`round` 為 `null`、`existing.matchId` 為 `null` 或該場不在 `round.matches` 時回傳 `null`；否則以 `round.targetScore`、`round.scoringMode` 與該 `matchId` 呼叫 `alignSetupSlot` 並回傳其結果，SHALL NOT 另寫判定。同檔 MUST 匯出 `SlotAction`（計分板 `Action` 加上 `{ type: "ALIGN_WITH_ROUND"; round }`）與純函式 `applySlotAction(state, action)`：對齊動作在 `alignSlotWithRound` 為 `null` 時 MUST 回傳原 state 參考，否則回傳對齊結果；其餘動作交給計分板 reducer。

#### Scenario: 依目前回合對齊尚未開打的綁定槽

- **GIVEN** 槽為 `"setup"`、`matchId` 為 `"m1"`、11 分制、發球得分制、雙打、先發球方為對方；回合含 `m1`，為 15 分制、落地得分制
- **WHEN** 呼叫 `alignSlotWithRound(槽, 回合)`
- **THEN** 回傳值的 `targetScore` 為 15、`scoringMode` 為 `"rally"`、`serverNumber` 為 1、`firstServer` 為 `"them"`、`matchId` 為 `"m1"`、`status` 為 `"setup"`、比分 0-0
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「依目前回合對齊尚未開打的綁定槽」

#### Scenario: 回合缺少該場或槽不需對齊時不對齊

- **WHEN** 分別以「回合為 `null`」「槽的 `matchId` 為 `null`」「回合不含該場」「槽為 `"playing"` 且設定不同」「槽為 `"setup"` 且設定相同」呼叫 `alignSlotWithRound`
- **THEN** 五者皆回傳 `null`
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「回合為空、槽未綁定、場次不在回合中、已開打或設定相同時不對齊」

#### Scenario: 對齊動作不改變已開打的狀態

- **GIVEN** 一個 `"playing"` 且設定與回合不同的狀態、一個 `"setup"` 且需要對齊的狀態
- **WHEN** 分別以 `{ type: "ALIGN_WITH_ROUND", round }` 呼叫 `applySlotAction`，再以 `RALLY_WON` 呼叫
- **THEN** `"playing"` 的結果與輸入為同一個參考；`"setup"` 的結果等於 `alignSlotWithRound` 的回傳值；`RALLY_WON` 的結果等於計分板 reducer 對同一輸入的結果
- **驗收**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`，it 名稱「對齊動作只在需要對齊時改變狀態，其餘動作交給計分板 reducer」

### Requirement: 開新球聚的操作入口與二次確認

對戰頁 SHALL 在回合控制區之後顯示「開新球聚」按鈕（`nextjs-pickball/components/matchmaker/NewSessionDialog.tsx`），有無回合都顯示、列印時隱藏，手機斷點觸控高度 MUST ≥ 44px。`canStartNewSession(players, round)` 為 `false` 時按鈕 MUST `disabled` 並顯示停用說明。按下後 MUST 以確認框二次確認；確認才呼叫 `startNewSession()`，取消不做任何事。開新球聚前 MUST 把目前生效的本輪設定存成設定區草稿，之後設定區沿用原本的對戰方式、場地數、目標分數、計分方式與計時長度；草稿只存在於目前頁面，SHALL NOT 新增儲存 key。

#### Scenario: 無法開新球聚時按鈕停用並顯示說明

- **WHEN** 以 `disabled` 為 `true` 渲染開新球聚元件，之後改為 `false` 重新渲染
- **THEN** `disabled` 為 `true` 時按鈕為停用且顯示停用說明，點擊不開啟確認框；改為 `false` 後按鈕可用且不顯示停用說明
- **驗收**：`nextjs-pickball/components/matchmaker/NewSessionDialog.test.tsx`，it 名稱「無法開新球聚時按鈕停用並顯示說明」

#### Scenario: 確認後才開新球聚

- **WHEN** 點擊按鈕開啟確認框後按取消；再次開啟後按確認
- **THEN** 確認框顯示標題與說明；按取消後 `onConfirm` 未被呼叫且確認框關閉；按確認後 `onConfirm` 被呼叫 1 次
- **驗收**：`nextjs-pickball/components/matchmaker/NewSessionDialog.test.tsx`，it 名稱「確認後才呼叫開新球聚，取消則不呼叫」

#### Scenario: 開新球聚後設定區沿用原本回合的設定

- **GIVEN** 對戰頁的回合 store 替身持有一個雙打、3 場地、目標分數 15、計時 12 分鐘的回合，`startNewSession` 被呼叫時把回合改為 `null`
- **WHEN** 按「開新球聚」並確認
- **THEN** `startNewSession` 被呼叫 1 次；之後傳給回合控制區的 `settings` 為雙打、3 場地、目標分數 15、計時 12 分鐘，不是預設值
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/page.new-session.test.tsx`，it 名稱「開新球聚後設定區沿用原本回合的設定」

### Requirement: 開新球聚依語系呈現

開新球聚的按鈕、停用說明與確認框文案 SHALL 取自 `matchStage.newSession` 的 `trigger`、`disabledHint`、`title`、`description`、`cancel`、`confirm` 六個 key，zh-TW 與 en 同 key；元件 SHALL NOT 寫死任何語系文字。英文用語依術語表：球聚為 session、開新球聚為 Start new session、休息次數為 rest count。

#### Scenario: 英文介面的開新球聚元件

- **GIVEN** 測試語系為 `en`
- **WHEN** 以 `disabled` 為 `true` 渲染後讀取文字，再以 `false` 渲染並開啟確認框
- **THEN** 按鈕、停用說明、確認框標題、說明、取消與確認皆為 `en.json` 的 `matchStage.newSession` 對應值，畫面不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/NewSessionDialog.en.test.tsx`，it 名稱「英文介面的開新球聚按鈕與確認框顯示英文文案」

#### Scenario: E2E 英文對戰頁的開新球聚

- **GIVEN** 訪客，名單預置 4 位且其中一位 `restCount` 為 1，開啟 `/en/matchmaker`
- **WHEN** 按 `en.json` 的 `matchStage.newSession.trigger` 按鈕，讀取確認框後按取消
- **THEN** 確認框的標題、說明、取消與確認文字與 `en.json` 相同；取消後 `matchmaker:roster:v1` 不變
- **驗收**：`nextjs-pickball/tests/e2e/i18n/new-session.spec.ts`，test 名稱「英文對戰頁的開新球聚按鈕與確認框顯示英文」

### Requirement: 對戰頁的分享即時看板入口

對戰頁 SHALL 在匯出區之後掛載 `nextjs-pickball/components/matchmaker/LiveShareSection.tsx`：只在儲存模式為 `remote` 時顯示「分享即時看板」按鈕（列印時隱藏、手機斷點觸控高度 ≥ 44px）；訪客、auth 停用與儲存模式未定時 MUST 不渲染任何元素，訪客 DOM 不變。頁面載入時 SHALL NOT 發出分享相關請求，開啟對話框時才查詢。未分享時先顯示公開範圍說明，按「建立分享連結」才建立；之後顯示連結、複製鈕、QR code、到期與剩餘時間、重新產生與停止分享，停止分享 MUST 再確認。

#### Scenario: 非雲端模式不顯示分享入口

- **WHEN** 分別以訪客（auth 啟用、未登入）、auth 停用、session 載入中帶上次登入提示（儲存模式未定）渲染分享元件
- **THEN** 三者皆不渲染任何元素（`container` 為空），且沒有任何 `fetch`
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.test.tsx`，it 名稱「訪客、auth 停用與儲存模式未定時不顯示分享即時看板入口」

#### Scenario: 建立分享前顯示公開範圍說明

- **GIVEN** 已登入（儲存模式 `remote`），`fetch` 替身依序回 `{ share: null }` 與建立回應
- **WHEN** 渲染後確認尚未有任何 `fetch`；按「分享即時看板」；按「建立分享連結」
- **THEN** 開啟對話框時才查詢 1 次並顯示 `matchStage.liveShare.privacyTitle` 與 `privacyBody`；建立後顯示以分享碼組成的連結、複製鈕、QR code 圖形、`expiresAt` 文案（含到期時間與剩餘時間）、重新產生與停止分享按鈕
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.test.tsx`，it 名稱「建立分享前顯示公開範圍說明，確認後才建立並顯示連結、QR code 與到期時間」

#### Scenario: 重新開啟對話框時的連結重顯

- **GIVEN** 已登入使用者 U 已建立分享，sessionStorage 有 U 的暫存
- **WHEN** 關閉對話框後重新開啟，查詢回相同的 `createdAt`；再以查詢回不同 `createdAt` 的情況開啟
- **THEN** 前者重顯同一連結；後者不顯示連結，改顯示 `matchStage.liveShare.hiddenLink`（含到期時間）與重新產生、停止分享按鈕
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.test.tsx`，it 名稱「重新開啟時同一帳號且同一分享才重顯連結，否則提示重新產生」

#### Scenario: 停止分享需再確認

- **GIVEN** 對話框顯示有效的分享
- **WHEN** 按「停止分享」後在確認框按取消；再按「停止分享」並確認
- **THEN** 取消時沒有 `DELETE` 請求、分享仍顯示；確認後送出 1 次 `DELETE /api/matchmaker/live-share`，對話框回到未分享狀態並顯示公開範圍說明，sessionStorage 暫存已清除
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.test.tsx`，it 名稱「停止分享需再確認，確認後呼叫撤銷並回到未分享狀態」

#### Scenario: E2E 訪客的對戰頁不顯示分享入口

- **GIVEN** 前後端 dev server 皆已啟動，訪客，名單預置 4 位
- **WHEN** 開啟 `/matchmaker` 並產生本輪
- **THEN** 頁面沒有 `zh-TW.json` 的 `matchStage.liveShare.trigger` 按鈕，且沒有發出任何 `/api/matchmaker/live-share` 請求
- **驗收**：`nextjs-pickball/tests/e2e/specs/live-board.spec.ts`，test 名稱「訪客的對戰頁不顯示分享即時看板入口」（E2E 驗收，合併前 gate）

### Requirement: 分享即時看板依語系呈現

分享入口與對話框的文案 SHALL 取自 `matchStage.liveShare`（zh-TW 與 en 同 key），元件 SHALL NOT 寫死語系文字；到期時間以 `Intl.DateTimeFormat` 依目前語系格式化。公開範圍說明 MUST 寫明：拿到連結的人可看到姓名、色塊、本輪對戰、休息名單、下一輪預估與已完成比分，看不到強度分數；看板的大螢幕模式會顯示 QR code，現場的人掃描就能拿到連結；連結 12 小時後失效、可隨時停止分享。

#### Scenario: 英文介面的分享對話框

- **GIVEN** 測試語系為 `en`，已登入
- **WHEN** 開啟分享對話框、建立分享，再按停止分享開啟確認框
- **THEN** 按鈕、公開範圍說明、連結標籤、複製鈕、到期文案、重新產生、停止分享與確認框文字皆為 `en.json` 的 `matchStage.liveShare` 對應值，畫面不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.en.test.tsx`，it 名稱「英文介面的分享即時看板對話框顯示英文文案」

#### Scenario: 公開範圍說明寫明大螢幕模式

- **WHEN** 分別以 zh-TW 與 en 開啟尚未分享的分享對話框
- **THEN** 公開範圍說明寫明大螢幕模式會顯示 QR code
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.en.test.tsx`，it 名稱「公開範圍說明寫明大螢幕模式會顯示 QR code」

### Requirement: 分享對話框的系統分享按鈕

分享對話框顯示看板連結時，瀏覽器提供 `navigator.share` 者 SHALL 另外顯示「分享」按鈕與公開範圍提醒（`matchStage.liveShare.shareNote`）；不提供者 SHALL NOT 顯示兩者。複製鈕與 QR code SHALL 照常。按下時 MUST 在同一個點擊事件內直接呼叫系統分享，內容只有看板網址；分享進行中按鈕 SHALL 停用。使用者取消 SHALL NOT 顯示任何結果；分享完成或取消 SHALL NOT 清除分享期間按複製鈕得到的結果；其他失敗 SHALL 改為複製連結並顯示既有的已複製或無法複製訊息。分享期間對話框關閉或換成其他畫面時，晚到的結果 SHALL NOT 影響新畫面。內容高於視窗時 SHALL 可在框內捲動，標題與關閉鈕 SHALL 固定。

#### Scenario: 支援系統分享時以看板連結分享

- **GIVEN** 已登入、對話框顯示有效的看板連結，瀏覽器提供 `navigator.share`
- **WHEN** 按「分享」
- **THEN** 按鈕旁顯示 `shareNote`，且按鈕以它為說明；點擊後未經任何等待就已呼叫 1 次系統分享，參數恰為 `{ url: <畫面上的看板連結> }`；分享完成後不顯示已複製或無法複製
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.share.test.tsx`，it 名稱「支援系統分享時顯示分享鈕與公開範圍提醒，按下即以看板連結分享」

#### Scenario: 取消分享不視為失敗

- **GIVEN** 系統分享尚未結束
- **WHEN** 檢查分享鈕，再讓系統分享以 `AbortError` 結束
- **THEN** 進行中按鈕為停用；結束後恢復可按，結果訊息為空，且沒有寫入剪貼簿
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.share.test.tsx`，it 名稱「分享進行中按鈕停用，使用者取消後不顯示任何結果」

#### Scenario: 分享期間的複製結果保留

- **GIVEN** 系統分享尚未結束，使用者按「複製連結」並看到 `copied`
- **WHEN** 系統分享以 `AbortError` 結束；再重做一次，改為分享成功
- **THEN** 兩次結束後都仍顯示 `copied`，分享鈕恢復可按；重新按「分享」時先清除上一次的結果
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.share.test.tsx`，it 名稱「分享進行中按了複製，分享取消或完成後仍顯示已複製」

#### Scenario: 系統分享失敗時改為複製

- **GIVEN** 系統分享以 `AbortError` 以外的錯誤結束
- **WHEN** 剪貼簿可寫入；再以剪貼簿寫入失敗的情況重做
- **THEN** 前者剪貼簿內容等於看板連結並顯示 `copied`；後者顯示 `copyFailed`
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.share.test.tsx`，it 名稱「系統分享失敗時改為複製連結，連複製也失敗時顯示無法複製」

#### Scenario: 不支援系統分享時維持原樣

- **GIVEN** 瀏覽器沒有 `navigator.share`
- **WHEN** 對話框顯示有效的看板連結
- **THEN** 對話框的按鈕恰為複製連結、重新產生連結、停止分享與關閉，QR code 仍顯示
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.share.test.tsx`，it 名稱「不支援系統分享時對話框的按鈕與變更前相同」

#### Scenario: 晚到的分享結果不影響新畫面

- **GIVEN** 系統分享尚未結束
- **WHEN** 關閉對話框後重新開啟，連結重新顯示；再讓先前的系統分享失敗
- **THEN** 新畫面不顯示已複製或無法複製，分享鈕可按
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.share.test.tsx`，it 名稱「分享途中關閉再重開對話框，晚到的結果不影響新畫面」

#### Scenario: 英文語系的分享按鈕與提醒

- **GIVEN** 測試語系為 `en`，瀏覽器提供 `navigator.share`
- **WHEN** 對話框顯示有效的看板連結
- **THEN** 分享鈕與提醒等於 `en.json` 的 `matchStage.liveShare.share` 與 `shareNote`，且不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/LiveShareSection.share.test.tsx`，it 名稱「英文語系的分享鈕與公開範圍提醒為英文」

#### Scenario: E2E 手機尺寸下分享與捲動

- **GIVEN** 已登入的主持人有一輪回合，視窗為 375×667，系統分享以記錄參數後回 `AbortError` 的替身取代
- **WHEN** 建立看板連結後按「分享」，再捲到「停止分享」
- **THEN** 替身收到的參數恰為畫面上的看板網址；結果訊息為空；「停止分享」可完整捲入視窗，此時關閉鈕仍完整可見
- **驗收**：`nextjs-pickball/tests/e2e/user-data/live-board.spec.ts`，test 名稱「主持人在手機尺寸按分享會送出看板連結，且對話框可捲到停止分享」（E2E 驗收，合併前 gate）

### Requirement: 文字與網址的分享 helper

`nextjs-pickball/lib/share/share-text.ts` SHALL 提供 `shareText(payload, deps)`，以注入的系統分享與剪貼簿寫入函式分享文字、網址或兩者，回傳 `shared`、`copied`、`cancelled` 或 `failed`。有系統分享時 MUST 在第一次等待之前呼叫它；使用者取消（`AbortError`）SHALL 回傳 `cancelled` 且 SHALL NOT 複製；沒有系統分享或其他失敗時 SHALL 複製文字與網址（兩者皆有時以換行相接）。剪貼簿不可用或寫入失敗 SHALL 回傳 `failed`，SHALL NOT 拋出例外。同檔的 `browserShareDeps()` SHALL 只帶入瀏覽器實際提供的功能。

#### Scenario: 系統分享成功

- **WHEN** 以系統分享與剪貼簿皆可用的替身呼叫，且尚未等待回傳值
- **THEN** 系統分享已被呼叫 1 次並收到原本的內容；等待後結果為 `shared`，剪貼簿沒有被寫入
- **驗收**：`nextjs-pickball/lib/share/share-text.test.ts`，it 名稱「有系統分享時立即呼叫並回傳 shared，不寫入剪貼簿」

#### Scenario: 使用者取消

- **WHEN** 系統分享以 `AbortError` 拒絕
- **THEN** 結果為 `cancelled`，剪貼簿沒有被寫入
- **驗收**：`nextjs-pickball/lib/share/share-text.test.ts`，it 名稱「使用者取消時回傳 cancelled 且不改為複製」

#### Scenario: 退回複製

- **WHEN** 沒有系統分享，或系統分享以 `NotAllowedError` 拒絕；內容分別為只有網址、只有文字、兩者皆有
- **THEN** 結果皆為 `copied`；剪貼簿內容分別為網址、文字、「文字換行網址」
- **驗收**：`nextjs-pickball/lib/share/share-text.test.ts`，it 名稱「沒有系統分享或分享失敗時複製文字與網址並回傳 copied」

#### Scenario: 無法複製

- **WHEN** 沒有系統分享，且剪貼簿不存在或寫入被拒絕
- **THEN** 結果為 `failed`，沒有拋出例外
- **驗收**：`nextjs-pickball/lib/share/share-text.test.ts`，it 名稱「剪貼簿不存在或寫入失敗時回傳 failed」

#### Scenario: 只帶入瀏覽器提供的功能

- **WHEN** 分別在兩者皆有、皆無的 `navigator` 替身下呼叫 `browserShareDeps()`
- **THEN** 前者的兩個函式會轉呼叫 `navigator` 的對應方法；後者回傳空物件
- **驗收**：`nextjs-pickball/lib/share/share-text.test.ts`，it 名稱「browserShareDeps 只帶入瀏覽器提供的功能」

### Requirement: 說明中途人數變動的處理

工具總覽的對戰分配說明、對戰分配頁的描述，以及尚未產生回合時的說明，SHALL 寫明有人晚到或先走時，下一輪會跟著調整。尚未產生回合時的說明 SHALL 引導主揪把先走的人設為暫停，SHALL NOT 引導刪除。說法 MUST 與 `match-allocation` 的候選規則一致，SHALL NOT 宣稱會更動已開打的場次。

#### Scenario: 對戰分配頁的描述

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 `/matchmaker` 的 metadata
- **THEN** 中文描述與定稿文字相同，含「有人晚到或先走，下一輪接著排」；英文為翻譯檔的對應文字
- **驗收**：`nextjs-pickball/app/[locale]/metadata.test.ts`，it 名稱「對戰分配五頁的 generateMetadata 依語系回傳頁面描述」

#### Scenario: 預覽圖與說明同步

- **WHEN** 比對對戰分配預覽圖產生時的文字與翻譯檔
- **THEN** 相同
- **驗收**：`nextjs-pickball/i18n/share-images.test.ts`，it 名稱「圖上的文字與目前的翻譯檔相同」
