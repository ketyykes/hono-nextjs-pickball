# player-stats Specification

## Purpose
定義「匹克球對戰分配機」統計頁（`/matchmaker/stats`）的計算與呈現：以歷史賽果與目前參賽者名單為輸入，計算每位球員的出場、勝負與勝率、強度淨變化、最常搭檔與最常對手，並依排序規則產生排行榜；可依時間區間篩選，已離開名單但仍出現在歷史中的球員照樣列入並加以標示。統計為唯讀——瀏覽統計頁不改動任何持久化資料。本 capability 也涵蓋空狀態、可用性與無障礙，以及英文語系的統計頁。

## Requirements

### Requirement: 統計資料的計算範圍與唯讀保證

系統 SHALL 提供純函式 `nextjs-pickball/lib/matchmaker/player-stats.ts` 的
`computePlayerStats(history, players)`，以歷史紀錄各球員的 `id`（`HistoryPlayer.id`，
`nextjs-pickball/lib/matchmaker/history.ts`）為鍵計算每位球員的統計，SHALL NOT 以姓名為鍵——
姓名可改、id 不可改，以姓名為鍵會讓改名前後的紀錄被誤判成兩個人。

統計結果涵蓋的球員範圍 MUST 為「目前參賽者名單（`players`）中的每一位」與「傳入的歷史紀錄
（`history`）中出現過的每一位」兩者的聯集：名單中即使沒有任何出場紀錄的球員 MUST 出現在結果
中（出場數為 0）；已被自名單刪除但仍出現在歷史紀錄中的球員，MUST 仍出現在結果中，SHALL NOT
因為名單查無其 id 而被排除。

本函式 MUST 為純函式：SHALL NOT 修改輸入的 `history` 或 `players` 陣列或其中任何物件，
SHALL NOT 讀寫 LocalStorage，SHALL NOT 取用系統時鐘或發出任何網路請求。

#### Scenario: 名單成員即使無出場紀錄仍列入統計結果

- **GIVEN** 目前名單中有一位球員從未出現在任何歷史紀錄
- **WHEN** 呼叫 `computePlayerStats`
- **THEN** 回傳結果中含這位球員，其出場數為 0
- **驗收**：`nextjs-pickball/lib/matchmaker/player-stats.test.ts`，it 名稱「名單成員即使無出場紀錄仍列入統計結果」

#### Scenario: 已離開名單但曾出現於歷史的球員仍列入統計結果

- **GIVEN** 一筆歷史紀錄中的某位球員 id 不存在於目前傳入的名單
- **WHEN** 呼叫 `computePlayerStats`
- **THEN** 回傳結果中仍含這位球員
- **驗收**：`nextjs-pickball/lib/matchmaker/player-stats.test.ts`，it 名稱「已離開名單但曾出現於歷史的球員仍列入統計結果」

#### Scenario: 計算過程不修改輸入的歷史與名單

- **GIVEN** 一組歷史紀錄與一份名單
- **WHEN** 呼叫 `computePlayerStats`
- **THEN** 呼叫前後以 `structuredClone` 深層比對，輸入的 `history` 與 `players` 完全相同
- **驗收**：`nextjs-pickball/lib/matchmaker/player-stats.test.ts`，it 名稱「計算過程不修改輸入的歷史與名單」

---

### Requirement: 出場、勝負與勝率的計算

每位球員的出場數 MUST 為其出現在傳入歷史紀錄中的筆數；勝場、敗場與和局 MUST 依各筆紀錄的
`winner` 欄位（`"teamA"`、`"teamB"` 或 `"draw"`）與該球員所屬隊伍判定——該球員所屬隊伍與
`winner` 相同記為勝場；`winner` 為 `"draw"` 記為和局，且該場**雙方**球員 MUST 同時記和局；
其餘記為敗場。

`"draw"` SHALL NOT 被歸入敗場：`"draw"` 與 `"teamA"`／`"teamB"` 皆不相等，以二元
「相同記勝、不同記敗」判定會讓平局的雙方各被誤記一場敗場。勝場、敗場與和局三者 MUST 互斥
且窮盡——`勝場 + 敗場 + 和局` MUST 等於出場數。

勝率 MUST 為勝場除以出場數；和局計入分母、SHALL NOT 計入分子，SHALL NOT 折算為半場勝場。
出場數為 0 時勝率 MUST 為 0，SHALL NOT 產生 `NaN` 或除以零的未定義結果。

排行榜排序規則（見「排行榜排序規則」Requirement）SHALL NOT 讀取和局數——和局只影響顯示與
敗場數的正確性，不影響名次。

#### Scenario: 出場數、勝場與敗場依歷史紀錄正確加總

- **GIVEN** 某球員參與三場歷史紀錄，其中兩場所屬隊伍為 `winner`、一場不是
- **WHEN** 呼叫 `computePlayerStats`
- **THEN** 該球員的出場數為 3、勝場為 2、敗場為 1、勝率為 2/3
- **驗收**：`nextjs-pickball/lib/matchmaker/player-stats.test.ts`，it 名稱「出場數、勝場與敗場依歷史紀錄正確加總」

#### Scenario: 平局紀錄計為和局而非雙方各一敗場

- **GIVEN** 兩位球員對戰兩場，一場的 `winner` 為其中一方、另一場的 `winner` 為 `"draw"`
- **WHEN** 呼叫 `computePlayerStats`
- **THEN** 獲勝那方的出場數為 2、勝場為 1、敗場為 0、和局為 1、勝率為 1/2
- **AND** 落敗那方的出場數為 2、勝場為 0、敗場為 1、和局為 1
- **驗收**：`nextjs-pickball/lib/matchmaker/player-stats.test.ts`，it 名稱「平局紀錄計為和局而非雙方各一敗場」

#### Scenario: 出場數為零時勝率為零

- **GIVEN** 某球員的出場數為 0
- **WHEN** 呼叫 `computePlayerStats`
- **THEN** 該球員的勝率為 0，而非 `NaN`
- **驗收**：`nextjs-pickball/lib/matchmaker/player-stats.test.ts`，it 名稱「出場數為零時勝率為零而非 NaN」

---

### Requirement: 目前強度與已離開名單球員的標示

名單內球員的目前強度 MUST 直接取自傳入 `players` 中該球員目前的 `rating`，SHALL NOT 由歷史
紀錄重新推算——`rating` 是名單的即時狀態，歷史紀錄只是過去的快照。

已離開名單（不存在於傳入 `players`）的球員，目前強度 MUST 改取其在傳入 `history` 中**最近
一筆**（依 `playedAt`）紀錄的 `ratingAfter`，且結果 MUST 額外標示該球員已不在名單
（`onRoster: false`），供呈現層加註「已不在名單」。

#### Scenario: 名單內球員的目前強度取自名單目前的 rating

- **GIVEN** 某球員存在於傳入的 `players`，其 `rating` 與該球員歷史紀錄中的任一 `ratingAfter`
  皆不同
- **WHEN** 呼叫 `computePlayerStats`
- **THEN** 該球員的目前強度等於 `players` 中的 `rating`，`onRoster` 為 `true`
- **驗收**：`nextjs-pickball/lib/matchmaker/player-stats.test.ts`，it 名稱「名單內球員的目前強度取自名單目前的 rating」

#### Scenario: 已離開名單的球員取歷史最近一筆的 ratingAfter 並標示已不在名單

- **GIVEN** 某球員的 id 不存在於傳入的 `players`，但出現在兩筆時間先後不同的歷史紀錄中
- **WHEN** 呼叫 `computePlayerStats`
- **THEN** 該球員的目前強度等於**較晚**那筆紀錄的 `ratingAfter`，`onRoster` 為 `false`
- **驗收**：`nextjs-pickball/lib/matchmaker/player-stats.test.ts`，it 名稱「已離開名單的球員取歷史最近一筆的 ratingAfter 並標示已不在名單」

---

### Requirement: 強度淨變化的計算

每位球員的強度淨變化 MUST 為其所有出場紀錄中 `ratingAfter − ratingBefore` 的加總
（Σ(ratingAfter − ratingBefore)），出場數為 0 時淨變化 MUST 為 0。

#### Scenario: 強度淨變化為所有出場紀錄賽前賽後分數差的加總

- **GIVEN** 某球員參與兩場歷史紀錄，賽前賽後分數差分別為 +0.12 與 −0.05
- **WHEN** 呼叫 `computePlayerStats`
- **THEN** 該球員的強度淨變化為 0.07
- **驗收**：`nextjs-pickball/lib/matchmaker/player-stats.test.ts`，it 名稱「強度淨變化為所有出場紀錄賽前賽後分數差的加總」

---

### Requirement: 最常搭檔與最常對手的計算

最常搭檔 MUST 由該球員所有**雙打**歷史紀錄中的隊友逐筆計數，取出現次數最多者的姓名；
次數相同時 MUST 依姓名排序（依 UTF-16 code unit 比較，不使用語系排序）取序位在前者，
SHALL NOT 依紀錄出現順序或其他不穩定依據決定。該球員從未打過雙打時，最常搭檔 MUST 為
`null`，SHALL NOT 回傳空字串或拋出例外。

最常對手 MUST 由該球員所有歷史紀錄（單打與雙打皆計入）中對方隊伍的球員逐筆計數，取出現
次數最多者的姓名，同分時的判定規則與最常搭檔相同。

#### Scenario: 最常搭檔為雙打隊友中出現次數最多者

- **GIVEN** 某球員與球員甲搭檔兩次、與球員乙搭檔一次，皆為雙打
- **WHEN** 呼叫 `computePlayerStats`
- **THEN** 該球員的最常搭檔為球員甲的姓名
- **驗收**：`nextjs-pickball/lib/matchmaker/player-stats.test.ts`，it 名稱「最常搭檔為雙打隊友中出現次數最多者」

#### Scenario: 從未打過雙打時最常搭檔為 null

- **GIVEN** 某球員的所有歷史紀錄皆為單打
- **WHEN** 呼叫 `computePlayerStats`
- **THEN** 該球員的最常搭檔為 `null`
- **驗收**：`nextjs-pickball/lib/matchmaker/player-stats.test.ts`，it 名稱「從未打過雙打時最常搭檔為 null」

#### Scenario: 最常對手為對戰過的對手中出現次數最多者

- **GIVEN** 某球員與球員丙對戰兩次、與球員丁對戰一次
- **WHEN** 呼叫 `computePlayerStats`
- **THEN** 該球員的最常對手為球員丙的姓名
- **驗收**：`nextjs-pickball/lib/matchmaker/player-stats.test.ts`，it 名稱「最常對手為對戰過的對手中出現次數最多者」

---

### Requirement: 排行榜排序規則

`computePlayerStats` 的回傳結果 MUST 已依下列順序排序，不需呼叫端再另行排序：

1. 目前強度，由高到低
2. 勝率，由高到低
3. 出場數，由多到少
4. 姓名，依 UTF-16 code unit 比較由前到後

#### Scenario: 排行榜依目前強度、勝率、出場數、姓名依序排序

- **GIVEN** 四位球員的目前強度兩兩相同、勝率其中兩位相同、出場數其中兩位又相同，
  最終須以姓名決定順序
- **WHEN** 呼叫 `computePlayerStats`
- **THEN** 回傳陣列的順序依序符合目前強度、勝率、出場數、姓名四層比較規則
- **驗收**：`nextjs-pickball/lib/matchmaker/player-stats.test.ts`，it 名稱「排行榜依目前強度、勝率、出場數、姓名依序排序」

---

### Requirement: 統計依區間篩選

統計頁 SHALL 提供與歷史頁相同的五個區間篩選（今日、本週、本月、上月、更早），實作沿用
`packages/pickball-core/src/matchmaker/history-range.ts` 的 `filterHistoryByRange` 與
`nextjs-pickball/components/matchmaker/HistoryRangeFilter.tsx`，SHALL NOT 另寫一套區間邏輯。
切換區間時，排行榜 MUST 只反映該區間內的歷史紀錄——出場數、勝負、勝率、強度淨變化、最常
搭檔與最常對手皆須重新以篩選後的歷史紀錄計算；目前強度不受區間篩選影響（見「目前強度與
已離開名單球員的標示」）。初次開啟 MUST 預設選中**今日**，與歷史頁一致（`prd.md` 13.4）。

**雲端模式**（`user-data-sync`「前端依 session 選擇儲存模式」）下，篩選後的歷史 MUST 取自 `useRemoteHistory({ range })`（後端依 `rangeBounds` 的界線篩選，見 `match-history`「登入時歷史以雲端為準」），
名單取自 `useRosterStore`（雲端名單），統計 MUST 以同一個 `computePlayerStats` 計算——SHALL NOT 另寫一套區間或統計邏輯；平局計為和局（`2026-09-14-matchmaker-draw-followups`）在雲端模式同樣成立。
實作位於 `nextjs-pickball/components/matchmaker/RemoteStatsContent.tsx`，`nextjs-pickball/app/[locale]/matchmaker/stats/page.tsx` 依儲存模式擇一渲染本機或雲端內容。

**雲端模式的載入中與載入失敗**：名單可用（名單 `syncStatus` 不是 `loading`／`load-failed`）而歷史為 `loading`／`load-failed` 時，`RemoteStatsContent` MUST 保留標題與 `HistoryRangeFilter`，只把排行榜區塊換成 `SyncStatusNotice`。
篩選器在歷史 `loading`、`load-failed`、`synced` 之間轉換時 MUST 是同一個持續掛載的元素，SHALL NOT 卸載重建；焦點已在某個區間選項上時（例如以鍵盤選取區間），焦點 MUST 留在該選項上；歷史載入失敗後改選其他區間 MUST 以新區間重新載入（`match-history`「登入時歷史以雲端為準」）。
名單為 `loading`／`load-failed` 時 MUST 維持以提示取代整段內容（不顯示標題、篩選器與排行榜），且名單狀態優先於歷史狀態——切換區間無法恢復名單，保留篩選器沒有意義。
根元素帶 `data-sync-status`：名單阻斷時為名單狀態，否則為歷史狀態。**僅在**歷史為 `synced`（或其他非阻斷狀態）且 `total === 0` 時，依「空狀態的呈現」顯示引導型空狀態、不顯示篩選器；歷史 `loading`／`load-failed` 時 `useRemoteHistory` 回傳的 `total` 恆為 0（載入中的結果已清空），此時 MUST 仍顯示篩選器。

#### Scenario: 切換區間後排行榜只反映該區間的歷史紀錄

- **GIVEN** `matchmaker:history:v1` 中今日與上月皆有某球員的歷史紀錄
- **WHEN** 開啟 `/matchmaker/stats` 後切換到「上月」
- **THEN** 該球員的出場數只計入上月的紀錄，不含今日的紀錄
- **驗收**：`nextjs-pickball/tests/e2e/specs/player-stats.spec.ts`，test 名稱「切換區間後排行榜只反映該區間的歷史紀錄」

#### Scenario: 統計區間：登入時計時回合的平局在統計頁計為和局

- **GIVEN** 以測試帳號登入、雲端資料已清空，名單有兩位，已產生一輪設定計時的單打並開始計時
- **WHEN** 送出 `9` 比 `9`、開啟 `/matchmaker/stats`
- **THEN** 兩位球員的勝負和欄皆依序為 `0`、`0`、`1`，出場數皆為 1
- **驗收**：`nextjs-pickball/tests/e2e/user-data/history-sync.spec.ts`，test 名稱「登入時計時回合的平局在統計頁計為和局」

#### Scenario: 統計區間：歷史載入中與載入失敗時保留標題與區間篩選

- **GIVEN** 名單為 `synced` 且有一位球員；`useRemoteHistory` 回報 `syncStatus` 為 `loading`（另一次為 `load-failed`），回傳值與真實 hook 同形（`items: []`、`total: 0`、`droppedCount: 0`）
- **WHEN** 渲染 `RemoteStatsContent`
- **THEN** 標題「球員統計」與「歷史區間」radiogroup 皆存在且「今日」為選中；`role="status"` 的文字為該狀態的固定文案；根元素的 `data-sync-status` 為該狀態；不顯示排行榜表格與引導型空狀態
- **驗收**：`nextjs-pickball/components/matchmaker/RemoteStatsContent.test.tsx`，it 名稱「歷史載入中與載入失敗時保留標題與區間篩選並只以提示取代排行榜」

#### Scenario: 統計區間：名單載入中或載入失敗時仍以提示取代整段內容

- **GIVEN** 名單 `syncStatus` 為 `loading`（另一次為 `load-failed`），歷史為 `synced`、`total: 5`
- **WHEN** 渲染 `RemoteStatsContent`
- **THEN** `role="status"` 的文字為名單狀態的固定文案；根元素的 `data-sync-status` 為名單狀態；不顯示排行榜表格與區間篩選
- **AND** 登入後雲端名單 `GET` 回 500 時，統計頁顯示失敗提示，不顯示標題與排行榜
- **驗收**：`nextjs-pickball/components/matchmaker/RemoteStatsContent.test.tsx`，it 名稱「名單 syncStatus 為 %s 時以提示取代內容並標示 data-sync-status」；`nextjs-pickball/tests/e2e/user-data/roster-sync.spec.ts`，test 名稱「雲端名單載入失敗時對戰頁與統計頁以錯誤提示取代內容」

#### Scenario: 統計區間：切換區間時焦點留在篩選器

- **GIVEN** 名單為 `synced`，「今日」的歷史已載入（`synced`、`total: 5`）
- **WHEN** 焦點移到「本週」選項並按 Enter，歷史先回報 `loading`（`items: []`、`total: 0`）、之後回報 `synced`（`total: 5`）；接著焦點移到「本月」並按 Enter，歷史回報 `load-failed`（`items: []`、`total: 0`）
- **THEN** 「本週」在 `loading` 與 `synced` 兩個階段都是 `document.activeElement`，且與按鍵前取得的是同一個 DOM 節點；「本月」在 `load-failed` 時同樣是 `document.activeElement` 且為同一個節點
- **驗收**：`nextjs-pickball/components/matchmaker/RemoteStatsContent.test.tsx`，it 名稱「以鍵盤切換區間時焦點在歷史載入中、載入完成與載入失敗後都留在被選取的區間選項」

#### Scenario: 統計區間：歷史載入失敗後改選其他區間可重新載入

- **GIVEN** 名單為 `synced` 且有一位球員；「今日」的歷史載入失敗（`load-failed`、`total: 0`）
- **WHEN** 選取「本週」，歷史對 `thisWeek` 回報 `synced`、`total: 5`、`items` 含該球員的一場紀錄
- **THEN** `useRemoteHistory` 最後一次收到的 `range` 為 `thisWeek`；排行榜表格出現且該球員出場數為 1；不再有失敗提示，篩選器仍在且「本週」為選中
- **驗收**：`nextjs-pickball/components/matchmaker/RemoteStatsContent.test.tsx`，it 名稱「歷史載入失敗後改選其他區間會以新區間重新載入並顯示排行榜」

#### Scenario: 統計區間：登入時歷史載入失敗後切換區間重新載入成功且焦點不遺失

- **GIVEN** 以測試帳號登入、雲端名單兩位且已有一筆今日完成的對戰；以 `page.route` 攔截 `GET /api/matchmaker/history*`：測試放行前，「今日」區間的請求（只帶 `from`）回 500、「本週」區間的請求暫不回應；放行後所有請求照常轉給後端（依區間而非請求次數判定，因 dev 模式的 StrictMode 會在 mount 時送出兩次請求）
- **WHEN** 開啟 `/matchmaker/stats`，出現失敗提示後以鍵盤選取「本週」，確認載入中後放行，再以鍵盤選取「今日」
- **THEN** 失敗時標題與區間篩選可見且「今日」為選中；「本週」在 `data-sync-status="loading"` 與 `synced` 時皆為焦點所在；最後「今日」的排行榜兩位球員出場數皆為 1，焦點在「今日」選項
- **驗收**：`nextjs-pickball/tests/e2e/user-data/history-sync.spec.ts`，test 名稱「登入時統計頁歷史載入失敗後切換區間重新載入成功且焦點留在篩選器」

---

### Requirement: 統計頁的路由與呈現

系統 SHALL 於 `/matchmaker/stats` 提供球員統計與排行榜頁，實作入口為
`nextjs-pickball/app/[locale]/matchmaker/stats/page.tsx`，掛載
`nextjs-pickball/components/matchmaker/PlayerStatsTable.tsx` 呈現排行榜。頁面 MUST 可被
直接開啟，不相依任何前一畫面留下的記憶體狀態（比照 `match-history` 的「歷史頁的導覽入口」
既有先例）。

排行榜表格 MUST 依序顯示下列欄位：名次、球員（色塊＋姓名）、目前強度、出場數、勝負和、
勝率、強度淨變化、最常搭檔、最常對手。球員色塊 MUST 沿用既有雙色漸層
（`colorFrom`／`colorTo`）與 `nextjs-pickball/lib/matchmaker/colors.ts` 的 `pickTextColor`
決定前景色，SHALL NOT 另寫一套亮度判斷。已不在名單的球員 MUST 於姓名旁顯示可讀的文字標示
（不得只以顏色或樣式區分），標示文字取自
`packages/pickball-core/src/matchmaker/labels.ts` 的具名常數，SHALL NOT 在元件內寫死字面量。

勝負和欄 MUST 依序顯示勝場、敗場與和局三個數字，三者 MUST 恆常顯示（值為 0 時顯示 `0`），
SHALL NOT 在和局為 0 時隱藏第三個數字——同一欄在不同列有不同數量的數字會讓讀者無法判斷
哪個數字是哪一項。欄位總數 MUST 維持九欄，SHALL NOT 為和局另闢第十欄（寬度下限 390px 為
硬條件，見「統計頁的可用性、無障礙與唯讀保證」）。

#### Scenario: 直接開啟 /matchmaker/stats 顯示排行榜表格

- **GIVEN** 已有至少一場歷史紀錄
- **WHEN** 直接在網址列輸入 `/matchmaker/stats`
- **THEN** 頁面載入排行榜表格，且表格標題列同時含名次、球員、強度、出場、勝負和、勝率、
  淨變化、常搭檔、常對手九項欄位名稱
- **驗收**：`nextjs-pickball/tests/e2e/specs/player-stats.spec.ts`，test 名稱「直接開啟 /matchmaker/stats 可載入排行榜表格」

#### Scenario: 勝負和欄依序顯示勝場敗場與和局三個數字

- **GIVEN** 一位球員的勝場為 2、敗場為 1、和局為 1
- **WHEN** 渲染 `PlayerStatsTable`
- **THEN** 該列的勝負和欄依序含 `2`、`1`、`1` 三個數字
- **AND** 表格標題列的該欄名稱為「勝負和」
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerStatsTable.test.tsx`，it 名稱「勝負和欄依序顯示勝場敗場與和局三個數字」

#### Scenario: 球員色塊沿用既有漸層且已不在名單者有文字標示

- **GIVEN** 排行榜中有一位仍在名單的球員與一位已不在名單的球員
- **WHEN** 渲染 `PlayerStatsTable`
- **THEN** 仍在名單者的色塊背景為其 `colorFrom`→`colorTo` 漸層、前景色等於直接呼叫
  `pickTextColor` 的回傳值；已不在名單者的姓名旁出現可讀的文字標示
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerStatsTable.test.tsx`，it 名稱「球員色塊沿用既有漸層且已不在名單者有文字標示」

---

### Requirement: 空狀態的呈現

`matchmaker:history:v1` 完全沒有任何紀錄時，統計頁 SHALL 顯示
`nextjs-pickball/components/matchmaker/EmptyHistory.tsx` 的引導型空狀態（`range={null}`），
SHALL NOT 顯示只有標題列的空表格——排行榜在完全沒有資料時沒有任何可排序的意義。

雲端模式下「完全沒有任何紀錄」MUST 以 `GET /api/matchmaker/history` 回應的 `total === 0` 判定（而非篩選後的 `items` 為空）——否則使用者在「上月」沒有紀錄時會被誤導成「從未打過」。

#### Scenario: 完全沒有歷史紀錄時顯示引導型空狀態

- **GIVEN** `matchmaker:history:v1` 沒有任何紀錄
- **WHEN** 開啟 `/matchmaker/stats`
- **THEN** 畫面顯示引導型空狀態，不顯示排行榜表格
- **驗收**：`nextjs-pickball/tests/e2e/specs/player-stats.spec.ts`，test 名稱「完全沒有歷史紀錄時顯示引導型空狀態」

#### Scenario: 統計空狀態：雲端 total 為 0 時統計頁顯示引導型空狀態

- **GIVEN** 雲端模式，`useRemoteHistory` 回 `{ items: [], total: 0, syncStatus: "synced" }`
- **WHEN** 渲染 `RemoteStatsContent`
- **THEN** 顯示引導型空狀態、不顯示排行榜表格
- **AND** `total` 為 5 而 `items` 為空時，顯示排行榜表格（名單成員皆為出場 0）
- **驗收**：`nextjs-pickball/components/matchmaker/RemoteStatsContent.test.tsx`，it 名稱「雲端 total 為 0 時顯示引導型空狀態，否則顯示排行榜」

---

### Requirement: 統計頁的可用性、無障礙與唯讀保證

排行榜表格 MUST 於支援寬度下限 **390px**（與 `site-navbar`／`match-stage` 一致）不造成整頁
橫向溢出（`document.scrollingElement` 的 `scrollWidth <= clientWidth + 1`）；表格本身可於
自身容器內橫向捲動。

色彩 SHALL NOT 作為唯一資訊來源：已不在名單的標示、勝負與排名皆 MUST 有文字或數字表達，
不得只靠色塊或樣式區分（`prd.md` 12.5）。區間篩選控制項 MUST 可由鍵盤操作且具備可存取名稱
（沿用 `HistoryRangeFilter` 既有的 `role="radiogroup"` 實作）。

統計頁 SHALL NOT 呼叫任何 store 的 setter，SHALL NOT 改變回合、名單或歷史等 LocalStorage
資料的**內容**。本機模式 SHALL NOT 發出任何網路請求；雲端模式 MUST 只發出讀取請求（`GET /api/matchmaker/players`
與 `GET /api/matchmaker/history`），SHALL NOT 發出任何寫入請求，雲端內容元件 SHALL NOT 掛載 `useRoundStore`（統計不需要回合）。

上述唯讀保證的界線：統計頁比照 `/matchmaker` 對戰頁直接持有 `useRosterStore`／
`useRoundStore`，兩個 hook 的 write effect 會在 hydrate 後把三個 LocalStorage key 各自
**重新序列化寫回**（既有 hydration 行為，非統計頁引入）。這種等值的重新序列化 SHALL NOT
被視為「修改」——寫回的是同一份資料經目前 schema 序列化後的形狀，對應用程式自己寫出的
資料而言逐位元組相同。此界線僅涵蓋等值重新序列化，SHALL NOT 據以放寬前段：任何會改變
資料語意內容的寫入仍在禁止之列。

#### Scenario: 排行榜表格於支援寬度下限不造成整頁橫向溢出

- **GIVEN** viewport 為 390x844、已有多筆歷史紀錄
- **WHEN** 開啟 `/matchmaker/stats`
- **THEN** `document.scrollingElement` 的 `scrollWidth` 不大於 `clientWidth + 1`
- **驗收**：`nextjs-pickball/tests/e2e/specs/player-stats.spec.ts`，test 名稱「排行榜表格於支援寬度下限不造成整頁橫向溢出」

#### Scenario: 瀏覽統計頁不改動任何持久化資料

- **GIVEN** `matchmaker:roster:v1`、`matchmaker:round:v1`、`matchmaker:history:v1` 皆已有資料
- **WHEN** 開啟 `/matchmaker/stats` 並依序切換五個區間
- **THEN** 三個 key 的內容與操作前逐字相同
- **驗收**：`nextjs-pickball/tests/e2e/specs/player-stats.spec.ts`，test 名稱「瀏覽統計頁不改動任何持久化資料」

#### Scenario: 統計頁唯讀：登入時瀏覽統計頁只發出讀取請求

- **GIVEN** 以測試帳號登入，雲端已有歷史
- **WHEN** 開啟 `/matchmaker/stats` 並依序切換五個區間
- **THEN** 對 `/api/*` 的請求方法皆為 GET；`/api/matchmaker/*` 的請求路徑只有 `/api/matchmaker/players` 與 `/api/matchmaker/history`（不含回合與分槽）
- **驗收**：`nextjs-pickball/tests/e2e/user-data/history-sync.spec.ts`，test 名稱「登入時瀏覽統計頁只發出名單與歷史的讀取請求」

### Requirement: 英文語系的統計頁

英文語系下，`LocalStatsContent`、`RemoteStatsContent` 的標題與說明，以及 `PlayerStatsTable` 的九個欄位名稱、表格可存取名稱、「尚無紀錄」佔位與「已不在名單」標示 SHALL 以 `matchmakerStats` 與 `matchmakerLabels` namespace 呈現英文；中文語系文案與本 change 前逐字相同。
主 spec「統計頁的路由與呈現」所稱取自 `labels.ts` 具名常數的「已不在名單」標示，自本 change 起改由翻譯檔 `matchmakerLabels.notOnRoster` 提供，`zh-TW` 值與 `PLAYER_NOT_ON_ROSTER_LABEL` 逐字相同；元件 SHALL NOT 寫死字面量，也 SHALL NOT 匯入 `labels.ts`。
勝率沿用現行的整數四捨五入加「%」，強度沿用兩位小數，兩語系相同。

#### Scenario: 英文語系的排行榜表格

- **GIVEN** 測試語系設為 `en`；兩筆統計，其中一位已不在名單、最常搭檔為 `null`
- **WHEN** 渲染 `PlayerStatsTable`
- **THEN** 欄位名稱依序為「Rank」「Player」「Current rating」「Played」「W-L-D」「Win rate」「Rating change」「Top partner」「Top opponent」；表格可存取名稱為「Player leaderboard」；已不在名單者旁標示「No longer on roster」；`null` 欄顯示「No record」
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerStatsTable.en.test.tsx`，it 名稱「英文語系的排行榜欄位、可存取名稱與標示為英文」

#### Scenario: 中文語系的已不在名單標示與核心參考值相同

- **GIVEN** 測試語系為 `zh-TW`
- **WHEN** 執行既有的 `PlayerStatsTable.test.tsx`（以 `labels.ts` 的 `PLAYER_NOT_ON_ROSTER_LABEL` 斷言）
- **THEN** 全部通過，零修改
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerStatsTable.test.tsx`，it 名稱「球員色塊沿用既有漸層且已不在名單者有文字標示」（regression guard）

#### Scenario: 英文語系的統計頁標題

- **GIVEN** 測試語系設為 `en`；本機模式、名單與歷史已載入
- **WHEN** 渲染 `LocalStatsContent`
- **THEN** `h1` 為「Player stats」，說明段落與區間篩選不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/LocalStatsContent.en.test.tsx`，it 名稱「英文語系的統計頁標題、說明與區間篩選為英文」

#### Scenario: 英文語系的統計頁在瀏覽器中為英文

- **GIVEN** 前後端 dev server 皆已啟動，訪客，本機有英文姓名球員的名單與今日歷史，視窗寬 375
- **WHEN** 開啟 `/en/matchmaker/stats`；另停用 JavaScript 開啟同一網址
- **THEN** 啟用 JavaScript 時可見「Player stats」與英文欄位名稱，`main` 不含中日韓字元，頁面沒有水平捲動；停用 JavaScript 時 `main` 含 `data-sync-status="pending"` 的等待中提示（統計在 hydration 後才計算）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-data.spec.ts`，test 名稱「英文語系的歷史頁與統計頁顯示英文且不溢出手機寬度」與「英文語系的歷史頁、統計頁與資料頁在 JavaScript 載入前即為英文且不含對戰時間」（E2E 驗收，合併前 gate）
