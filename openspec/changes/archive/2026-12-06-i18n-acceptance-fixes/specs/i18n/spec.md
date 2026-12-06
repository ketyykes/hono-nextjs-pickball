# Specification: i18n

## ADDED Requirements

### Requirement: 英文文案與中文原意及站內稱呼一致

下列與各 Scenario 所列的英文文案 SHALL 忠於中文原意，不得弱化或漏譯：拉力計分在部分賽事「不得採用」，`guide.scoring.tip` SHALL 寫成明確的禁止（`not allowed`），SHALL NOT 用有歧義的 `may not`；測驗 `score-04` 開局「輸一球即換邊發球」與附加匯入規則「與雲端名稱完全相同或已在雲端」，英文 SHALL 一併寫出。互動體驗材質卡的價位描述與品牌段標題 SHALL 標示 `Taiwan`。英文指稱或前往參賽者分頁時 SHALL 寫 the Players page，按鈕為 `Go to Players`，`en.json` 的值 SHALL NOT 出現 `roster page`。指南台灣市場段、實力分級段與結論的標題（`guide.twMarket.title`、`guide.levels.title`、`guide.conclusion.title`）SHALL 用 sentence case，`Taiwan`、`NT$` 照原樣。

#### Scenario: 名單頁的英文稱呼統一為 the Players page

- **WHEN** 讀取 `en.json` 的 `matchStage.controls.insufficientPlayers`、`matchStage.emptyStage.noPlayersDescription`、`matchStage.emptyMatches.description`、`matchStage.emptyMatches.goToRoster`，並走訪 `en.json` 的所有字串值
- **THEN** 前兩者含 `on the Players page`，第三者含 `Go to the Players page`，按鈕文字為 `Go to Players`；沒有任何值含 `roster page`（不分大小寫）
- **驗收**：`nextjs-pickball/messages/en-acceptance.test.ts`，it 名稱「名單頁的英文稱呼統一為 the Players page」

#### Scenario: 台灣在地價位與全球品牌的英文描述與中文一致

- **WHEN** 讀取 `en.json` 的 `tour.carbonDesc`、`tour.fiberglassDesc` 與 `guide.brands.title`
- **THEN** `tour.carbonDesc` 為 `Responsive, great control, mid-to-high price in Taiwan`；`tour.fiberglassDesc` 為 `Affordable in Taiwan, durable, powerful`；`guide.brands.title` 為 `Well-known global brands, each with its own strengths (stars show Taiwan price levels)`
- **驗收**：`nextjs-pickball/messages/en-acceptance.test.ts`，it 名稱「台灣在地價位與全球品牌的英文描述與中文一致」

#### Scenario: 指南段落標題使用 sentence case

- **WHEN** 讀取 `en.json` 的 `guide.twMarket.title`、`guide.levels.title` 與 `guide.conclusion.title`
- **THEN** 依序為 `Where to buy in Taiwan: Taiwan market prices (NT$)`、`Skill level guide (for self-assessment)` 與 `Conclusion: key decisions from rules to gear`
- **驗收**：`nextjs-pickball/messages/en-acceptance.test.ts`，it 名稱「指南段落標題使用 sentence case」

#### Scenario: 指南與測驗的英文敘述不弱化或漏譯中文原意

- **WHEN** 讀取 `en.json` 的 `guide.serve.p1`、`guide.scoring.tip`、`guide.twMarket.p1`，以及英文題庫 `score-04` 的解說
- **THEN** `serve.p1` 含 `You get only one serve attempt; unlike tennis, there is no second attempt.`、不含 `(unlike tennis)`；`scoring.tip` 含 `though it is not allowed in some events (such as double-elimination doubles and the USA Pickleball National Championships).`、不含 `may not`；`twMarket.p1` 含 `<strong>Decathlon</strong> (the most convenient option)`、不含 `the easiest way to get started` 與 `the most convenient place to buy`；`score-04` 解說含 `so the score is called 0-0-2, and losing one rally is a side out.`
- **驗收**：`nextjs-pickball/messages/en-acceptance.test.ts`，it 名稱「指南與測驗的英文敘述不弱化或漏譯中文原意」

#### Scenario: 資料工具的英文說明與錯誤訊息符合中文所述條件

- **WHEN** 讀取 `en.json` 的 `matchmakerData.appendRuleSamePerson`、`errors.transfer.invalidJson`、`errors.transfer.localStorageUnavailable` 與 `errors.transfer.unsupportedVersion`
- **THEN** `appendRuleSamePerson` 以 `A player whose name exactly matches a cloud player's, or who is already in the cloud, is treated as the same person: they are not added again and the cloud data is not overwritten.` 開頭、不含 `whose name matches one already in the cloud exactly`；`invalidJson` 含 `It may have been damaged or edited by hand, so no data was imported.`、不含 `It may be damaged`；`localStorageUnavailable` 與 `unsupportedVersion` 皆含 `, so no data was imported.`、不含 `, and no data was imported`
- **驗收**：`nextjs-pickball/messages/en-acceptance.test.ts`，it 名稱「資料工具的英文說明與錯誤訊息符合中文所述條件」
