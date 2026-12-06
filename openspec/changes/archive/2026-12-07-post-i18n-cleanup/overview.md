# Overview: post-i18n-cleanup

## Scope

把雙語系各棒留下的小殘留一次收掉：刪沒人用的常數、改過時的註解與文件、清掉已封存的 change id、把英文頁的 console 檢查與後端錯誤碼斷言補嚴。產品行為與中英文可見文字都不變。runbook 列的 10 項中，`reason` 欄位（要拆三份主 spec）與過期檢查漏洞（已被 L9 堵住）移出。

**Size**: medium — 只影響 `i18n` 一個 capability，但 tasks 約 20 項、跨前端、後端、核心三個 workspace。
**Frontend involved**: no — 沒有任何介面、互動或版面變更（`"use client"` 不改渲染結果）。
**DB schema touched**: no — 後端只改測試。
**Data migration**: no — 不搬移資料。
**Cross-component flow**: no — 沒有新的非同步或多服務流程。

---

## What Changes

- `ServeIndicator.tsx` 補 `"use client"`
- 核心 `labels.ts` 刪 4 個零使用者常數、改過時 JSDoc
- `matchmaker-data-transfer.spec.ts` 過時註解
- 允許清單 `removeIn` 型別收窄為 `null`，刪 `I18nChangeId`／`VALID_REMOVE_IN`
- 英文首頁、互動體驗 E2E：console 任何錯誤都失敗
- 後端 6 處補「不帶 `code`」斷言；`toSample` 錯誤訊息帶索引
- `nextjs-pickball/CLAUDE.md` 改正 client page 數量

下圖對照整理前後的狀態（只列有改變的部分）。

```
=== Before ===
ServeIndicator.tsx       : uses hook, no "use client"
labels.ts exports        : 11 (4 with zero importers)
removeIn type            : I18nChangeId (8 archived ids) | null
en guide/tour console    : fail only on MISSING_MESSAGE
score conflict tests     : assert kind / status only
CLAUDE.md                : "two client pages"

=== After ===
ServeIndicator.tsx       : "use client" (same output)
labels.ts exports        : 7 (all still imported)
removeIn type            : null
en guide/tour console    : fail on any console error or pageerror
score conflict tests     : also assert no "code" key (6 places)
CLAUDE.md                : "three client pages"
```

---

## Architecture

本 change 不新增模組；下圖標出改動落在哪些 workspace 與檔案，以及允許清單型別收窄如何連動到守門測試。

```
packages/pickball-core            nextjs-pickball
+---------------------+          +------------------------------------+
| matchmaker/labels.ts|<---------| lib/matchmaker/csv-vocabulary.zh-TW |
|  - 4 consts removed |  import  | tests (CourtCard, RoundControls...) |
+---------------------+          +------------------------------------+
                                 | i18n/hardcoded-han-allowlist.ts    |
                                 |   removeIn: null  ---------------+ |
                                 |                                  v |
                                 | i18n/hardcodedHan.test.ts (null)   |
                                 | i18n/hardcoded-han-{core,guide,    |
                                 |   matchmaker-data,quiz,scoreboard} |
                                 |   .test.ts  (=== id -> !== null)   |
                                 +------------------------------------+
                                 | tests/e2e/i18n/{guide,tour}.spec   |
                                 |   errors must be empty             |
                                 +------------------------------------+
hono-pickball
+-------------------------------------+
| test/matchmaker-score.test.ts       |
|   + not.toHaveProperty("code") x5   |
|   + noRound body === {error} x1     |
+-------------------------------------+
```
