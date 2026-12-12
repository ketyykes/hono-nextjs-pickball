# Proposal: scoreboard-wake-lock

## Why

計分板只在錄影相機開啟時申請螢幕常亮（`nextjs-pickball/hooks/useRecordingSession.ts`），一般計分時手機會在比賽空檔自動鎖屏，場邊計分者每一分都得先解鎖才能按。這是球聚現場最常見的抱怨之一，使用者 2026-12-10 選入本批（`session-ops-runbook-p1-p7.md`「P2」，原點子編號 #10）。

## What Changes

- **計分進行中保持螢幕常亮**：計分板畫面本體顯示中、計分狀態為 `"playing"` 且頁面可見時，以 `navigator.wakeLock.request("screen")` 申請；頁面回到可見時若仍在進行中就重新申請；回到 `"setup"`、變成 `"finished"`、計分板卸載，或計分板本體被提示畫面取代（場次失效、資料等待或載入中）時釋放。獨立計分板、由對戰頁進入的綁定計分板（`?match=`）、本機與雲端模式都適用。
- **靜默降級**：瀏覽器不支援或申請被拒時，畫面不顯示任何錯誤，也不留下未處理的 rejection；計分照常。
- **與錄影的常亮並存**：計分板與錄影各自持有自己的 `WakeLockSentinel`，任一方釋放不影響另一方。`useRecordingSession.ts` 與其測試**一行不改**，錄影的螢幕常亮行為與「無法保持螢幕常亮」提示逐字不變。
- **實作位置**：新增純函式模組 `nextjs-pickball/lib/scoreboard/screen-wake-lock.ts`（`holdScreenWakeLock()`，回傳停止函式），由 `nextjs-pickball/components/scoreboard/Scoreboard.tsx` 以一個 effect 依上述條件呼叫。**不新增 `hooks/` 下的檔案**（理由見 design D1：`hooks/hooksInventory.test.ts` 讀主 spec 的 hooks 歸屬清單，新增 hook 檔會讓它在封存前一直紅燈）。
- 不新增任何使用者可見文案、不新增相依；沒有 **BREAKING** 變更。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `scoreboard`：ADDED 四條 Requirement——「計分進行中保持螢幕常亮」（何時持有，`Scoreboard.tsx` 的接線）、「計分板螢幕常亮的申請與重新申請」（`holdScreenWakeLock` 的申請、背景後重新申請、停止與晚到的 sentinel）、「計分板螢幕常亮不支援或被拒時靜默降級」、「計分板螢幕常亮與錄影螢幕常亮各自持有」。`scoreboard-recording` 的敘述不變，不加 MODIFIED（design D5）。

## Impact

- **產品程式碼**：新增 `nextjs-pickball/lib/scoreboard/screen-wake-lock.ts`；修改 `nextjs-pickball/components/scoreboard/Scoreboard.tsx`（新增一個 import、一個衍生布林與一個 effect，排在所有早退之前）。
- **測試**（全為新增檔，既有測試檔零修改，見 design「既有測試檔變動清單」）：
  - `nextjs-pickball/lib/scoreboard/screen-wake-lock.test.ts`（7 個 it）
  - `nextjs-pickball/components/scoreboard/Scoreboard.wake-lock.test.tsx`（4 個 it）
  - `nextjs-pickball/tests/e2e/specs/scoreboard-wake-lock.spec.ts`（3 個 test，五個瀏覽器 project 各跑一次，`--list` +15）
- **文件**：`nextjs-pickball/CLAUDE.md`「目錄約定」的 `lib/scoreboard/` 模組列表補上 `screen-wake-lock`。
- **不改**：`nextjs-pickball/hooks/useRecordingSession.ts` 與其兩個測試檔、`hooks/hooksInventory.test.ts`、翻譯檔、`i18n/client-namespaces.ts`、寫死漢字允許清單、`playwright.config.ts`、後端、核心套件、lockfile。無 migration、無遠端 CF 操作。
- **真機行為**：Playwright 無法驗證螢幕是否真的不熄，列為使用者手動驗收（iPhone Safari、Android Chrome 各一次），不擋合併。
