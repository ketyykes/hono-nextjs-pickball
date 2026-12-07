# Proposal: guide-rule-errata

## Why

R1（`guide-quiz-rules-corrections`）封存後還留三處與 2026 USA Pickleball Official Rulebook 不一致或說明不完整的內容：測驗 `court-04` 把 36 英吋寫成在「柱子兩側」量測（規則書 3.B.6 是在球網與**邊線外緣**交會處量，網柱在邊線外），`guide.scoring.tip` 漏了拉力計分只報兩個數字（14.A.3）與雙打換邊前只有一位發球員（14.A.5），`guide.fouls.p2` 以「發球方」當失去發球權的主詞，與 R1 改過的 `scoring.p1`「發球員失去發球權」不一致。使用者 2026-12-07 裁決開本 change，三項中英同步修改（`followup-runbook-f1-f4.md`「V2」）。

## What Changes

- **測驗 `court-04` 解說**：中文「柱子兩側高度為 36 英吋」改為「兩側邊線處高度為 36 英吋」，英文 `at the posts` 改為 `at the sidelines`，與指南 `guide.court.p3` 一致。題目、選項、正解不變。
- **`guide.scoring.tip`**：在「決勝分也不例外」之後補一句：報分只報兩個數字（發球方分數—接球方分數）、雙打每次換邊前只有一位發球員；其餘文字（含 `i18n` 主 spec 釘住的英文禁止句）逐字保留。
- **`guide.fouls.p2`**：改為「發球方犯規時，發球員失去發球權（單打與雙打第二發球員換邊、雙打第一發球員換隊友）」，用語與 `scoring.p1` 一致；接球方犯規的後半句不變。
- 單元測試：`questions.rules.test.ts`、`guide-rules.test.ts` 各加新 it 斷言新片段、排除舊說法（真紅燈）；中文首頁快照隨指南勘誤在 GREEN commit 以 `-u` 更新。
- 翻譯檔 key 集合、rich text 標籤、題目 `id`／題型／選項數／`correctIndex` 皆不變；沒有 **BREAKING** 變更。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `quiz`：「測驗題庫的規則敘述與 2026 USA Pickleball 規則書一致」列舉加入 `court-04`，新增 Scenario「場地題與規則書一致」，「勘誤不改變題目結構與正解」改為八題。
- `pickleball-guide-page`：「指南的規則敘述與 2026 USA Pickleball 規則書一致」的 `scoring.tip` 描述補兩點並加入 `fouls.p2`；Scenario「計分敘述正確」補斷言，新增 Scenario「犯規後果敘述正確」。

## Impact

- **產品內容**：`nextjs-pickball/data/quiz/questions.ts`、`questions.en.ts`（各改 `court-04` 解說一句）；`nextjs-pickball/messages/zh-TW.json`、`en.json`（各改 `guide.scoring.tip`、`guide.fouls.p2`）。
- **測試**（逐檔理由見 design「既有測試檔變動清單」，共 3 檔，無新增檔）：`nextjs-pickball/data/quiz/questions.rules.test.ts`、`nextjs-pickball/messages/guide-rules.test.ts`、`nextjs-pickball/app/[locale]/__snapshots__/page.zh-text.test.tsx.snap`。
- 前端單元測試數 +3（新增 3 個 it），檔數不變；後端、核心不變；E2E 不改、數量不變。
- 中文可見文字只在首頁 `#scoring`、`#fouls` 兩段與測驗 `court-04` 解說改變（預期 diff 見 tasks 3.6；`/quiz` 首屏不顯示解說，頁面擷取比對看不到 `court-04`）。
- 不新增或升級相依、無 migration、不動路由與 metadata、無遠端 CF 操作；術語表不追加（用語皆已在表內，見 design D5）。
