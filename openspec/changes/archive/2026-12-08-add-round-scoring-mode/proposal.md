# Proposal: add-round-scoring-mode

## Why

`add-rally-scoring-mode` 讓獨立計分板可以用落地得分制，但從對戰分配機進入的計分板仍固定是發球得分制。使用者的球友是用對戰分配機排場再進計分板計分，所以也要能在對戰頁決定這一輪用哪一種計分方式（使用者 2026-12-08 裁決）。

本 change **依賴 `add-rally-scoring-mode`**（計分板狀態的 `scoringMode`、落地得分制的規則與畫面），須在它合併封存後才開始 apply。

## What Changes

- 回合新增「計分方式」：發球得分（預設）／落地得分，與目標分數一樣是**每輪設定**，同一輪所有場地共用，於「產生本輪對戰」時決定。
- 對戰頁的本輪設定新增「計分方式」選擇器（位於目標分數之後）。尚未開始計分時可更改；該輪一開始計分就鎖定並說明原因，鎖定判定與目標分數共用同一個來源。
- 從場地區塊進入計分板時，計分板的初始狀態帶入該輪的計分方式；綁定場次的計分板以落地得分制計分、回填比分的流程不變。
- 綁定場次的計分板設定列，唯讀文字在落地得分制時改為「本輪落地 15 分制」；發球得分制維持「本輪 15 分制」。綁定模式仍不提供切換入口。
- 既有資料相容：回合的計分方式欄位帶預設值（發球得分），欄位加入前的本機回合、雲端回合與 JSON 備份讀回後照舊是發球得分制；不需要資料庫 migration、不變更 storage key。
- 重排未完成場次、臨時換人時保留該輪的計分方式。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `round-lifecycle`：新增「計分方式為每輪設定」、開始計分後鎖定、欄位向後相容與雲端保存、回合 store 的變更入口等 Requirement；MODIFIED「回合資料模型」補 `scoringMode` 欄位，「登入時回合與場次分槽以雲端為準」把回傳物件的「七個操作」改為「八個操作」、第 3 點的回合變更操作列舉納入 `setScoringMode`（其餘條文與 Scenario 不變）。
- `match-stage`：新增計分方式選擇器（選項、鍵盤操作、鎖定委派與說明、變更委派）、本輪設定跟隨回合、計分板入口的 seed 帶入計分方式、英文呈現等 Requirement。
- `scoreboard`：新增「綁定場次顯示該輪的計分方式」Requirement。
- `user-data-sync`：「資料來源確定前的等待中畫面」只把「選擇器的等待中結果」中 `useRoundStore` 的「七個操作皆回傳 `ok: false`」改為「八個操作」；其餘條文與 Scenario 不變。
- `pickball-core`：「核心錯誤帶穩定錯誤碼」只改「只給開發者看的訊息 SHALL NOT 配碼」的例外句，納入畫面以停用控制項與翻譯檔文案表達、不顯示核心訊息的設定類失敗（目前為 `setScoringMode`）；錯誤碼數量、路徑數與其餘條文與 Scenario 不變。

`i18n`、`data-transfer`、`match-history`、`match-rating` 的 Requirement 不變：不新增核心錯誤碼（鎖定時 UI 以 disabled 與翻譯檔文案表達，不顯示核心訊息，因此 `setScoringMode` 的失敗不帶 `errorCode`，由上述 `pickball-core` 例外句涵蓋）；歷史紀錄與積分只看最終比分，與計分方式無關。

## Impact

- 核心套件 `packages/pickball-core/src/matchmaker/`：`round-types.ts`（`RoundScoringModeSchema`、選項與預設常數、`RoundSchema.scoringMode`）、`round.ts`（`createRound` 的輸入、`setScoringMode`）。
- 前端 `nextjs-pickball/`：
  - `lib/matchmaker/round-settings.ts`、`lib/matchmaker/scoreboard-binding.ts`（`buildMatchSlotSeed`）、`lib/matchmaker/round-store-failure.ts`
  - `hooks/useRoundStore.ts`、`hooks/useRemoteRoundStore.ts`
  - `components/matchmaker/RoundControls.tsx`、`app/[locale]/matchmaker/page.tsx`
  - `components/scoreboard/ScoreboardSetup.tsx`
  - `messages/zh-TW.json`、`en.json`
  - 單元測試與 E2E；因 `Round`、`RoundSettings` 型別多一個必填欄位，19 個既有測試／fixture 檔要補一行（清單見 design「既有測試檔變動清單」）
- 後端 `hono-pickball/`：產品程式碼不改（回合 PUT 以核心的 `RoundSchema` 驗證並存成 JSON）；`test/helpers/matchmaker-fixtures.ts` 補欄位、`test/matchmaker-round.test.ts` 新增測試。
- 部署順序：與 `add-rally-scoring-mode` 相同，前端先於後端上線時雲端回合會掉了計分方式；須先 `hono-pickball` 後 `nextjs-pickball`。
- 英文用語：新增 1 個翻譯用語（計分方式〔句中受詞〕→ scoring method），見 design「新增翻譯用語」；其餘沿用 `add-rally-scoring-mode` 已追加的術語。
- 不受影響：歷史紀錄、積分、名單、匯出圖、計時。

## 已知限制（沿用現況，不在本 change 修正）

場次的計分板槽一旦建立就不會被覆寫。若主持人先點進某場的計分板（槽停在 `setup`、一球未打），回到對戰頁改了本輪的計分方式，再進同一場計分板，該場仍是先前的計分方式。目標分數現在就有同樣的情形。使用者 2026-12-08 指示另開 `align-setup-slot-with-round` 修正（須在本 change 合併封存後 apply）。
