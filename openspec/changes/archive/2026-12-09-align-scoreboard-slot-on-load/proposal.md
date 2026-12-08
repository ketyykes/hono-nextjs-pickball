# Proposal: align-scoreboard-slot-on-load

## Why

上一個 change `align-setup-slot-with-round`（已封存於 `openspec/changes/archive/2026-12-08-align-setup-slot-with-round/`）只在「從對戰頁按下進入計分板」的當下對齊尚未開打的分槽，留下兩個已知限制：

1. 用瀏覽器的「下一頁」、直接輸入網址或重新整理回到計分板頁，不經入口，進過但未開打（`setup`）的分槽仍是舊的目標分數與計分方式。
2. 已開著的計分板頁（同一瀏覽器另一分頁，或另一台裝置）在主持人改了本輪設定後不會更新。

使用者 2026-12-09 裁決以一個 change 解決：計分板頁自己在載入、重新可見與取得焦點時重讀本輪設定；同一瀏覽器的其他分頁改了本機回合時即時反映。**不做定時輪詢、不做即時推播。**

## What Changes

- 計分板頁在綁定模式（`?match=<id>`）且分槽仍為 `setup` 時，自行讀取該場所屬的本輪設定：未登入讀 localStorage 的回合（`matchmaker:round:v1`），登入讀雲端回合（`GET /api/matchmaker/round`）。目標分數或計分方式與分槽不同時對齊分槽，判定沿用上一個 change 的 `alignSetupSlot`（只換這兩項並重建初始狀態，保留先發球方、球員顯示資訊、場地編號與對戰方式）。
- 讀取時機：綁定判定完成時（頁面載入、重新整理、直接輸入網址、瀏覽器上一頁／下一頁）、頁面重新可見時（`visibilitychange` 後為 `visible`）、視窗取得焦點時（`focus`）；本機模式另在其他分頁改了 `matchmaker:round:v1` 時（`storage` 事件）。
- 本機模式：對齊結果經既有寫入路徑寫回 `scoreboard:matches:v1`。雲端模式：對齊結果經分槽既有的最新優先儲存，以目前版本 PUT；版本衝突沿用既有的重新載入。
- 已開打（`playing`、`finished`）的分槽一律不動。對齊在計分板的 reducer 內以當下最新狀態判定，因此在讀取回合期間就開打的場次不會被覆寫。本機模式每次對齊前另重讀該場分槽，條目不存在或已開打時不對齊也不寫回（避免漏收事件的分頁覆寫他處進度）。
- 雲端回合讀取失敗、離線或伺服器回應異常時不阻擋計分板、不顯示新提示；401 交回既有的 session 處理。`focus` 與 `visibilitychange` 同時發生時只發出一次回合讀取。
- 登入時不讀寫本機的回合與分槽；換帳號時丟棄前一帳號在途的回合讀取。
- 不新增文案、storage key、資料形狀、migration、相依；後端與核心套件不改。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `match-stage`：新增「依目前回合判定綁定槽是否需要對齊」（純函式 `alignSlotWithRound` 與計分板的對齊動作）；修改「尚未開打的計分板槽對齊該輪設定」最後一句（不再是「對齊只發生在入口」）。
- `scoreboard`：新增「綁定場次的計分板頁重讀本輪設定的時機」「本機綁定場次的計分板頁對齊本輪設定」「雲端綁定場次的計分板頁對齊本輪設定」；修改「對戰場次綁定與失效處理」的「綁定的建立」（計分板原本 SHALL NOT 讀取回合資料，改為只在對齊尚未開打的分槽時讀取，綁定是否有效仍只看分槽）與「登入時獨立計分板以雲端為準」（本機實作接受對齊動作；雲端分槽載入後的對齊寫入是「載入後不立即寫回」的例外）；verify 第 1 輪另修改「綁定場次的隊伍標示」的相依界線半句，使其與「綁定的建立」一致。

`round-lifecycle`、`user-data-sync`、`pickleball-guide-page`（hooks 歸屬清單）的 Requirement 不變：回合讀取沿用既有的 `fetchRemoteRound`、`readRound`，不新增 hook 檔案（判定見 design Open Questions）。

## Impact

- 前端 `nextjs-pickball/`：
  - `lib/matchmaker/scoreboard-binding.ts`（新增純函式 `alignSlotWithRound`、型別 `SlotAction`、純函式 `applySlotAction`）
  - `lib/matchmaker/slot-round-recheck.ts`（新檔：`subscribePageRevisit` 事件訂閱、`createRemoteRoundReader` 單一在途的雲端回合讀取）
  - `hooks/useScoreboardStore.ts`（本機實作改用 `applySlotAction`；選擇器在綁定且為 `setup` 時接上讀取與對齊）
  - `hooks/useRemoteMatchSlotStore.ts`（reducer 接受對齊動作，只在狀態改變時視為使用者變更）
  - 單元測試：`lib/matchmaker/scoreboard-binding.test.ts`、`lib/matchmaker/slot-round-recheck.test.ts`（新檔）、`hooks/useRemoteMatchSlotStore.test.tsx`、`hooks/useScoreboardStore.test.tsx`
  - E2E：`tests/e2e/specs/scoreboard-binding.spec.ts`、`tests/e2e/user-data/round-sync.spec.ts`
- `components/scoreboard/**` 不改（畫面沿用既有的狀態呈現）；`lib/scoreboard/**` 不改。
- 後端 `hono-pickball/`、核心套件 `packages/pickball-core/`：不改（回合讀取與分槽帶版本寫入都是既有 API）。
- 無新文案、無新 storage key、無資料形狀變更、無 migration、無新相依。
- 登入時，綁定且未開打的計分板頁每次載入、重新可見或取得焦點時多一次 `GET /api/matchmaker/round`（需要對齊時再多一次分槽 PUT）；已開打的計分板頁不發出這個請求。

## 已知限制（本 change 不處理）

- **一直亮著停在計分板頁的裝置**（沒有重新載入，也沒有切換可見性或焦點，例如場邊常亮的平板）不會重讀本輪設定。主持人改了本輪目標分數或計分方式後，該裝置仍顯示舊設定；若有人在上面開始計分，該場會以舊設定開打並鎖定本輪設定。本 change 的因應是操作面：**主持人改完設定後，提醒場邊重新整理一次**。不新增 UI 提示、不做定時檢查（之後再評估）。對應 design Non-Goals。
- 另一台裝置先開打了同一場，而本頁仍停在舊的 `setup` 畫面時，本頁的對齊寫入會收到版本衝突並載入已開打的分槽，同時顯示既有的「資料已在其他裝置更新」提示（不會覆寫已開打的分槽）。
