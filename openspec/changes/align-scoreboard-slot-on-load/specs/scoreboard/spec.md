# Specification: scoreboard

## ADDED Requirements

### Requirement: 綁定場次的計分板頁重讀本輪設定的時機

綁定模式下，`bindingStatus` 為 `bound` 且計分狀態為 `"setup"` 時，計分板頁 SHALL 在下列時機讀取本輪設定並 dispatch 對齊動作：綁定判定完成時、`visibilitychange` 後 `document.visibilityState` 為 `"visible"` 時、`window` 的 `focus` 時；本機模式另含 key 為 `matchmaker:round:v1` 的 `storage` 事件，雲端模式 SHALL NOT 回應 `storage` 事件。其餘情況（含已開打、未判定或失效的綁定）SHALL NOT 讀取；SHALL NOT 定時輪詢或訂閱推播。事件訂閱 MUST 由 `nextjs-pickball/lib/matchmaker/slot-round-recheck.ts` 的 `subscribePageRevisit(onRevisit, { watchLocalRound })` 提供，`useScoreboardStore` 於卸載或綁定、儲存模式、帳號改變時以其回傳值取消。

#### Scenario: 頁面重新可見或取得焦點時通知重讀

- **GIVEN** 以 `subscribePageRevisit(onRevisit, { watchLocalRound: false })` 訂閱
- **WHEN** 依序在 `visibilityState` 為 `"visible"` 時 dispatch `visibilitychange`、在 `"hidden"` 時 dispatch `visibilitychange`、dispatch `window` 的 `focus`，之後呼叫取消函式並再 dispatch 一次 `focus`
- **THEN** `onRevisit` 共被呼叫 2 次（可見與焦點各 1 次；隱藏與取消後皆不呼叫）
- **驗收**：`nextjs-pickball/lib/matchmaker/slot-round-recheck.test.ts`，it 名稱「頁面重新可見或取得焦點時通知重讀，隱藏或取消訂閱後不通知」

#### Scenario: 只有監看本機回合時回應 storage 事件

- **WHEN** 分別以 `watchLocalRound: true` 與 `false` 訂閱，各 dispatch key 為 `matchmaker:round:v1` 與 key 為 `scoreboard:matches:v1` 的 `storage` 事件
- **THEN** 只有 `watchLocalRound: true` 且 key 為 `matchmaker:round:v1` 的那一次呼叫 `onRevisit`
- **驗收**：`nextjs-pickball/lib/matchmaker/slot-round-recheck.test.ts`，it 名稱「只在監看本機回合時回應回合 key 的 storage 事件」

#### Scenario: 本機綁定場次在切回頁面或其他分頁改設定時重讀

- **GIVEN** 訪客；`scoreboard:matches:v1` 有 `m1` 的 `"setup"` 槽（11 分制、發球得分制），`matchmaker:round:v1` 的回合含 `m1` 且設定相同；以 `useScoreboardStore("m1")` mount
- **WHEN** 把回合改為 15 分制後 dispatch `visibilitychange`（`visible`）；再改為落地得分制後 dispatch `focus`；再改為 21 分制後 dispatch key 為 `matchmaker:round:v1` 的 `storage` 事件
- **THEN** 每次事件後 state 與 `scoreboard:matches:v1` 的 `m1` 依序為 15 分制、15 分制落地得分制、21 分制落地得分制，`status` 仍為 `"setup"`
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「本機綁定場次在頁面重新可見、取得焦點或其他分頁改了回合時對齊」

### Requirement: 本機綁定場次的計分板頁對齊本輪設定

本機模式下，重讀 MUST 以 `readRound()` 讀取 `matchmaker:round:v1` 並 dispatch 對齊動作（`match-stage` 的 `applySlotAction` 之 `ALIGN_WITH_ROUND`）；對齊後的狀態 MUST 經既有寫入路徑寫回 `scoreboard:matches:v1` 的該場條目，畫面隨之顯示該輪的目標分數與計分方式。判定在 reducer 內以當下最新狀態進行：先處理的計分動作使狀態離開 `"setup"` 時，對齊 MUST 不改變狀態。每次對齊前 MUST 重讀 `scoreboard:matches:v1` 的該場條目，條目不存在或其 `status` 不是 `"setup"` 時 SHALL NOT 讀取回合、對齊或寫入（避免漏收事件的分頁把他處已開打的槽寫回）。重複觸發讀到相同回合時 SHALL NOT 再改變狀態或寫入。回合不存在或損壞時不對齊，計分板照常可用。雲端模式 SHALL NOT 以本機回合對齊，也 SHALL NOT 因對齊改寫 `scoreboard:matches:v1`。

#### Scenario: 本機綁定場次載入時對齊並寫回分槽

- **GIVEN** 訪客；`m1` 的槽為 `"setup"`、11 分制、發球得分制、先發球方為對方；`matchmaker:round:v1` 的回合含 `m1`，為 15 分制、落地得分制
- **WHEN** 以 `useScoreboardStore("m1")` mount
- **THEN** `bindingStatus` 為 `bound`；state 與 `scoreboard:matches:v1` 的 `m1` 皆為 15 分制、`"rally"`、`serverNumber` 1、`firstServer` `"them"`、`"setup"`
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「本機綁定場次載入時依本機回合對齊尚未開打的槽並寫回分槽」

#### Scenario: 已開打、場次失效或獨立計分板時不受本輪設定影響

- **GIVEN** 訪客；回合含 `m1`、`m2`，為 15 分制、落地得分制；`m1` 的槽為 `"playing"`、11 分制、比分 3-1；`m2` 沒有槽；`scoreboard:current:v1` 為 11 分制的 `"setup"`
- **WHEN** 分別以 `useScoreboardStore("m1")`、`useScoreboardStore("m2")`、`useScoreboardStore(null)` mount，並各 dispatch `visibilitychange`（`visible`）、`focus` 與回合 key 的 `storage` 事件
- **THEN** `m1` 的 state 與槽維持 11 分制、3-1；`m2` 為 `missing` 且不建立槽；獨立計分板維持 11 分制
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「已開打、場次失效或獨立計分板時不因本輪設定改變計分狀態也不寫入分槽」

#### Scenario: 本機對齊前分槽已在其他分頁開打或移除時不對齊

- **GIVEN** 訪客；`m1` 的槽為 `"setup"`、11 分制、發球得分制，回合含 `m1` 且設定相同；以 `useScoreboardStore("m1")` mount 後為 `bound`、`"setup"`
- **WHEN** 不觸發 `storage` 事件，直接把 `m1` 的槽改為 `"playing"`、11 分制、比分 3-1，並把回合改為 15 分制後 dispatch `visibilitychange`（`visible`）；再移除 `m1` 的槽、把回合改為落地得分制後 dispatch `focus`
- **THEN** 兩次事件後 state 皆維持 11 分制、發球得分制、`"setup"`；第一次後 `m1` 的槽仍為 `"playing"`、11 分制、3-1，第二次後 `scoreboard:matches:v1` 不含 `m1`
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「本機對齊前重讀分槽，分槽已開打或已移除時不對齊也不寫回」

#### Scenario: 直接輸入網址開啟未開打的場次時採用本輪設定

- **GIVEN** 訪客產生 11 分制、發球得分制的一輪，進入第一場的計分板後不打球，返回對戰頁，把本輪改為 15 分制、落地得分
- **WHEN** 不經場地卡，以 `page.goto` 直接開啟該場的 `/scoreboard?match=<id>`
- **THEN** 設定列顯示「本輪落地 15 分制」，隊伍面板名稱行含「落地 15 分制」；`scoreboard:matches:v1` 的該場為 15 分制、`"rally"`、`"setup"`
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「直接輸入網址開啟未開打的場次時採用本輪目前的設定」（E2E 驗收，合併前 gate）

#### Scenario: 計分板頁重新可見時採用改過的本輪設定

- **GIVEN** 訪客已開著某場未開打的計分板（本輪 11 分制、發球得分制）
- **WHEN** 在同一頁以 `page.evaluate` 把 `matchmaker:round:v1` 的回合改為 15 分制、落地得分（同一頁的寫入不觸發 `storage` 事件），確認畫面仍為「本輪 11 分制」後 dispatch `visibilitychange`
- **THEN** 設定列改為「本輪落地 15 分制」
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「計分板頁重新可見時採用另一處改過的本輪設定」（E2E 驗收，合併前 gate）

#### Scenario: 同一瀏覽器另一分頁改了本輪設定時即時採用

- **GIVEN** 訪客在分頁 A 開著某場未開打的計分板（本輪 11 分制、發球得分制），同一 context 的分頁 B 開著對戰頁
- **WHEN** 在分頁 B 把本輪改為 15 分制、落地得分，分頁 A 不做任何操作
- **THEN** 分頁 A 的設定列改為「本輪落地 15 分制」
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「同一瀏覽器另一分頁改了本輪設定時已開著的計分板即時採用」（E2E 驗收，合併前 gate）

#### Scenario: 已開打的場次重讀後仍維持原設定與比分

- **GIVEN** 訪客已開著某場計分板（本輪 11 分制、發球得分制）並得 1 分
- **WHEN** 在同一頁以 `page.evaluate` 把回合改為 15 分制、落地得分，dispatch `visibilitychange`，再得 1 分
- **THEN** 比分為 2:0，設定列仍為「本輪 11 分制」且頁面不含「本輪落地 15 分制」；`scoreboard:matches:v1` 的該場仍為 11 分制、`"sideOut"`
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「已開打的場次在計分板頁重讀本輪設定後仍維持原設定與比分」（E2E 驗收，合併前 gate）

### Requirement: 雲端綁定場次的計分板頁對齊本輪設定

雲端模式下，重讀 MUST 經 `nextjs-pickball/lib/matchmaker/slot-round-recheck.ts` 的 `createRemoteRoundReader(userId, { onRound, onUnauthorized })` 以 `fetchRemoteRound` 讀取：同一時間只允許一個在途請求，在途期間的觸發 MUST 忽略。成功且 `data` 非 `null` 時以該回合 dispatch 對齊動作；狀態因此改變時 MUST 視為使用者變更，經分槽既有的最新優先儲存以目前 version PUT，409 沿用既有衝突重載。讀取失敗、被拒絕或 `data` 為 `null` 時 SHALL NOT 改變狀態、`syncStatus` 或顯示提示；401 時呼叫 `onUnauthorized`。讀取器以該世代的 `userId` 建立，`userId`、`matchId`、儲存模式改變或卸載時 MUST 釋放，之後到達的結果 SHALL NOT 套用。

#### Scenario: 雲端回合讀取同一時間只有一個在途請求

- **GIVEN** 以 `createRemoteRoundReader("user-a", handlers)` 建立讀取器，`fetchRemoteRound` 的回應由測試決定何時完成
- **WHEN** 連續呼叫 `read()` 兩次（模擬 `focus` 與 `visibilitychange` 同時發生），完成回應後再呼叫一次
- **THEN** 前兩次只發出 1 個請求且參數為 `"user-a"`；完成後的第三次發出第 2 個請求
- **驗收**：`nextjs-pickball/lib/matchmaker/slot-round-recheck.test.ts`，it 名稱「雲端回合讀取同一時間只有一個在途請求」

#### Scenario: 雲端回合讀取成功才交出回合

- **WHEN** `fetchRemoteRound` 分別回傳 `ok`（`data` 為回合）、`ok`（`data` 為 `null`）、`ok`（`value` 為 `undefined`）、`failed`、`rejected`、`unauthorized`
- **THEN** 只有第一種呼叫 `onRound` 且參數為該回合；`unauthorized` 呼叫 `onUnauthorized` 一次；其餘皆不呼叫任何處理函式
- **驗收**：`nextjs-pickball/lib/matchmaker/slot-round-recheck.test.ts`，it 名稱「雲端回合讀取成功才交出回合，失敗不交出，未授權時通知」

#### Scenario: 釋放後才到達的讀取結果被忽略

- **GIVEN** 已呼叫 `read()` 且請求在途
- **WHEN** 呼叫 `dispose()` 後請求才以成功回應完成，之後再呼叫 `read()`
- **THEN** 釋放前發出 1 個請求；`onRound` 未被呼叫；釋放後的 `read()` 不發出請求
- **驗收**：`nextjs-pickball/lib/matchmaker/slot-round-recheck.test.ts`，it 名稱「釋放後才到達的雲端回合讀取結果被忽略」

#### Scenario: 分槽 store 只在對齊改變狀態時寫入

- **GIVEN** `useRemoteMatchSlotStore` 已載入 version 4 的 `m1`（`"setup"`、11 分制、發球得分制）
- **WHEN** dispatch 以 15 分制、落地得分制回合的對齊動作，PUT 回 version 5；再 dispatch 同一個對齊動作
- **THEN** 只有一次 PUT，`version` 為 4、資料 `targetScore` 15、`scoringMode` `"rally"`；state 為對齊結果、`syncStatus` 為 `synced`
- **驗收**：`nextjs-pickball/hooks/useRemoteMatchSlotStore.test.tsx`，it 名稱「對齊動作只在分槽改變時以目前 version 寫入」

#### Scenario: 雲端綁定場次載入後對齊並以目前版本寫入

- **GIVEN** 已登入；`GET /api/matchmaker/slots/m1` 回 version 4 的 `"setup"` 槽（11 分制、發球得分制）；`GET /api/matchmaker/round` 回含 `m1` 的回合（15 分制、落地得分制）；本機另有 `m1` 的舊槽與舊回合
- **WHEN** 以 `useScoreboardStore("m1")` mount，之後 dispatch key 為 `matchmaker:round:v1` 的 `storage` 事件
- **THEN** 分槽 PUT 一次、`version` 為 4、資料為 15 分制 `"rally"`；state 為對齊結果、`syncStatus` 為 `synced`；回合 GET 帶 `X-Expected-User-Id` 且 `storage` 事件不增加回合 GET；本機兩個 key 的內容不變
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「雲端綁定場次載入後讀取雲端回合並以目前版本寫入對齊後的分槽，且不讀寫本機回合與分槽」

#### Scenario: 讀取回合期間開打則不覆寫

- **GIVEN** 已登入；分槽為 `"setup"`、11 分制；回合 GET 在途
- **WHEN** dispatch `RALLY_WON`，之後回合 GET 才以 15 分制、落地得分制完成，再 dispatch `focus`
- **THEN** state 為 `"playing"`、11 分制、比分 1-0；所有分槽 PUT 的資料皆為 11 分制、`"playing"`；回合 GET 只有載入時那 1 次
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「雲端回合讀取在途時開打則不覆寫已開打的分槽，之後也不再讀取回合」

#### Scenario: 雲端回合讀取失敗時計分板照常可用

- **GIVEN** 已登入；分槽載入成功（`"setup"`），`GET /api/matchmaker/round` 回 500
- **WHEN** mount 後等回合 GET 完成，再 dispatch `RALLY_WON`
- **THEN** 回合 GET 被發出 1 次；`syncStatus` 維持 `synced`（不為 `load-failed`）；計分後分槽 PUT 照常送出
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「雲端回合讀取失敗時計分板照常可用且不改變同步狀態」

#### Scenario: 登入時直接輸入網址開啟未開打的場次採用雲端本輪設定

- **GIVEN** 已登入，產生 11 分制、發球得分制的一輪，進入第一場的計分板後不打球，返回對戰頁，把本輪改為 15 分制、落地得分並等到同步完成
- **WHEN** 不經場地卡，以 `page.goto` 直接開啟該場的 `/scoreboard?match=<id>`，等到帶非 0 version 的分槽 PUT 成功
- **THEN** 設定列顯示「本輪落地 15 分制」；`GET /api/matchmaker/slots/<id>` 的分槽 `targetScore` 為 15、`scoringMode` 為 `"rally"`、`status` 為 `"setup"`；本機 `scoreboard:matches:v1` 不存在
- **驗收**：`nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts`，test 名稱「登入時直接輸入網址開啟未開打的場次採用雲端本輪設定並寫回分槽」（E2E 驗收，合併前 gate）

#### Scenario: 登入時已開著的計分板頁重新可見後採用新設定

- **GIVEN** 已登入，產生 11 分制、發球得分制的一輪；同一 context 的第二個分頁經場地卡進入第一場的計分板後停留
- **WHEN** 在第一個分頁把本輪改為 15 分制、落地得分並等到同步完成，之後在第二個分頁 dispatch `visibilitychange`
- **THEN** 第二個分頁的設定列改為「本輪落地 15 分制」，且回到 `synced`
- **驗收**：`nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts`，test 名稱「登入時已開著的計分板頁重新可見後採用雲端本輪設定」（E2E 驗收，合併前 gate）

## MODIFIED Requirements

### Requirement: 對戰場次綁定與失效處理

系統 SHALL 支援以 URL search parameter `?match=<matchId>` 開啟綁定特定對戰場次的計分板；未帶該參數時 `/scoreboard` MUST 維持既有的獨立計分板行為，SHALL NOT 因本功能而改變任何既有互動。

`matchId` MUST 由頁面（server component）自 `searchParams` 讀出後以 prop 傳入計分板元件，SHALL NOT 於 client 端以 `useSearchParams()` 取得 —— prop 注入使綁定值可在單元測試直接餵入而不需 mock `next/navigation`，也不必為靜態預渲染補 Suspense 邊界（見 design Decision 3）。

**綁定的建立**：計分板 SHALL NOT 以回合資料（本機 `matchmaker:round:v1` 或雲端回合）推導場次是否存在，也 SHALL NOT 以它建立初始狀態。該場次的初始狀態（`mode`、`targetScore`、`matchId`）MUST 由對戰頁在導向前寫入分槽（seed，見 `match-stage` capability）。唯一的回合讀取是綁定有效且分槽仍為 `"setup"` 時，依「綁定場次的計分板頁重讀本輪設定的時機」對齊目標分數與計分方式；回合中找不到該場時不對齊，綁定是否有效仍只看分槽。因此對計分板而言：

> **該 `matchId` 在 `scoreboard:matches:v1` 有條目 ⟺ 綁定有效。**

此等價關係 MUST 由「重排本輪或重置名單時清除對應計分板進度」維持（見 `round-lifecycle` capability）。採此不變式而非反查回合資料，是為了不讓 `scoreboard` capability 反向相依於 matchmaker 的回合模型——該相依會使回合 schema 的任何調整都波及獨立計分板（見 design Decision 2）。對齊的判定 MUST 集中於 `nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`，頁面事件訂閱與雲端回合讀取 MUST 集中於 `nextjs-pickball/lib/matchmaker/slot-round-recheck.ts`；回合讀取（本機 `readRound`、雲端經上述讀取器）只由 `nextjs-pickball/hooks/useScoreboardStore.ts` 發起，`nextjs-pickball/hooks/useRemoteMatchSlotStore.ts` 只以 `applySlotAction` 套用對齊動作、不讀取回合；`nextjs-pickball/lib/scoreboard/` 與 `nextjs-pickball/components/scoreboard/` SHALL NOT import 回合模型，獨立計分板不讀取回合。

**失效處理**（`prd.md` §11「由計分板返回時該場次已被刪除或該輪已重設」）：以 `?match=<matchId>` 開啟但該 `matchId` 無對應條目時，系統 MUST 顯示繁體中文說明，指出可能原因（該輪已重設或該場次已被刪除）並提供兩個出口：「回到對戰頁」與「改用獨立計分板」。訊息 SHALL NOT 顯示技術錯誤碼、SHALL NOT 顯示空白畫面，也 SHALL NOT 靜默退回獨立計分板——靜默退回會讓使用者以為自己仍在計那一場，最後把分數計在無人接收的獨立槽裡。

失效狀態下系統 SHALL NOT 建立該 `matchId` 的新條目，亦 SHALL NOT 寫入 `scoreboard:current:v1`；使用者選擇「改用獨立計分板」後 MUST 導向不帶參數的 `/scoreboard`，此後才恢復獨立槽的讀寫。

**返回動線**：綁定模式的設定列 MUST 提供「返回對戰」入口導回對戰頁，並 MUST 顯示該場的場地標示（形如「場地 3」），使多場地並行時使用者能確認自己正在計哪一場。專注模式不渲染設定列（見「專注模式」Requirement），此時返回入口與場地標示一併隱藏為**預期行為**——目標分數仍由隊伍面板名稱行呈現（見「目標分數可見性」Requirement），退出專注模式即可返回。

綁定模式 SHALL NOT 改變 Undo、全螢幕、專注模式與計分規則的任何行為。

實作位於 `nextjs-pickball/app/[locale]/scoreboard/page.tsx`（讀 `searchParams`）、`nextjs-pickball/components/scoreboard/Scoreboard.tsx`、`nextjs-pickball/components/scoreboard/MatchBindingNotice.tsx` 與 `nextjs-pickball/hooks/useScoreboardStore.ts`。

#### Scenario: 綁定模式讀寫對應場次的槽

- **GIVEN** `scoreboard:matches:v1` 內存在 `m1` 的條目（15 分制、進行中）
- **WHEN** 以 `matchId = "m1"` 呼叫 `useScoreboardStore` 並在 mount 後計一分
- **THEN** hydrate 後的 state 為 `m1` 的既有進度、`matchId` 為 `"m1"`、綁定狀態為 `bound`，且計分後只有 `m1` 的條目被更新，`scoreboard:current:v1` 不被寫入
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「帶 matchId 時 hydrate 自對應槽且只寫回該槽」

#### Scenario: 未帶 matchId 時維持獨立計分板

- **GIVEN** `scoreboard:current:v1` 有合法的既有進度
- **WHEN** 不帶 `matchId` 呼叫 `useScoreboardStore`
- **THEN** hydrate 後的 state 為該進度、`matchId` 為 `null`、綁定狀態為 `standalone`，`scoreboard:matches:v1` 不被讀取也不被寫入
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「未帶 matchId 時沿用獨立槽且不觸碰分槽 key」

#### Scenario: 場次已失效時回報 missing 且不寫入任何槽

- **GIVEN** `scoreboard:matches:v1` 內不存在 `gone` 這個 matchId
- **WHEN** 以 `matchId = "gone"` 呼叫 `useScoreboardStore`
- **THEN** 綁定狀態為 `missing`，`scoreboard:matches:v1` 不新增條目，`scoreboard:current:v1` 亦不被寫入
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「matchId 無對應槽時回報 missing 且不建立新條目」

#### Scenario: 失效時顯示繁體中文說明與兩個出口

- **WHEN** 使用者開啟 `/scoreboard?match=gone`（該場次已被刪除或該輪已重設）
- **THEN** 畫面顯示繁體中文說明，內容指出可能原因並提供「回到對戰頁」與「改用獨立計分板」兩個按鈕，畫面中不出現任何技術錯誤碼或堆疊訊息
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「場次失效時顯示繁中說明與兩個出口且不顯示技術錯誤碼」

#### Scenario: 選擇改用獨立計分板

- **GIVEN** 正處於場次失效的畫面
- **WHEN** 使用者按下「改用獨立計分板」
- **THEN** 導向不帶參數的 `/scoreboard`，計分板恢復可操作並讀寫 `scoreboard:current:v1`
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「失效畫面可切換為獨立計分板並恢復計分」

#### Scenario: 綁定模式顯示場地標示與返回入口

- **GIVEN** 以 `/scoreboard?match=<場地 3 的 matchId>` 開啟
- **WHEN** 檢視設定列
- **THEN** 顯示「場地 3」標示與「返回對戰」按鈕；按下後回到對戰頁
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「綁定模式顯示場地標示且返回對戰可回到對戰頁」

#### Scenario: 綁定模式下多 viewport 仍零捲動

- **GIVEN** viewport 為 390x844（手機直向）、844x390（手機橫向）、768x1024（平板直向）或 1024x600（桌機臨界）之一
- **WHEN** 開啟 `/scoreboard?match=<有效 matchId>`
- **THEN** `document.scrollingElement.scrollHeight <= clientHeight + 1`，且兩顆「贏這球+」與「撤銷上一分」「重置比賽」按鈕的 boundingBox 完整落在 viewport 內
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「綁定模式多 viewport 零捲動：整頁不可垂直捲動且核心按鈕完整可見」

### Requirement: 登入時獨立計分板以雲端為準

`useScoreboardStore(matchId)` SHALL 為選擇器：`resolveStorageMode(useSession())` 為 `"remote"` 時，`matchId === null` 回傳
`hooks/useRemoteScoreboardStore.ts` 的狀態、`matchId` 非 `null` 回傳 `hooks/useRemoteMatchSlotStore.ts` 的狀態；`"pending"` 時回傳等待中結果（初始狀態、不做事的 `dispatch`、`bindingStatus` 為 `standalone`／`pending`、`syncStatus` 為 `"pending"`（session 無法確認時為 `"unavailable"`），見 `user-data-sync`「資料來源確定前的等待中畫面」與「session 無法確認時的阻擋畫面與本機備援」）；本機模式回傳本機實作（`hooks/useScoreboardStore.ts` 內的 `useLocalScoreboardStore`，除改以 `applySlotAction` 接受「本機綁定場次的計分板頁對齊本輪設定」的對齊動作外，程式碼與 B5 前的
`useScoreboardStore` 相同）。回傳值 MUST 為 `[state, dispatch, bindingStatus, syncStatus]`：前三個元素語意不變，`syncStatus` 型別為 `DataStatus`，本機模式在本機計分讀入前為 `"pending"`、讀入後恆為 `"local"`。

雲端實作 `useRemoteScoreboardStore({ enabled, onUnauthorized })` MUST：

1. `enabled` 由 false 變 true 時 `GET /api/scoreboard/current`（`syncStatus` 為 `loading`）；成功且 `data` 非 `null` 時 dispatch `HYDRATE`，
   `data` 為 `null` 時維持 `createInitialState()`；記下 `version`，狀態轉為 `synced`。載入成功後 SHALL NOT 立即把狀態寫回雲端。
2. 載入失敗（`failed`／`rejected`）時狀態為 `load-failed`，SHALL NOT 送出任何 PUT——在不知道雲端版本的情況下寫入只會得到 409 或覆蓋未知資料。
3. 使用者動作（dispatch）造成的狀態變更，經「最新優先的雲端儲存」以 `{ data: state, version }` PUT；成功後以回應的 `version` 更新記錄。
4. PUT 回 409 時依 `user-data-sync`「同步狀態與提示」處理衝突：重新 GET、以雲端狀態取代（`HYDRATE`；雲端 `data` 為 `null` 時回到初始狀態）、狀態為 `conflict`。
5. GET 或 PUT 回 401 時呼叫 `onUnauthorized` 並停止送出。
6. `enabled` 為 false 時不發出任何請求。

雲端分槽實作 `useRemoteMatchSlotStore({ enabled, matchId, onUnauthorized })` MUST 比照上列 1～6，差異如下：

- 讀取為 `GET /api/matchmaker/slots/:matchId`；`data` 為 `null` 時 `bindingStatus` 為 `missing`（場次已失效、已完成或已被重排），非 `null` 時 dispatch `HYDRATE` 並為 `bound`；
  載入完成前 `bindingStatus` 為 `pending`。`missing` 時 SHALL NOT 送出任何 PUT（與本機分槽「不為失效場次建立條目」一致）。
- 寫入為 `PUT /api/matchmaker/slots/:matchId`，body `{ data: state, version }`。
- 409 時重新 GET：回 `null`（該場已被送出比分或重排）時 `bindingStatus` 轉為 `missing`，畫面顯示既有的失效說明；非 `null` 時以雲端狀態取代並回報 `conflict`。
- 分槽的**建立**不由本 hook 負責：由 `CourtCard` 在導向前完成（`round-lifecycle`「登入時回合與場次分槽以雲端為準」）。
- 載入為 `bound` 後，「雲端綁定場次的計分板頁對齊本輪設定」dispatch 的對齊動作若改變狀態，MUST 視為使用者變更並以目前 version 寫入；對齊動作未改變狀態時 SHALL NOT 寫入。第 1 點「載入成功後 SHALL NOT 立即把狀態寫回雲端」只禁止把載入結果原樣寫回，不適用於與雲端內容不同的對齊結果。

後端 `PUT /api/scoreboard/current` 只存獨立計分板：`data.matchId` 非 `null` 時 MUST 回 `400 { "error": "INVALID_BODY" }`（場次分槽走 `/api/matchmaker/slots/*`，見 `round-lifecycle`「回合與送出比分的雲端 API」）。

`components/scoreboard/Scoreboard.tsx` 在 `isContentBlocked(syncStatus)`（`pending`、`unavailable`、`loading` 或 `load-failed`）時 MUST 以 `SyncStatusNotice` 取代計分畫面（此時沒有可信的比分可顯示）；
其餘非 `local` 狀態照常顯示計分畫面，並在畫面上方疊加 `SyncStatusNotice`。非 `local` 時計分板根元素 MUST 帶 `data-sync-status={syncStatus}`（E2E 等待依據），
`local` 時 SHALL NOT 帶此屬性。

#### Scenario: 後端拒絕寫入綁定場次的狀態

- **GIVEN** 已登入
- **WHEN** 以 `{ data: <matchId 為 "m1" 的合法 ScoreboardState>, version: 0 }` 呼叫 `PUT /api/scoreboard/current`
- **THEN** 回 400 與 `{ "error": "INVALID_BODY" }`，之後 GET 仍為 `{ data: null, version: 0 }`
- **驗收**：`hono-pickball/test/scoreboard-current.test.ts`，it 名稱「data.matchId 非 null 時回 400 INVALID_BODY」

#### Scenario: 選擇器在已登入且未綁定場次時改用雲端

- **GIVEN** mock `useSession` 為已登入，fetch 的 GET 回 `{ data: <比分 4:2 的狀態>, version: 3 }`
- **WHEN** `useScoreboardStore(null)` mount
- **THEN** 最終 `state.scores` 為 `{ us: 4, them: 2 }`、`syncStatus` 為 `synced`
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「已登入且未帶 matchId 時改用雲端並回傳 syncStatus」

#### Scenario: 訪客或 session 載入中時走本機

- **GIVEN** mock `useSession` 分別為 `loading`（不帶上次登入提示 `signedInHint`） 與 `ready`／`authEnabled: false`
- **WHEN** `useScoreboardStore(null)` mount 並 dispatch `RALLY_WON`
- **THEN** `syncStatus` 為 `local`；分數寫入 `localStorage["scoreboard:current:v1"]`；沒有任何對 `/api/scoreboard/*` 的請求
- **驗收**：`nextjs-pickball/hooks/useScoreboardStore.test.tsx`，it 名稱「session 載入中或訪客時走本機且 syncStatus 為 local」

#### Scenario: 雲端載入成功即還原且不立即寫回

- **GIVEN** `enabled: true`，GET 回 `{ data: <比分 7:5 的狀態>, version: 2 }`
- **WHEN** hook mount 並等待載入完成
- **THEN** `state.scores` 為 `{ us: 7, them: 5 }`、`syncStatus` 依序經過 `loading` 到 `synced`；沒有任何 PUT
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx`，it 名稱「啟用後 GET 成功即 HYDRATE 並回報 synced，且不立即寫回」

#### Scenario: 雲端尚無資料時以初始狀態起手

- **GIVEN** GET 回 `{ data: null, version: 0 }`
- **WHEN** hook mount，之後 dispatch `RALLY_WON`
- **THEN** 載入後 state 等於 `createInitialState()`；dispatch 後送出的 PUT body 之 `version` 為 0
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx`，it 名稱「雲端無資料時維持初始狀態，第一次儲存帶 version 0」

#### Scenario: 計分後以目前版本儲存

- **GIVEN** 已載入 `version: 2`
- **WHEN** dispatch `RALLY_WON`，PUT 回 `{ data, version: 3 }`，再 dispatch 一次
- **THEN** 第一次 PUT 的 `version` 為 2、第二次為 3；`syncStatus` 最後為 `synced`
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx`，it 名稱「dispatch 後以目前 version PUT 新狀態，成功後沿用回應的 version」

#### Scenario: 版本衝突時重新載入雲端狀態

- **GIVEN** 已載入 `version: 2`
- **WHEN** dispatch 後 PUT 回 409，接著的 GET 回 `{ data: <比分 9:9 的狀態>, version: 5 }`
- **THEN** `state.scores` 為 `{ us: 9, them: 9 }`、`syncStatus` 為 `conflict`；下一次 dispatch 的 PUT 帶 `version: 5`
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx`，it 名稱「PUT 回 409 時重新 GET 並以雲端狀態取代，狀態為 conflict」

#### Scenario: 載入失敗時不寫入

- **GIVEN** GET 回 500
- **WHEN** hook mount 後 dispatch `RALLY_WON`
- **THEN** `syncStatus` 為 `load-failed`，沒有任何 PUT
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx`，it 名稱「GET 失敗時狀態為 load-failed 且不送出任何 PUT」

#### Scenario: 401 時交回 session 處理

- **WHEN** 分別在 GET 與 PUT 收到 401
- **THEN** `onUnauthorized` 各被呼叫一次，之後不再送出請求
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx`，it 名稱「GET 或 PUT 回 401 時呼叫 onUnauthorized 且不再送出」

#### Scenario: 停用時不發請求

- **WHEN** 以 `enabled: false` mount 並 dispatch
- **THEN** fetch 未被呼叫
- **驗收**：`nextjs-pickball/hooks/useRemoteScoreboardStore.test.tsx`，it 名稱「enabled 為 false 時不發出任何請求」

#### Scenario: 登入後計分可在重新整理後還原

- **GIVEN** 以測試帳號的 storage state 開啟 `/scoreboard`，雲端資料已清空
- **WHEN** 得分三次、等到 `[data-sync-status="synced"]`，重新整理頁面
- **THEN** 比分仍為 3:0；`localStorage["scoreboard:current:v1"]` 不存在
- **驗收**：`nextjs-pickball/tests/e2e/user-data/scoreboard-sync.spec.ts`，test 名稱「登入後計分在重新整理後由雲端還原且不寫入本機」

#### Scenario: 另一個裝置看到同一場比賽

- **GIVEN** context A 已得分兩次並同步完成
- **WHEN** 以同一 storage state 開新的 context B 開啟 `/scoreboard`
- **THEN** B 顯示比分 2:0
- **驗收**：`nextjs-pickball/tests/e2e/user-data/scoreboard-sync.spec.ts`，test 名稱「另一個瀏覽器 context 載入同一份雲端比分」

#### Scenario: 另一裝置先寫入時顯示衝突並載入最新比分

- **GIVEN** context A 與 B 都已載入同一版本
- **WHEN** A 得分一次並同步完成，之後 B 得分一次
- **THEN** B 顯示「資料已在其他裝置更新，已重新載入最新資料」，B 的比分等於 A 的比分
- **驗收**：`nextjs-pickball/tests/e2e/user-data/scoreboard-sync.spec.ts`，test 名稱「另一裝置先寫入時顯示衝突提示並載入最新比分」

#### Scenario: 儲存失敗時提示並自動重試

- **GIVEN** 以 `page.route` 讓第一次 `PUT /api/scoreboard/current` 回 503
- **WHEN** 得分一次
- **THEN** 顯示「尚未儲存到雲端，將自動重試」；解除攔截後提示消失、`data-sync-status` 回到 `synced`，重新整理後比分保留
- **驗收**：`nextjs-pickball/tests/e2e/user-data/scoreboard-sync.spec.ts`，test 名稱「儲存失敗時顯示重試提示並於恢復後自動送出」

#### Scenario: 雲端載入失敗時不顯示計分畫面

- **GIVEN** 以 `page.route` 讓 `GET /api/scoreboard/current` 回 500
- **WHEN** 開啟 `/scoreboard`
- **THEN** 顯示「無法載入雲端資料，請重新整理頁面」，計分按鈕不存在
- **驗收**：`nextjs-pickball/tests/e2e/user-data/scoreboard-sync.spec.ts`，test 名稱「雲端載入失敗時顯示錯誤提示且不顯示計分畫面」

#### Scenario: 雲端分槽載入後為 bound 且以目前版本儲存

- **GIVEN** `enabled: true`，`GET /api/matchmaker/slots/m1` 回 `{ data: <m1 比分 2:1 的狀態>, version: 4 }`
- **WHEN** hook mount 並 dispatch `RALLY_WON`
- **THEN** `bindingStatus` 依序為 `pending`、`bound`；PUT `/api/matchmaker/slots/m1` 的 `version` 為 4；載入後沒有立即寫回
- **驗收**：`nextjs-pickball/hooks/useRemoteMatchSlotStore.test.tsx`，it 名稱「雲端分槽載入後為 bound 並以目前 version 儲存」

#### Scenario: 雲端分槽不存在時為 missing 且不寫入

- **GIVEN** GET 回 `{ data: null, version: 0 }`
- **WHEN** hook mount 並 dispatch `RALLY_WON`
- **THEN** `bindingStatus` 為 `missing`；沒有任何 PUT
- **驗收**：`nextjs-pickball/hooks/useRemoteMatchSlotStore.test.tsx`，it 名稱「雲端分槽不存在時 bindingStatus 為 missing 且不送出 PUT」

#### Scenario: 雲端分槽衝突後已被送出時轉為 missing

- **GIVEN** 已載入 `m1`（version 4）
- **WHEN** PUT 回 409，重新 GET 回 `{ data: null, version: 0 }`
- **THEN** `bindingStatus` 為 `missing`；之後的 dispatch 不送出 PUT
- **AND** 若重新 GET 回非 null 的狀態，則以其取代並回報 `conflict`
- **驗收**：`nextjs-pickball/hooks/useRemoteMatchSlotStore.test.tsx`，it 名稱「分槽 PUT 衝突後依重新載入結果轉為 missing 或 conflict」

#### Scenario: 雲端分槽的 401 與停用

- **WHEN** GET 回 401；另一次以 `enabled: false` mount 並 dispatch
- **THEN** 前者呼叫 `onUnauthorized` 一次；後者 fetch 未被呼叫
- **驗收**：`nextjs-pickball/hooks/useRemoteMatchSlotStore.test.tsx`，it 名稱「分槽 GET 回 401 時呼叫 onUnauthorized，enabled 為 false 時不發請求」

#### Scenario: 登入時場次計分板的進度由雲端還原

- **GIVEN** 以測試帳號登入，已產生一輪
- **WHEN** 從場地 1 的場地卡進入計分板、得分兩次並等到同步完成、重新整理
- **THEN** 比分仍為 2:0；本機 `scoreboard:matches:v1` 不存在
- **驗收**：`nextjs-pickball/tests/e2e/user-data/round-sync.spec.ts`，test 名稱「登入時場次計分板的進度在重新整理後由雲端還原且不寫入本機」

### Requirement: 綁定場次的隊伍標示

以 `?match=<matchId>` 開啟且綁定有效（`bindingStatus === "bound"`）時，兩隊面板 SHALL 顯示該隊球員的姓名與雙色漸層色塊：單打每隊 1 筆、雙打每隊 2 筆，資料來源為對戰頁在建立 seed 時寫入 `state.teamPlayers` 的球員顯示資訊（見 `match-stage` capability 的「場地區塊的計分板入口」Requirement）。

`teamPlayers` 為 `null` 時（獨立 `/scoreboard`，或本次變更前已建立的舊版計分板槽）MUST 維持既有的「我方」／「對方」純文字呈現，SHALL NOT 因本 Requirement 而改變任何既有互動——這是為既有的獨立計分板使用者與已在使用中的綁定場次保留的向後相容路徑，也是本 Requirement 唯一涉及的行為分歧點。

計分板 SHALL NOT 自行計算球員姓名色塊的前景文字色，MUST 直接採用 `teamPlayers` 內已算好的 `foreground` 欄位——`nextjs-pickball/lib/scoreboard/` 與 `nextjs-pickball/components/scoreboard/` 不得 import `lib/matchmaker/` 的計算邏輯（`matchmaker-scoreboard-binding` design Decision 2 的單向相依；綁定場次的回合對齊例外見「對戰場次綁定與失效處理」）。若計分板自行判斷亮度，日後 `pickTextColor` 的公式調整將只影響對戰頁而不影響計分板，兩處的文字可讀性會逐漸分歧。

`teamPlayers` 為 seed 建立當下的**快照**：球員之後改名或改色不會回頭同步既有分槽內容，需等該場次重新走一次「進入計分板」的 seed 建立流程才會更新（且該流程 SHALL NOT 覆蓋既有進度，見 `match-stage` capability 的「已有進度時再次進入不覆蓋」Scenario，因此進行中的場次即使重新進入也不會更新已顯示的姓名色塊）。此為刻意接受的限制：與 `match-history` capability「姓名快照優先於即時查表」的既有設計精神一致（球員被刪除或改名後，快照仍需完整呈現當時狀態），但兩者各自獨立實作、不共用 schema。

`teamPlayers` MUST 隨 `mode`、`firstServer`、`targetScore`、`matchId`、`courtNumber` 一併被視為「重建初始狀態時要原樣帶入」的欄位：UNDO 以「重建初始 state 後 replay」實作（見「Undo 機制」Requirement），RESET 亦重建初始狀態，兩者若未帶入 `teamPlayers`，球員姓名色塊會在使用者按下 Undo 或重置的瞬間**靜默消失**，此失效路徑僅在使用者操作 Undo／重置時顯現，正常計分完全正常，MUST 有獨立測試覆蓋。

顯示位置 MUST 為 `nextjs-pickball/components/scoreboard/TeamPanel.tsx` 既有的名稱行，SHALL NOT 新增獨立的列或區塊——理由與「目標分數可見性」Requirement 相同：頁面為 `h-dvh` + `overflow-hidden` 鎖高，新增節點會壓縮分數面板的高度預算，且溢出時的失敗模式是靜默裁切而非出現捲軸。加入球員姓名色塊後，多 viewport 零捲動的既有驗收基準（見「RWD 排版」Requirement）MUST 於綁定模式下重新確認仍然成立。

姓名色塊 MUST 顯示姓名文字，SHALL NOT 只呈現色塊而無文字——色彩不得作為唯一資訊來源（`prd.md` 12.5）。

實作位於 `nextjs-pickball/lib/scoreboard/types.ts`（`teamPlayers` 欄位與其型別）、`nextjs-pickball/lib/scoreboard/reducer.ts`（UNDO／RESET／HYDRATE 保留）與 `nextjs-pickball/components/scoreboard/TeamPanel.tsx`（既有名稱行的渲染）；seed 的建立邏輯屬 `match-stage` capability。

#### Scenario: 綁定模式兩隊面板顯示球員姓名色塊

- **GIVEN** 由對戰頁的「進入計分板」入口進入某場雙打對戰的計分板
- **WHEN** 檢視兩隊面板的名稱行
- **THEN** 每隊面板顯示該隊兩位球員的姓名，且各自帶有以其 `colorFrom`／`colorTo` 為漸層背景、`foreground` 為文字色的色塊
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「由對戰頁進入時面板顯示球員姓名」

#### Scenario: UNDO 與 RESET 保留 teamPlayers

- **GIVEN** `teamPlayers` 不為 `null`、比賽進行中且 `history.length > 0`
- **WHEN** dispatch UNDO，接著 dispatch RESET
- **THEN** 兩次的結果 state 之 `teamPlayers` 皆與原值相同（SHALL NOT 退回 `null`）
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「UNDO 與 RESET 後保留 teamPlayers，不退回 null」

#### Scenario: HYDRATE 保留 teamPlayers

- **GIVEN** localStorage 中儲存的 state 含非 `null` 的 `teamPlayers`
- **WHEN** 頁面重整後 dispatch HYDRATE
- **THEN** 還原後的 state 之 `teamPlayers` 與儲存值相同
- **驗收**：`nextjs-pickball/lib/scoreboard/reducer.test.ts`，it 名稱「HYDRATE 原樣保留帶入的 teamPlayers」

#### Scenario: 綁定模式含球員姓名色塊時多 viewport 仍零捲動

- **GIVEN** viewport 為 390x844（手機直向）、844x390（手機橫向）、768x1024（平板直向）或 1024x600（桌機臨界）之一
- **WHEN** 以帶球員姓名色塊的雙打對戰開啟 `/scoreboard?match=<有效 matchId>`
- **THEN** `document.scrollingElement.scrollHeight <= clientHeight + 1`，且兩顆「贏這球+」與「撤銷上一分」「重置比賽」按鈕的 boundingBox 完整落在 viewport 內
- **驗收**：`nextjs-pickball/tests/e2e/specs/scoreboard-binding.spec.ts`，test 名稱「綁定模式含球員姓名色塊時多 viewport 仍零捲動」
