# Proposal: align-setup-slot-with-round

## Why

場次的計分板槽一旦建立就不會再被更新。主持人點進某場的計分板但一球未打（槽停在 `setup`），回對戰頁改了本輪的目標分數或計分方式（此時尚未鎖定，可以改），再進同一場時，計分板仍是先前的設定，與對戰頁顯示的本輪設定不一致。目標分數一直有這個問題，`add-round-scoring-mode` 加入每輪計分方式後多了一個會不一致的欄位。使用者 2026-12-08 指示另開 change 一併修正。

本 change **依賴 `add-round-scoring-mode`**（回合與計分板槽的 `scoringMode`），須在它合併封存後才開始 apply。

## What Changes

- 從對戰頁進入計分板時，若該場的槽仍是 `setup`（一球未打），且槽的目標分數或計分方式與本輪不同，先把這兩項對齊本輪設定再進入。
- 對齊時保留使用者在計分板上選過的先發球方，以及球員顯示資訊、場地編號；已經開打（`playing`、`finished`）的槽照舊原樣保留，不受影響。
- 本機模式：由既有的 `ensureMatchSlot` 完成對齊並寫回 `scoreboard:matches:v1`。
- 雲端模式：建立分槽回 409（已存在）時，先讀回該分槽，需要對齊就以讀回的版本寫入，完成後才導向；讀取或寫入失敗時不導向並顯示既有的錯誤提示（不再靜默用舊設定進入）。
- 「尚未開打」的判定與鎖定本輪設定的判定用同一個條件（`status === "setup"`），所以「本輪設定還能改」與「槽還能被對齊」的範圍一致。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `match-stage`：修改「場地區塊的計分板入口」（已有條目時不再一律原樣保留：未開打的槽要對齊該輪設定）與「計分板入口的 seed 帶入該輪計分方式」（「已有條目時不覆蓋」一句改為指向新規則）；新增「尚未開打的計分板槽對齊該輪設定」Requirement。
- `round-lifecycle`：修改「登入時回合與場次分槽以雲端為準」中雲端入口的一段（409 後先對齊再導向）；新增「雲端模式進入計分板時對齊尚未開打的分槽」Requirement。

`scoreboard`、`pickball-core`、`user-data-sync` 的 Requirement 不變：重建初始狀態沿用計分板既有的 `RESET` 語意，不新增 Action、不改後端。

## Impact

- 前端 `nextjs-pickball/`：
  - `lib/matchmaker/scoreboard-binding.ts`（新增純函式 `alignSetupSlot`、`ensureMatchSlot` 改用它）
  - `lib/matchmaker/remote-slot-entry.ts`（新檔：雲端入口流程 `ensureRemoteMatchSlot`）
  - `components/matchmaker/CourtCard.tsx`（雲端入口改呼叫 `ensureRemoteMatchSlot`）
  - 單元測試：`lib/matchmaker/scoreboard-binding.test.ts`、`lib/matchmaker/remote-slot-entry.test.ts`（新檔）、`components/matchmaker/CourtCard.test.tsx`
  - E2E：`tests/e2e/specs/scoreboard-binding.spec.ts`、`tests/e2e/user-data/round-sync.spec.ts`
- 後端 `hono-pickball/`、核心套件 `packages/pickball-core/`：不改（分槽的讀取與帶版本寫入都是既有 API）。
- 無新文案、無資料庫 migration、無新相依。
- 雲端模式再次進入已存在的分槽時多一次 GET（需要對齊時再多一次 PUT）。

## 已知限制（本 change 不處理）

- 對齊只發生在「從對戰頁按下進入計分板」的當下。另一台裝置（或另一個分頁）已經開著該場的計分板頁且尚未開打時，主持人改了本輪設定，那個已開啟的頁面不會自動更新；要等主持人從對戰頁再進一次該場，雲端分槽才會被對齊，而已開著的那一頁在下一次寫入時會收到版本衝突並重新載入。
- 用瀏覽器的「下一頁」或直接輸入網址回到計分板頁不經過入口，不會對齊。
