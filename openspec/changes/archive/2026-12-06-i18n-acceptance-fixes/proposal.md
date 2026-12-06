# Proposal: i18n-acceptance-fixes

## Why

中英雙語系批次 S1 全站驗收審查（L9 `i18n-launch` 封存後，`main@e0c33983`）找出十一處英文文案與中文原意、站內稱呼或大小寫慣例不一致（例如拉力計分「不得採用」譯成有歧義的 `may not`、台灣在地價位漏標 Taiwan、「名單頁」同時有 the roster page 與 the Players page 兩種說法），另有一條主 spec Requirement 在 R1 加上勘誤例外句後超過 500 字，讓 `openspec validate --specs --strict` 多出一則 warning。`/en` 已在 L9 開放，這些都是使用者看得到的英文，趁批次收尾一次修正；判準由 coordinator 裁定（含 A3 第 1 輪裁決）。

## What Changes

- **只改英文，中文一字不動**：`nextjs-pickball/messages/zh-TW.json` 與 `data/quiz/questions.ts` 零變動；英文定稿逐字照 design「修正項目與定稿」
- **指南（`guide` namespace，6 個 key）**：`twMarket.title`、`levels.title` 改 sentence case；`serve.p1` 首句改為 `unlike tennis, there is no second attempt.`（沿用 R1 用 attempt 避開規則書 Second Serve 術語）；`scoring.tip` 句尾 `may not` 改為明確的 `it is not allowed`；`brands.title` 補上中文的「全球」；`twMarket.p1` 迪卡儂的括註改回中文「最方便的入手管道」之意
- **互動體驗（`tour` namespace，1 個 key）**：`carbonDesc` 標示 `in Taiwan`
- **測驗題庫（`data/quiz/questions.en.ts`，1 題）**：`score-04` 解說補上中文已有的「輸一球即換邊發球」
- **對戰分配（`matchStage` 4 個 key、`matchmakerData` 1 個 key）**：「名單頁」統一為 the Players page（按鈕 `Go to Players`），ICU 結構不變；`appendRuleSamePerson` 首句補上中文的「或已在雲端」
- **錯誤訊息（`errors.transfer.invalidJson`）**：時態與因果改為 `It may have been damaged or edited by hand, so no data was imported.`
- **coordinator 第 2 輪追加（A13～A16，只改英文）**：`guide.conclusion.title` 改 sentence case；`tour.fiberglassDesc` 標示 `in Taiwan`；`guide.brands.title` 改為 `Well-known global brands…`、`guide.twMarket.p1` 迪卡儂括註改為 `(the most convenient option)`；`errors.transfer.localStorageUnavailable`、`unsupportedVersion` 的 `, and no data was imported` 改為 `, so no data was imported`
- **主 spec 縮短**：`pickleball-guide-page`「首頁的英文語系呈現」本文由 510 字縮為 496 字（刪除與第三句重複的括註），語意不變，Scenario 原文不動
- **新增一支內容守門測試** `nextjs-pickball/messages/en-acceptance.test.ts`：斷言修正後英文片段存在、舊片段不存在（先寫、先看到紅燈，再改文案）

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `i18n`：ADDED「英文文案與中文原意及站內稱呼一致」——名單頁英文稱呼、台灣在地價位標示、三個指南段落標題的大小寫（第 2 輪追加結論標題）、規則與資料工具敘述不得弱化或漏譯中文原意
- `pickleball-guide-page`：MODIFIED「首頁的英文語系呈現」——只縮短本文（刪除重複括註「（英文術語卡不顯示中文名稱）」），行為與六個 Scenario 不變

## Impact

- **前端修改**：`nextjs-pickball/messages/en.json`（17 個 key 的值：`guide` 7、`tour` 2、`matchStage` 4、`matchmakerData` 1、`errors` 3；含第 2 輪追加的 A13～A16）、`nextjs-pickball/data/quiz/questions.en.ts`（`score-04` 解說）
- **測試**：新增前端單元 1 檔（`messages/en-acceptance.test.ts`，5 個 it）；**既有測試檔零修改**（已以 grep 確認沒有既有測試、快照或 E2E 寫死被改的英文字串；動態取值者自動跟上）；不新增、不修改 E2E
- **spec**：delta 兩份；封存後 `DO_NOT_TRACK=1 openspec validate --specs --strict` 的 WARNING 由 165 降為 164，其他 capability 不增加
- **不改**：`zh-TW.json`、`questions.ts`（中文逐字不變）；翻譯檔 key 集合、ICU 參數與 rich text 標籤；`hardcodedHan` 允許清單；後端、核心套件；相依（`pnpm-lock.yaml` 與各 `package.json` 零變動）；無 migration、不新增路由檔
- **不在範圍**（coordinator 列入 runbook 後續候選）：court-04 網高量測位置、`Player Roster` 大小寫、`scoreboard.feedback.serverSwitch` 大小寫、錄影字幕 `servingDoubles` 句構、Oxford comma 統一
- **使用者可見**：`/en`、`/en/tour`、`/en/quiz`、`/en/matchmaker`、`/en/matchmaker/data` 上述文字改為定稿；版面、互動與中文頁面不變
