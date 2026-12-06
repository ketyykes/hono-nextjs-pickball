# Proposal: guide-quiz-rules-corrections

## Why

L7、L8 翻譯指南與測驗題庫時，發現中文原文有多處與 2026 USA Pickleball Official Rulebook 不符（例如發球失誤一律寫成「換邊發球」、室內外球孔洞大小寫反、拉力計分的決勝分限制已不存在）；當時受 i18n 批次「中文逐字不變」約束，只修了英文的一部分，中文照原樣保留。
`/en` 的入口會在 L9 開放，使用者 2026-12-06 指示「開一個 change 處理」：在開放英文入口之前，讓兩個語系的指南與測驗都以 2026 規則書為準（runbook「使用者已定案」第 5 點、「各 change 清單」R1）。

## What Changes

- **授權修改中文內容**：本 change 依使用者 2026-12-06 的指示，**明確授權修改中文內容**，不受 i18n 批次（L1～L9）「中文逐字不變」的約束；每一處修改**中英同步**，英文措辭照 runbook 術語表
- **測驗題庫勘誤**（`nextjs-pickball/data/quiz/questions.ts`、`questions.en.ts`，七題）：`serve-05`（發球失誤＝失去發球權，雙打第一發球員失誤換隊友、第二發球員才換邊）、`serve-01`（三項揮拍限制只適用凌空發球；不再以「肚臍」定義腰部）、`serve-02`（只在擊球瞬間判定、至少一腳著地、延長線本身合法）、`score-01`（接球方贏 rally 的結果分單打／雙打 1 號／2 號）、`score-03`（「我方／對方」改發球方／接球方，僅中文）、`score-04`（1／2 號每次換邊後依站位決定、開局 0-0-2）、`foul-04`（發球員與接發球員以外的球員可站場外）。**正解索引與真假一律不變**；L8 已改過的英文 `serve-05`、`score-01` 依查證報告再補齊，`two-bounce-03` 確認與查證一致、不改
- **指南勘誤**（`nextjs-pickball/messages/{zh-TW,en}.json` 的 `guide` namespace，八個 key；`nextjs-pickball/data/guide/brands{,.en}.ts` 一筆）：`starter.tip`（室內／室外球孔洞寫反，且與測驗 `equip-04` 矛盾）、JOOLA 產地統一為「美國（源自德國桌球品牌）」、`scoring.p1`（同 `score-01` 錯法）、`scoring.tip`（拉力計分的決勝分限制已不存在、14.A 為單打與雙打皆可採用的暫行規則，錦標賽由主辦單位決定、15.C.2 列出不得採用的賽事）、`serve.p1`（下手方式限定為凌空發球，三項限制用詞對齊規則原文；標題與結論卡不改）、`serve.p2`（補「著地」與擊球瞬間）、`serve.p3`（「每場」改「每局」、「雙方互換」改「發球員與隊友互換」，僅中文）、`serve.tip`（落地發球彈跳次數不限）、`kitchen.p2`（動量犯規刪「甚至比賽已結束」）
- **新增兩支內容守門測試**：`data/quiz/questions.rules.test.ts`、`messages/guide-rules.test.ts`，斷言中英兩語系的關鍵片段存在、舊錯誤說法不再出現（先寫、先看到紅燈，再改內容）
- **既有中文快照隨內容更新**：`app/[locale]/__snapshots__/page.zh-text.test.tsx.snap` 只在指南內容修正的 GREEN commit 內以 `vitest -u` 更新，差異限於勘誤文字（design「既有測試檔變動清單」）
- **術語表新增建議**（不改 runbook，交 coordinator 收錄）：imaginary extension（延長線）、provisional rule（暫行規則）等，見 design

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `quiz`：MODIFIED「題庫依語系分為資料模組」——中文題庫「內容不變」改為「除勘誤外不變」；ADDED「測驗題庫的規則敘述與 2026 USA Pickleball 規則書一致」
- `pickleball-guide-page`：MODIFIED「首頁的英文語系呈現」——中文首頁逐字不變的例外為本 change 的勘誤內容、快照隨勘誤更新；MODIFIED「指南資料每語系一個模組並以結構一致性綁住」——中文資料模組「內容不變」改為「除勘誤外不變」；ADDED「指南的規則敘述與 2026 USA Pickleball 規則書一致」

## Impact

- **執行順序**：排在 L8 `i18n-quiz` 合併封存之後、L9 `i18n-launch` 之前（runbook 狀態快照）；與 L9 沒有重疊的檔案或 Requirement（L9 的 delta 為 `i18n`、`site-navbar`、`dev-workflow`）
- **相依**：無新增、無升級（`pnpm-lock.yaml` 與各 `package.json` 不得變動）
- **前端修改**：`data/quiz/questions.ts`、`data/quiz/questions.en.ts`、`messages/zh-TW.json`、`messages/en.json`（只動 `guide` namespace 的八個 key）、`data/guide/brands.ts`、`data/guide/brands.en.ts`（只動 JOOLA 的 `origin`）
- **測試**：新增前端單元 2 檔（18 個 it）；既有測試檔**只改 1 檔**——`app/[locale]/__snapshots__/page.zh-text.test.tsx.snap` 的 `text` 與 `blocks` 中勘誤文字（不改任何 `.test.ts(x)` 與 E2E）；不新增、不修改 E2E
- **不改**：題目 `id`、題型、選項個數、`correctIndex`、`correct`；翻譯檔 key 集合與 rich text 標籤；`guide` 以外的 namespace；互動體驗（`tour`）；`hardcodedHan` 允許清單；主 spec 以外的文件；後端、核心套件；無 migration、不新增路由檔
- **不在範圍**（查無定論，列後續候選）：「未唱報即發球屬犯規」（`guide.scoring.calloutRule`、`guide.fouls.serveFaults`）；JOOLA「在台灣沒有正式代理」是否過時（`guide.twMarket.tip`）
- **使用者可見**：`/`、`/en` 首頁九處敘述與 `/quiz`、`/en/quiz` 七題的文字改為正確說法；版面、互動與答題結果不變
