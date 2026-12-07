# Proposal: target-score-lock-reason

## Why

`isTargetScoreLocked` 回傳的 `reason`（`TARGET_SCORE_LOCKED_REASON`，固定中文）自雙語系 L5 起已沒有任何介面使用：對戰頁只讀 `.locked`，原因文案改取翻譯檔。它只剩測試斷言在用，卻讓主 spec 仍寫「輸出為布林值與鎖定原因」，也讓 `scoreboard-binding.ts` 必須留在寫死漢字的允許清單。F3 propose 實測範圍過大而移出，使用者 2026-12-07 裁決另開本 change（`followup-runbook-f1-f4.md`「V5」）。

## What Changes

- **刪除鎖定原因欄位**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.ts` 刪除 `TargetScoreLockResult.reason` 與 `TARGET_SCORE_LOCKED_REASON`；`isTargetScoreLocked` 改為回傳只含 `locked` 的 `{ locked }`（理由見 design D1）。唯一產品呼叫端 `nextjs-pickball/components/matchmaker/RoundControls.tsx` 本來就只讀 `.locked`，程式碼不必改，只更新引用 Requirement 名稱的註解（第 56、100 行）。
- **同步過時註解**：核心 `packages/pickball-core/src/matchmaker/labels.ts` 中 `ROUND_TIMER_LOCKED_REASON` 的 JSDoc 提到「不重用它回傳的 reason」，改寫為與翻譯檔的對照；`RoundControls.test.tsx` 兩段提到「`isTargetScoreLocked` 回傳的鎖定原因／reason」的註解一併改寫。
- **允許清單合法收窄**：刪除常數後 `scoreboard-binding.ts` 不再含寫死的漢字，從 `nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 刪除該項；`hardcoded-han-final.test.ts` 的 `FINAL_PATHS` 同步刪除，`hardcoded-han-matchmaker.test.ts` 的 it 改名並改為斷言該檔不在清單內。
- **主 spec 拆分**：`round-lifecycle`「開始計分後鎖定本輪目標分數」本文 1,611 字、`match-stage`「目標分數選擇器」本文 1,498 字，兩者都寫了「輸出為布林值與（繁體中文）鎖定原因」。兩條都拆成多條各 ≤ 500 字的 Requirement，原名保留給「判定條件」與「選項」那一條；寫 `reason` 的兩個 Scenario 改寫。
- **`i18n` 同步**：「對戰頁與參賽者頁不在寫死漢字的允許清單內」的例外檔由三個改為兩個，Scenario「matchmaker 目錄項目已收窄且三個例外檔為永久項目」改名。
- openspec 1.17 的 MODIFIED 不允許少掉既有 Scenario，也沒有改 Scenario 名稱的語法（propose 實測，見 design D2），三份 delta 一律以「RENAMED 為暫名 → REMOVED 暫名 → ADDED」完成。
- 產品行為、中英文可見文字逐字不變；沒有 **BREAKING** 變更（`isTargetScoreLocked` 只在本 repo 內使用）。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `round-lifecycle`：「開始計分後鎖定本輪目標分數」拆成 5 條（原名保留給判定條件；另 ADDED「目標分數鎖定只計入本輪場次的計分板槽」「目標分數鎖定時 UI 停用並說明原因」「目標分數鎖定判定為只回傳是否鎖定的純函式」「目標分數鎖定判定與 setTargetScore 的拒絕條件方向一致」）；純函式輸出改為 `{ locked }`。
- `match-stage`：「目標分數選擇器」拆成 4 條（原名保留給選項與來源；另 ADDED「目標分數選擇器的鎖定委派與說明」「目標分數選擇器在開始計分前可更改」「目標分數選擇器的鍵盤操作」）；不再描述純函式輸出鎖定原因。
- `i18n`：「對戰頁與參賽者頁不在寫死漢字的允許清單內」例外檔改為兩個，一個 Scenario 改名。

## Impact

- **產品程式碼**：`nextjs-pickball/lib/matchmaker/scoreboard-binding.ts`（刪欄位、常數，改 JSDoc）、`nextjs-pickball/i18n/hardcoded-han-allowlist.ts`（刪一項）、`packages/pickball-core/src/matchmaker/labels.ts`（只改一段 JSDoc）。
- **測試**（逐檔理由見 design「既有測試檔變動清單」，共 4 檔，無新增檔）：`nextjs-pickball/lib/matchmaker/scoreboard-binding.test.ts`（8 處斷言改寫、新增 1 個 it）、`nextjs-pickball/i18n/hardcoded-han-final.test.ts`、`nextjs-pickball/i18n/hardcoded-han-matchmaker.test.ts`、`nextjs-pickball/components/matchmaker/RoundControls.test.tsx`（只改註解）。
- `RoundControls.tsx` 與 `nextjs-pickball/hooks/useRoundStore.ts` 只改引用 Requirement 名稱的註解（coordinator 於 apply 後擴大，見 design Open Questions 5），程式碼不改；不改翻譯檔、不新增或修改使用者可見文案、不新增或升級相依、無 migration、無遠端 CF 操作。
- 前端單元測試數 +1（新增 it「鎖定判定的回傳值只有 locked 欄位」），檔數不變；後端、核心不變；E2E 數量不變。
- 主 spec 封存後：`round-lifecycle`、`match-stage`、`i18n` 三條 Requirement 移到各自檔尾（三步寫法的代價）；`validate --specs --strict` 預期 0 ERROR／162 WARNING（少兩個超長 WARNING）。
