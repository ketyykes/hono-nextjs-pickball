# Overview: target-score-lock-reason

## Scope

刪掉 `isTargetScoreLocked` 已經沒有畫面在用的中文鎖定原因 `reason`，讓函式只回傳 `{ locked }`；`scoreboard-binding.ts` 因此不再含寫死的漢字，從允許清單移除。主 spec 中描述這個輸出的兩條超長 Requirement 拆成多條各 ≤ 500 字。產品行為與中英文可見文字都不變。

**Size**: medium — 影響 `round-lifecycle`、`match-stage`、`i18n` 三個 capability，tasks 約 20 項，跨前端與核心兩個 workspace。
**Frontend involved**: no — 沒有介面、互動或版面變更；對戰頁原本就只讀 `.locked`，原因文案取自翻譯檔。
**DB schema touched**: no — 不碰後端。
**Data migration**: no — 不搬移資料。
**Cross-component flow**: no — 沒有新的非同步或多服務流程。

---

## What Changes

- `isTargetScoreLocked` 回傳 `{ locked }`，刪 `reason` 與 `TARGET_SCORE_LOCKED_REASON`
- 允許清單刪 `scoreboard-binding.ts`，`FINAL_PATHS` 與對戰頁守門測試同步
- `round-lifecycle`「開始計分後鎖定本輪目標分數」拆 5 條、`match-stage`「目標分數選擇器」拆 4 條
- `i18n` 例外檔由三個改為兩個，一個 Scenario 改名
- `labels.ts`、`RoundControls`、`useRoundStore` 的過時註解（`useRoundStore` 依 design Open Questions 5 擴大）

下圖對照前後狀態（只列有改變的部分）。

```
=== Before ===
isTargetScoreLocked()     : { locked, reason: "...zh..." | null }
scoreboard-binding.ts     : 1 hardcoded Han string -> in allowlist
allowlist entries         : 28
round-lifecycle lock req  : 1 req, 1,611 chars, 10 scenarios
match-stage selector req  : 1 req, 1,498 chars, 4 scenarios
validate --specs --strict : 0 ERROR / 164 WARNING

=== After ===
isTargetScoreLocked()     : { locked }
scoreboard-binding.ts     : no hardcoded Han -> not in allowlist
allowlist entries         : 27
round-lifecycle lock req  : 5 reqs, each <= 500 chars, 12 scenarios
match-stage selector req  : 4 reqs, each <= 500 chars, 4 scenarios
validate --specs --strict : 0 ERROR / 162 WARNING
```

---

## Architecture

本 change 不新增模組；下圖標出改動檔案與守門測試的連動。GREEN 必須同時刪常數與清單項目，否則 `hardcodedHan.test.ts` 的其中一個 it 會轉紅。

```
nextjs-pickball
+----------------------------------+      reads .locked only
| lib/matchmaker/                  |<-------------------------+
|   scoreboard-binding.ts          |                          |
|   - reason / constant removed    |   components/matchmaker/ |
+----------------------------------+   RoundControls.tsx      |
        | no Han literal left           (comment only) -------+
        v
+----------------------------------+
| i18n/hardcoded-han-allowlist.ts  |  - 1 entry
+----------------------------------+
        | checked by
        v
+----------------------------------+
| i18n/hardcodedHan.test.ts        |  stale / uncovered checks
| i18n/hardcoded-han-final.test.ts |  FINAL_PATHS - 1
| i18n/hardcoded-han-matchmaker    |  it renamed, asserts absent
+----------------------------------+

packages/pickball-core
+----------------------------------+
| matchmaker/labels.ts             |  JSDoc only
+----------------------------------+
```
