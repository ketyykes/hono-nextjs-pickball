# Proposal: post-i18n-cleanup

## Why

雙語系 L1～L9 各棒的 Final review 與 verify 留下一批「不改使用者可見行為」的整理項（`followup-runbook-f1-f4.md`「F3」，共 10 項）：已無使用者的常數、過時的註解與文件、已封存的 change id、只看 `MISSING_MESSAGE` 的英文頁 console 檢查、未斷言 `code` 不存在的後端測試等。F1、F2 已合併，趁 F4（只改 spec）之前一次收掉，避免這些殘留被下一個人當成現況引用。

## What Changes

propose 階段逐項查證後，10 項中 **8 項納入**、**2 項移出**（理由見 design「Context」與 Open Questions）：

- **`ServeIndicator` 補 `"use client"`**：`nextjs-pickball/components/scoreboard/ServeIndicator.tsx` 呼叫 `useTranslations` 卻沒有 directive；目前唯一匯入者 `TeamPanel.tsx` 是 client component，補上後行為不變。
- **刪除核心 `labels.ts` 中無使用者的常數並更新過時註解**：全 repo 盤點後，`SWAP_PLAYER_LABEL`、`SWAP_PLAYER_NO_CANDIDATE_LABEL`、`ROUND_TIMER_OFF_LABEL` 以及 runbook 未列的 `TEAM_LABELS_BY_KEY` 共 4 個常數零使用者，刪除；其餘常數 JSDoc 仍寫「元件顯示此文案」，改寫為「中文參考值／測試錨點」。
- **過時註解**：`nextjs-pickball/tests/e2e/specs/matchmaker-data-transfer.spec.ts` 第 5～6 行（仍寫「直接比對 lib 層」，實際經 `tests/zh-text/csv-vocabulary` 取自 zh-TW 詞彙資料模組）。
- **清除已封存的 change id**：`hardcoded-han-allowlist.ts` 的 `I18nChangeId` 八個 id 全部已封存，允許清單 28 項皆為 `removeIn: null`；刪除該型別，`removeIn` 型別收窄為 `null`；`hardcodedHan.test.ts` 的 `VALID_REMOVE_IN` 刪除、改為斷言每項 `removeIn` 為 `null`。五個逐 change 的守門測試以字串比對特定 id 的寫法在型別收窄後會成為 TS2367，改為比對 `!== null`（語意更強、it 名稱不變）。
- **英文首頁與互動體驗頁的 console 檢查改嚴**：`tests/e2e/i18n/guide.spec.ts`、`tour.spec.ts` 由「只看 `MISSING_MESSAGE`」改為「console error 與未捕捉例外皆不得出現」；不預建白名單，合併前 gate 若出現非產品錯誤再以註解寫明理由的白名單排除。
- **後端測試補斷言 `code` 不存在**：`hono-pickball/test/matchmaker-score.test.ts` 的四個「整批守衛」、一個「歷史主鍵衝突」與「回合不存在」共 6 處。
- **`toSample` 錯誤訊息帶樣本索引**：`nextjs-pickball/i18n/core-error-messages.test.ts`。
- **過時文件描述**：`nextjs-pickball/CLAUDE.md` 多語系節「兩個 page 都是 client component」改為三個（對戰頁、參賽者頁、統計頁）。
- **移出**：`reason` 欄位（需拆分 1,602 字、10 個 Scenario 的 `round-lifecycle` Requirement，並連動 `match-stage`、`i18n` 兩份主 spec 與允許清單最終狀態，範圍過大）；`hardcodedHan` 過期檢查漏洞（已由 L9 的 `hardcoded-han-final.test.ts` 堵住，propose 時實測確認）。
- 中文與英文可見文字逐字不變；沒有 **BREAKING** 變更。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `i18n`：MODIFIED「允許清單的最終狀態」（`removeIn` 型別只允許 `null`）、MODIFIED「寫死漢字的允許清單只減不增」（`removeIn` 說明與一則 THEN 去掉 change id 列舉）；ADDED「英文首頁與互動體驗頁在瀏覽器中沒有 console 錯誤」。

## Impact

- **產品程式碼**：`nextjs-pickball/components/scoreboard/ServeIndicator.tsx`（加一行 directive）、`packages/pickball-core/src/matchmaker/labels.ts`（刪 4 個常數、改註解）、`nextjs-pickball/i18n/hardcoded-han-allowlist.ts`（刪 `I18nChangeId`、`removeIn` 型別）。
- **測試**（逐檔理由見 design「既有測試檔變動清單」，共 11 檔，無新增檔）：`nextjs-pickball/i18n/hardcodedHan.test.ts`、`hardcoded-han-core.test.ts`、`hardcoded-han-guide.test.ts`、`hardcoded-han-matchmaker-data.test.ts`、`hardcoded-han-quiz.test.ts`、`hardcoded-han-scoreboard.test.ts`、`core-error-messages.test.ts`；`nextjs-pickball/tests/e2e/i18n/guide.spec.ts`、`tour.spec.ts`；`nextjs-pickball/tests/e2e/specs/matchmaker-data-transfer.spec.ts`；`hono-pickball/test/matchmaker-score.test.ts`。
- **文件**：`nextjs-pickball/CLAUDE.md`（只改一句）。
- 無新增使用者可見文案、不改翻譯檔、允許清單項目不增不減、不新增或升級相依、無 migration、無遠端 CF 操作；E2E 數量不變（1027）、單元測試檔數與測試數不變。
