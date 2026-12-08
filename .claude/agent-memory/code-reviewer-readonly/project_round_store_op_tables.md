---
name: round-store-op-enumeration-tables
description: 新增回合 store 操作時，useRemoteRoundStore.test.tsx 內「列舉所有操作」的失敗表格常被漏掉（因 change 規則禁止改既有斷言）
metadata:
  type: project
---

`nextjs-pickball/hooks/useRemoteRoundStore.test.tsx` 有三處把所有回合 store 操作列成表格逐一斷言：載入失敗不送出（load-failed）、`enabled: false` 不發請求、載入中回 `cloudNotReady`（`notReadyOutcomes` + `expectKeyOnly`）。新增操作的 change 通常規定「既有 it 斷言不改」，結果新操作不會進這些表格，失敗路徑零覆蓋。

**Why:** add-round-scoring-mode（2026-12-08 Final Review）的 `setScoringMode` 就是這樣：程式碼逐行抄 `setTargetScore` 所以行為沒錯，但 spec 本文寫了 `cloudNotReady` 卻沒有任何測試釘住。

**How to apply:** 審查新增回合 store 操作（或其他「列舉全部操作」的測試檔）時，grep 既有操作名稱在測試檔的出現位置，確認新操作有對應的新 it（不必改舊表格，另開 it 即可）。缺少時列 Minor，並建議補一個獨立 it。相關：[[matchmaker-architecture]]
