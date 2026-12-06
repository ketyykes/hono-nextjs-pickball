# Design: i18n-acceptance-fixes

## Context

- 現況（propose 時 `main@e0c33983`，L9 `i18n-launch` 合併 `f8da42de`、封存 `aac297d5` 之後）：兩個語系全站上線，`/en` 已開放切換鈕與搜尋索引。
- 中英雙語系批次 S1 全站驗收審查出英文文案問題；coordinator 裁定本 change 修 A1～A12 共十二項（簡報「A. 本 change 要修的項目」），B 類五項不在範圍。A3 的原定稿與既有測試、主 spec 衝突，coordinator 第 1 輪裁決改採「選項 1」（見 Decision「A3 沿用 attempt」）。apply 完成後 coordinator 第 2 輪裁決追加 A13～A16（只改英文，見「修正項目與定稿」與 Open Questions「coordinator 第 2 輪裁決」），在同一分支以同一套 TDD 流程完成（tasks §4）。
- 文案位置：
  - 翻譯檔：`nextjs-pickball/messages/en.json`（`guide`、`tour`、`matchStage`、`matchmakerData`、`errors` 五個 namespace 共 17 個 key：A1～A11 的 13 個，加上 A13～A16 新增的 `guide.conclusion.title`、`tour.fiberglassDesc`、`errors.transfer.localStorageUnavailable`、`errors.transfer.unsupportedVersion`；A15 再改 A5、A6 已改過的 `guide.brands.title`、`guide.twMarket.p1`）。key 集合、ICU 參數、rich text 標籤分別由 `messages/messages.test.ts`、`messages/rich-tags.test.ts` 綁住。
  - 英文題庫：`nextjs-pickball/data/quiz/questions.en.ts`（`QUESTION_BANK_EN`）的 `score-04` 解說。
- 中文來源（**本 change 不改**）：`messages/zh-TW.json`、`data/quiz/questions.ts`。中文首頁快照 `app/[locale]/__snapshots__/page.zh-text.test.tsx.snap` 因此不受影響。
- A10 的語意依據：`nextjs-pickball/lib/sync/local-import.ts` 的附加預覽「id 或名稱已在雲端者略過」（第 185、204 行），與中文「與雲端名稱完全相同或已在雲端」一致；舊英文只講名稱相同，漏了「已在雲端」（id 相同）。
- 主 spec：`pickleball-guide-page`「首頁的英文語系呈現」本文 510 字（以 openspec 1.17.0 的 `MarkdownParser.parseSpec` 計算：Requirement 標題之後、第一個 Scenario 之前），`validate --specs --strict` 目前 WARNING 總數 165，比本批開始前多 1 則。
- 既有守門與本 change 的關係：`messages/guide-rules.test.ts`（R1）對 `guide.serve.p1` 英文 `mustExclude` 了 `there is no second serve`，主 spec「指南的規則敘述與 2026 USA Pickleball 規則書一致」的 Scenario「發球敘述正確」也寫明不得出現該片段；`messages/tw-market-label.test.ts` 要求 `guide.twMarket.title` 含 `Taiwan` 與 `NT$`；`questions.rules.test.ts` 對 `score-04` 英文有包含／排除片段。新定稿全部符合這些既有守門（見「既有測試檔盤點與變動清單」）。

## Goals

1. A1～A11 與 A13～A16 的英文值逐字等於本檔「修正項目與定稿」（`guide.brands.title`、`guide.twMarket.p1` 以 A15 定稿為最終值，取代 A5、A6），中文值零變動。
2. 每一處修正都有單元測試守住：新片段存在、舊片段不再出現（先紅後綠）。
3. A12：「首頁的英文語系呈現」本文 ≤ 500 字、語意不變、六個 Scenario 原文不變；封存後 strict WARNING 總數 165 → 164，其他 capability 不增加。
4. 既有測試檔零修改；翻譯檔 key 集合、ICU 參數與 rich text 標籤不變。

## Non-Goals

- 不改中文（`zh-TW.json`、`questions.ts`）。
- 不改 B 類五項：court-04 網高量測位置（中英都寫柱子，改中文需使用者授權）、`Player Roster` 大小寫（術語表定案）、`scoreboard.feedback.serverSwitch` 大小寫（被 scoreboard 主 spec 與 `Scoreboard.en.test.tsx` 釘住）、錄影字幕 `servingDoubles` 句構、Oxford comma 統一。
- 不改其他 `guide.*.title` 的大小寫：審查只點出 A1、A2 兩處；`guide.conclusion.title` 原為 Title Case，propose 時不在 A 範圍（propose 審查第 1 輪 W1），coordinator 第 2 輪裁決追加為 A13。ADDED Requirement 的 sentence case 條款因此只點名 `guide.twMarket.title`、`guide.levels.title`、`guide.conclusion.title` 三個標題，不寫「所有標題」的通用約束與斷言。
- 不改 key 名稱（`matchStage.emptyMatches.goToRoster` 的 key 保留，只改值）。
- 不新增、不修改 E2E；不改 runbook（新增用語只列建議，由 coordinator 收錄）。

## 修正項目與定稿

「現有原文」取自 `main@e0c33983`；「定稿」為 apply 時**逐字**寫入的值。每項只替換列出的片段，同一值的其餘文字不動。被替換片段在**該 key 的值內**恰好出現 1 次；在檔案層級替換時須帶足以唯一定位的前後文（例如 `on the roster page` 在 `en.json` 全檔出現 2 次，GREEN 後 `on the Players page` 全檔會出現 4 次），或以 key 路徑定位後只在該值內替換。

| # | 位置 | 現有原文（被替換片段） | 定稿（替換後片段） | 理由 |
|---|---|---|---|---|
| A1 | `en.json` `guide.twMarket.title`（整值） | `Where to Buy in Taiwan: Taiwan Market Prices (NT$)` | `Where to buy in Taiwan: Taiwan market prices (NT$)` | 其他段落標題（結論標題由 A13 一併改為 sentence case）皆為 sentence case；術語表「台灣市場價格＝Taiwan market prices (NT$)」 |
| A2 | `en.json` `guide.levels.title`（整值） | `Skill Level Guide (for Self-Assessment)` | `Skill level guide (for self-assessment)` | 同上；術語表「實力分級／自評＝skill levels／self-assessment」 |
| A3 | `en.json` `guide.serve.p1`（首句） | `You get only one serve attempt; there is no second attempt (unlike tennis).` | `You get only one serve attempt; unlike tennis, there is no second attempt.` | 括號後置讀起來突兀；沿用 attempt 避開規則書 Second Serve 術語（見 Decision「A3 沿用 attempt」） |
| A4 | `en.json` `guide.scoring.tip`（句尾） | `though some events (such as double-elimination doubles and the USA Pickleball National Championships) may not.` | `though it is not allowed in some events (such as double-elimination doubles and the USA Pickleball National Championships).` | 規則書 15.C.2 是禁止；`may not` 可讀成「可能不」，中文原文是「不得採用」 |
| A5 | `en.json` `guide.brands.title`（整值） | `Well-known brands, each with its own strengths (stars show Taiwan price levels)` | `Top global brands, each with its own strengths (stars show Taiwan price levels)` | 中文「全球知名品牌各有所長」有「全球」 |
| A6 | `en.json` `guide.twMarket.p1`（片段） | `<strong>Decathlon</strong> (the easiest way to get started)` | `<strong>Decathlon</strong> (the most convenient place to buy)` | 中文「最方便的入手管道」講購買管道，不是入門難度 |
| A7 | `en.json` `tour.carbonDesc`（整值） | `Responsive, great control, mid-to-high price` | `Responsive, great control, mid-to-high price in Taiwan` | 台灣在地價位必須標示台灣（批次硬規則） |
| A8 | `questions.en.ts` `score-04` 解說（句尾） | `so the score is called 0-0-2.` | `so the score is called 0-0-2, and losing one rally is a side out.` | 中文同題有「輸一球即換邊發球」，英文漏譯 |
| A9a | `en.json` `matchStage.controls.insufficientPlayers`（片段） | `on the roster page` | `on the Players page` | 名單頁統一為 the Players page（ICU 結構不動） |
| A9b | `en.json` `matchStage.emptyStage.noPlayersDescription`（片段） | `on the roster page` | `on the Players page` | 同上 |
| A9c | `en.json` `matchStage.emptyMatches.description`（片段） | `Go to the roster page` | `Go to the Players page` | 同上 |
| A9d | `en.json` `matchStage.emptyMatches.goToRoster`（整值） | `Go to roster` | `Go to Players` | 按鈕文字與分頁名稱 Players 一致 |
| A10 | `en.json` `matchmakerData.appendRuleSamePerson`（首句） | `A player whose name matches one already in the cloud exactly is treated as the same person: they are not added again and the cloud data is not overwritten.` | `A player whose name exactly matches a cloud player's, or who is already in the cloud, is treated as the same person: they are not added again and the cloud data is not overwritten.` | 中文「與雲端名稱完全相同或已在雲端」；實作為 id 或名稱任一相同即略過 |
| A11 | `en.json` `errors.transfer.invalidJson`（片段） | `It may be damaged or edited by hand, and no data was imported.` | `It may have been damaged or edited by hand, so no data was imported.` | 時態（損毀發生在過去）與因果（因此未匯入） |
| A13 | `en.json` `guide.conclusion.title`（整值） | `Conclusion: Key Decisions from Rules to Gear` | `Conclusion: key decisions from rules to gear` | 與其他段落標題一致用 sentence case（coordinator 第 2 輪裁決） |
| A14 | `en.json` `tour.fiberglassDesc`（整值） | `Affordable, durable, powerful` | `Affordable in Taiwan, durable, powerful` | 相對價位同樣是台灣在地價位，與 A7 carbon 一致標示 Taiwan（coordinator 第 2 輪裁決） |
| A15a | `en.json` `guide.brands.title`（整值；現有原文為 A5 定稿） | `Top global brands, each with its own strengths (stars show Taiwan price levels)` | `Well-known global brands, each with its own strengths (stars show Taiwan price levels)` | 中文「全球知名品牌」沒有「頂尖」之意（coordinator 第 2 輪裁決，取代 A5 定稿） |
| A15b | `en.json` `guide.twMarket.p1`（片段；現有原文為 A6 定稿） | `<strong>Decathlon</strong> (the most convenient place to buy)` | `<strong>Decathlon</strong> (the most convenient option)` | 避免與同句 `the main places to buy` 重複（coordinator 第 2 輪裁決，取代 A6 定稿） |
| A16a | `en.json` `errors.transfer.localStorageUnavailable`（片段） | `, and no data was imported` | `, so no data was imported` | 與 `invalidJson`、`invalidStructure` 同組句構一致，表達因果（coordinator 第 2 輪裁決）；其餘文字不變 |
| A16b | `en.json` `errors.transfer.unsupportedVersion`（片段） | `, and no data was imported` | `, so no data was imported` | 同上 |
| A12 | 主 spec `pickleball-guide-page`「首頁的英文語系呈現」本文（以 delta MODIFIED） | `英文依本 Requirement（英文術語卡不顯示中文名稱）。` | `英文依本 Requirement。` | 本文 510 → 496 字；括註與同一 Requirement 第三句「英文版擊球術語卡片只顯示英文名稱與說明，SHALL NOT 顯示中文名稱列」重複，且有 Scenario「英文擊球術語卡片不顯示中文名稱列」守住，刪除不改語意 |

替換後的完整值（供逐字比對；未列者見上表「整值」列）：

- `guide.serve.p1`：`You get only one serve attempt; unlike tennis, there is no second attempt. A volley serve (hitting the ball before it bounces) must be hit <strong>underhand</strong>, which means meeting three requirements at contact: the paddle must be moving in a clear upward arc, the ball must be no higher than the waist, and the highest point of the paddle head must not be above the highest part of the wrist joint.`
- `guide.scoring.tip`：`<strong>Rally scoring</strong> has been added as an optional rule: the winner of every rally scores a point, including the game-winning point. It is a provisional rule for singles and doubles; tournament directors decide whether to use it, though it is not allowed in some events (such as double-elimination doubles and the USA Pickleball National Championships).`
- `guide.twMarket.p1`：`In Taiwan, the main places to buy are <strong>momo shop</strong> (the widest online selection), <strong>Shopee</strong> (JNICE has an official flagship store there), <strong>Decathlon</strong> (the most convenient place to buy), and brand websites such as HEAD Taiwan and MARC. For in-person shopping, JellySport and other specialist venues also sell on site.`
- `score-04` 英文解說：`The third number is the server number. After each side out, the player who should be on the right according to the team's score serves first as server 1; when the team loses a rally, the partner serves as server 2, and when server 2 loses a rally, it is a side out. At the start of each game, the first serving team gets only one server, so the score is called 0-0-2, and losing one rally is a side out.`
- `matchStage.controls.insufficientPlayers`：`{format, select, singles {Singles} other {Doubles}} needs {required, plural, one {# player} other {# players}} per match, but {available, plural, =0 {no players are} one {only # player is} other {only # players are}} available. Change who is sitting out on the Players page or add players.`
- `matchStage.emptyStage.noPlayersDescription`：`Add players or bring sitting-out players back on the Players page before arranging matches.`
- `matchStage.emptyMatches.description`：`Not enough players to form a match. Go to the Players page to change who is sitting out or add players.`
- `matchmakerData.appendRuleSamePerson`：`A player whose name exactly matches a cloud player's, or who is already in the cloud, is treated as the same person: they are not added again and the cloud data is not overwritten. Appended history is credited to that cloud player. Leading and trailing spaces are ignored, but differences in letter case, full-width versus half-width characters, or spaces in the middle make them different players.`
- `errors.transfer.invalidJson`：`The backup file is not valid JSON. It may have been damaged or edited by hand, so no data was imported. Make sure the file is intact, or export a new backup and try again.`

A13～A16 的現有原文取自分支 HEAD `96fb39fa`（A13、A14、A16 與 `main@e0c33983` 相同；A15 為 A5、A6 定稿）。A15 生效後，上列 `guide.twMarket.p1` 為中間值，最終值以下列為準：

- `guide.twMarket.p1`（最終）：`In Taiwan, the main places to buy are <strong>momo shop</strong> (the widest online selection), <strong>Shopee</strong> (JNICE has an official flagship store there), <strong>Decathlon</strong> (the most convenient option), and brand websites such as HEAD Taiwan and MARC. For in-person shopping, JellySport and other specialist venues also sell on site.`
- `errors.transfer.localStorageUnavailable`：`This browser cannot use LocalStorage right now. It may be in private browsing mode or blocking storage, so no data was imported. Switch to normal browsing or another browser and try again.`
- `errors.transfer.unsupportedVersion`：`This backup version is not supported. Only version 1 backups can be read, so no data was imported. Use a backup in the current format, or export a new backup now.`

## Decisions

### Decision: 只改英文、精準替換、中文與結構不動

**Choice**：A1～A11 只動 `en.json` 13 個 key 的值與 `questions.en.ts` 一個字串；以「被替換片段在該 key 值內恰好出現 1 次」的精準字串替換完成，不重新格式化整檔；`zh-TW.json`、`questions.ts` 零變動；key 名稱、ICU 參數、rich text 標籤、題目 id／題型／選項／正解全部不變。

**Rationale**：審查結論都是英文對中文原意的偏差，中文本身沒問題；精準替換讓 `git diff main` 只出現定稿所在的行，審查與比對可機械化。

**Alternatives considered**：
- 順便統一其他段落標題或 Oxford comma：B 類已裁定不在範圍，擴大會讓既有 E2E 與快照的影響面難以掌握。
- 把 `goToRoster` key 改名為 `goToPlayers`：要同步改元件與 client namespace，屬重構，對使用者無差異。

### Decision: A3 沿用 attempt，不用 second serve（coordinator 第 1 輪裁決）

**Choice**：`guide.serve.p1` 首句定稿為 `You get only one serve attempt; unlike tennis, there is no second attempt.`。

**Rationale**：簡報原定稿含 `there is no second serve`，但 R1 審查 S2 已刻意避開這個片段：規則書第 2 節把 Second Serve (Doubles) 定義為雙打第二發球員的發球，會撞名。R1 的守門測試 `messages/guide-rules.test.ts`（`mustExclude` 該片段）與主 spec Scenario「發球敘述正確」都把它列為不得出現。leader 在 propose 前停下回報，coordinator 裁定採選項 1：只調整語序、沿用 attempt，既有測試與 R1 Requirement 都不動。

**Alternatives considered**：
- 照原定稿用 `second serve`：須 MODIFIED R1 Requirement、修改既有測試檔，並推翻 R1 的術語裁定（coordinator 已否決）。

### Decision: 測試設計——一支內容守門測試，正向片段＋舊片段負向斷言

**Choice**：新增 `nextjs-pickball/messages/en-acceptance.test.ts`，比照 R1 的 `messages/guide-rules.test.ts`：以值匯入 `@/messages/en.json` 與 `@/data/quiz/questions.en` 的 `QUESTION_BANK_EN`；以 key 路徑取值的 helper 在路徑不存在或不是字串時丟出帶 key 的錯誤；以 id 取題找不到時以帶 id 的訊息失敗；每個斷言的失敗訊息帶 key 路徑（或題目 id）與實際值。短值（標題、按鈕、`carbonDesc`）用 `toBe` 整值比對，長值用片段包含／排除。五個 it 對應 delta spec 的五個 Scenario，名稱逐字一致。

斷言片段（Implementer 與 reviewer 以此表為準）：

| it 名稱 | 斷言 |
|---|---|
| 名單頁的英文稱呼統一為 the Players page | `matchStage.controls.insufficientPlayers` 含 `on the Players page`；`matchStage.emptyStage.noPlayersDescription` 含 `on the Players page`；`matchStage.emptyMatches.description` 含 `Go to the Players page`；`matchStage.emptyMatches.goToRoster` `toBe` `Go to Players`；走訪 `en.json` 所有字串值，命中 `/roster page/i` 的 key 路徑清單 `toEqual([])` |
| 台灣在地價位與全球品牌的英文描述與中文一致 | `tour.carbonDesc` `toBe` `Responsive, great control, mid-to-high price in Taiwan`；`tour.fiberglassDesc` `toBe` `Affordable in Taiwan, durable, powerful`；`guide.brands.title` `toBe` `Well-known global brands, each with its own strengths (stars show Taiwan price levels)` |
| 指南段落標題使用 sentence case | `guide.twMarket.title` `toBe` `Where to buy in Taiwan: Taiwan market prices (NT$)`；`guide.levels.title` `toBe` `Skill level guide (for self-assessment)`；`guide.conclusion.title` `toBe` `Conclusion: key decisions from rules to gear` |
| 指南與測驗的英文敘述不弱化或漏譯中文原意 | `guide.serve.p1` 含 `You get only one serve attempt; unlike tennis, there is no second attempt.`、不含 `(unlike tennis)`；`guide.scoring.tip` 含 `though it is not allowed in some events (such as double-elimination doubles and the USA Pickleball National Championships).`、不含 `may not`；`guide.twMarket.p1` 含 `<strong>Decathlon</strong> (the most convenient option)`、不含 `the easiest way to get started` 與 `the most convenient place to buy`；`score-04` 英文解說含 `so the score is called 0-0-2, and losing one rally is a side out.` |
| 資料工具的英文說明與錯誤訊息符合中文所述條件 | `matchmakerData.appendRuleSamePerson` `startsWith` A10 定稿首句、不含 `whose name matches one already in the cloud exactly`；`errors.transfer.invalidJson` 含 `It may have been damaged or edited by hand, so no data was imported.`、不含 `It may be damaged`；`errors.transfer.localStorageUnavailable` 與 `errors.transfer.unsupportedVersion` 各含 `, so no data was imported.`、不含 `, and no data was imported` |

propose 時以定稿對 `main@e0c33983` 模擬：五個 it 改前皆不成立（真紅燈）、改後皆成立。A13～A16 不新增 it，斷言併入上表對應的四個 it（it 名稱不變，與 delta Scenario 一一對應）；對 `96fb39fa` 而言，第 2～5 個 it 改前不成立（真紅燈），第 1 個 it 不受影響、維持綠。

**Rationale**：與 R1 同一套寫法，reviewer 可直接比對；`/roster page/i` 的全檔掃描守住「名單頁」稱呼不再分裂，比逐 key 斷言多一層防回歸；中文不變屬本 change 的過程約束，以指令驗收（`git diff main` 無輸出）把關，不寫成永久測試，避免日後中文勘誤時還要改這支測試。

**Alternatives considered**：
- 整值 `toBe` 所有 13 個 key：長值整段寫死在測試裡，日後無關措辭調整也會讓測試失敗，守門目標失焦。
- 在既有 `guide-rules.test.ts` 追加：該檔守的是規則書勘誤，本 change 是翻譯驗收，混在一起會讓兩份 spec 的驗收錨點交錯；且既有測試檔預期零修改。

### Decision: delta spec——一條 ADDED 放在 `i18n`，一條 MODIFIED 只縮短本文

**Choice**：
- `i18n` ADDED「英文文案與中文原意及站內稱呼一致」（本文 479 字；第 2 輪追加 A13～A16 後改為 464 字：台灣標示句不再列舉 key（細節移到 Scenario），sentence case 句加上 `guide.conclusion.title`；五個 Scenario 皆以新測試驗收；本文只約束列出的 key，不寫全站通用的 SHALL，見審查第 1 輪 W1、S1）。放在 `i18n` 而非各頁 capability：修正橫跨指南、互動體驗、測驗、對戰分配、資料工具五個 capability，共同點是「翻譯品質」，與既有「中英翻譯一致」同屬 `i18n`。
- `pickleball-guide-page` MODIFIED「首頁的英文語系呈現」：只刪除括註「（英文術語卡不顯示中文名稱）」，本文 510 → 496 字；六個 Scenario 與其餘本文逐字照主 spec。不改標題，archive 時以標題比對整段替換。
- 封存後預期：`pickleball-guide-page` WARNING 少 1、`i18n` 不增加（新 Requirement 本文 ≤ 500 且有 Scenario），總數 165 → 164。

**Rationale**：簡報要求為守門測試提供 spec 錨點，同時不過度設計；coordinator 第 1 輪同意 ADDED，條件為本文 ≤ 500 字且封存後 WARNING 降為 164、任何 capability 不增加。A12 的 MODIFIED 屬 schema 規定的完整複製，validate 對 MODIFIED 不檢查長度，所以以 openspec 自身 parser 模擬封存後的主 spec 量測。

**Alternatives considered**：
- 不加 ADDED，只以 tasks 錨定測試：新測試會成為沒有 Scenario 的孤兒，日後改英文的人不知道為何被擋。
- 把舉例移入 Scenario「中文首頁逐字不變」來縮短 A12：要改 Scenario 文字，影響面比刪除重複括註大。
- 各頁 capability 各加一條 ADDED：五條 Requirement 各只有一兩個 key，過度切分。

### Decision: 新增翻譯用語

**Choice**：

| 中文 | 英文 | 備註 |
|---|---|---|
| 名單頁／參賽者名單／參賽者頁（指稱或前往參賽者分頁時） | the Players page | 中文有三種說法：`matchStage.controls.insufficientPlayers`「名單頁」、`emptyStage`／`emptyMatches` 與按鈕「（前往）參賽者名單」、`matchmakerData.cloudNotEmpty`「參賽者頁」；指稱或前往這一頁時一律用分頁名稱 Players（按鈕 `Go to Players`），SHALL NOT 寫 the roster page。頁面標題仍為術語表的 Player Roster；「名單＝roster」仍用於名單本身（例如 reset the roster） |

其餘定稿用語皆已在術語表：Taiwan market prices (NT$)、skill levels／self-assessment、side out（句中小寫）、rally、the cloud、backup file。新增用語由 coordinator 合併時追加到 runbook 術語表，本 change 不改 runbook。

**Rationale**：「名單＝roster」與「參賽者（分頁）＝Players」並存，造成同一頁面兩種叫法；指頁面時一律用分頁名稱。

**Alternatives considered**：
- 統一為 the roster page：與分頁標籤 Players、已上線的 `cloudNotEmpty`、`appendRuleRatingUnchanged` 不一致。

### Decision: 不新增、不修改 E2E

**Choice**：E2E 不改；既有 i18n E2E（`matchmaker-play.spec.ts` 以 `en.matchStage.emptyStage.noPlayersDescription`、`guide.spec.ts` 以 `en.guide.twMarket.title` 取值）會隨翻譯檔自動跟上，由 coordinator 在合併前全瀏覽器 gate 一次跑。實作期間只做 `playwright test --list` 載入檢查。

**Rationale**：使用者指示實作期間不跑 E2E；本 change 不改版面與互動。

**Alternatives considered**：新增 E2E 斷言 `/en/matchmaker` 的按鈕文字——單元測試已守住翻譯值，元件取值路徑由既有單元測試覆蓋。

## 既有測試檔盤點與變動清單

propose 時以 grep 掃 `nextjs-pickball/`（排除 `node_modules`、`.next`、`.open-next`）、`openspec/specs/`、`hono-pickball/src`、`packages/` 的舊英文片段（`Where to Buy in Taiwan`、`Taiwan Market Prices`、`Skill Level Guide`、`for Self-Assessment`、`no second attempt`、`may not.`、`Well-known brands`、`easiest way to get started`、`mid-to-high price`、`roster page`、`Go to roster`、`matches one already in the cloud`、`may be damaged or edited by hand`、`so the score is called 0-0-2`），除 `en.json`、`questions.en.ts` 本身外**零命中**。引用受影響 key 的既有測試皆動態取值或斷言與新定稿相容：

| 既有測試 | 與本 change 的關係 |
|---|---|
| `messages/guide-rules.test.ts` | `serve.p1` 英文須含 `unlike tennis` 等、不含 `there is no second serve`；`scoring.tip` 英文須含 `including the game-winning point`、`provisional rule`、`tournament directors decide`、`USA Pickleball National Championships`，不含 `only in some tournaments`——新定稿皆符合 |
| `data/quiz/questions.rules.test.ts` | `score-04` 英文須含 `After each side out`、`according to the team's score`、`0-0-2`、`when server 2 loses a rally`，不含 `also loses`——新定稿符合 |
| `messages/tw-market-label.test.ts` | `guide.twMarket.title` 須含 `Taiwan`、`NT$`，中文不變——符合 |
| `messages/messages.test.ts`、`messages/rich-tags.test.ts` | key 集合、ICU 參數、rich text 標籤、無中日韓、無 TODO——不變 |
| `components/guide/sections.en-data.test.tsx`、`app/[locale]/tour/page.en.test.tsx`、`components/matchmaker/RoundControls.en.test.tsx`、`components/matchmaker/JsonBackupSection.en.test.tsx` | 皆從翻譯檔動態取值 |
| `tests/e2e/i18n/matchmaker-play.spec.ts`、`tests/e2e/i18n/guide.spec.ts` | 匯入 `messages/en.json` 取值（E2E 驗收，合併前 gate） |
| `app/[locale]/__snapshots__/page.zh-text.test.tsx.snap` | 只記錄中文首頁，本 change 不改中文 |

### 既有測試檔變動清單

（無）——既有測試檔零修改。若 apply 期間發現需要修改任何既有測試檔才能綠，停止並回報 coordinator。

## Risks / Trade-offs

- [Risk] `tour.carbonDesc` 加長（+9 字元）、`tour.fiberglassDesc` 加長（A14，+9 字元，仍比 carbon 短）、`guide.brands.title` 改字，可能讓英文窄螢幕版面換行或溢出 → Mitigation：既有 E2E「英文互動體驗在窄螢幕不溢出」「英文首頁在窄螢幕不溢出」由 coordinator 合併前 gate 跑；失敗時回報 coordinator 決定，不在 apply 期間改版面。
- [Risk] 精準替換的片段在檔內出現不只一次（例如 `on the roster page` 在兩個 key 各出現一次）→ Mitigation：以「key 路徑定位後在該值內替換」或含足夠前後文的片段替換，並以 `git diff main` 的行數核對（`en.json` 13 行，§4 後 17 行；`questions.en.ts` 1 行）。
- [Risk] `/roster page/i` 全檔掃描日後誤擋合理用法 → Mitigation：spec 已明文「SHALL NOT 出現 `roster page`」，屬刻意約束；指名單本身仍可用 roster。
- [Risk] A12 量測方式與 openspec 不同 → Mitigation：以 openspec 1.17.0 自身的 `MarkdownParser.parseSpec` 對模擬封存後的主 spec 計算（496），封存後以 `validate --specs --strict` 實測。

## Migration Plan

無資料遷移。部署沿用既有流程（先 hono-pickball 後 nextjs-pickball）；本 change 只動前端靜態文案，回滾即 revert commit。

## Open Questions

（propose 時無。apply 期間的對齊與查證結果、阻擋事項記於此。）

### apply 1.2 對齊與查證結果（2026-12-06，分支 HEAD `4bd8779c`，產品檔與 `main@e0c33983` 相同）

1. **現有原文**：`/tmp/r2-scripts/simulate.py` 對工作樹的 `messages/en.json`、`data/quiz/questions.en.ts` 重跑：A1～A11 的被替換片段各在該 key 值內恰好 1 次、`score-04` 解說句尾恰好 1 次；套用定稿前五個 it 全不成立、套用後全成立；design「替換後的完整值」9 項逐字相符。
2. **MODIFIED 對齊**：python difflib 比對 delta 與主 spec「首頁的英文語系呈現」：只差 1 行（被刪括註），刪掉括註後兩者完全相同；Scenario 皆 6 個。暫存副本 `/tmp/r2-sim2` 實跑 `openspec archive` 後以 openspec parser 量測：本文 496、ADDED 本文 479；`validate --specs --strict` WARNING 164（主 repo 現為 165），只有 `pickleball-guide-page` 由 9 降為 8。
3. **既有測試盤點**：以 design 列出的 14 個舊片段重新 grep `nextjs-pickball/`（排除 `node_modules`、`.next`、`.open-next`）與 `openspec/specs/`，除 `en.json`、`questions.en.ts` 外零命中，與 propose 時相同。
4. **Context7 查證**（`/amannn/next-intl`，現行文件；專案為 `next-intl ^4.16.3`，Context7 無該版本索引，取現行版）：
   - 單引號只在包住大括號等語法字元時才是跳脫（文件「Escape curly braces with single quotes (e.g. '{name}')」）；`use-intl` 的 `getPlainMessage` 只在 `/'[{}<#|']/` 命中時才當作 ICU 跳脫序列編譯，一般撇號為字面文字（官方範例 `"{firstName}'s profile"`）。A10 的 `cloud player's,` 撇號後接 `s`，不構成跳脫，與 design 假設一致。
   - `select`／`plural` 寫法（`{format, select, ...}`、`{count, plural, =0 {...} one {...} other {# ...}}`）與 `insufficientPlayers` 現行結構一致；本 change 只改 `available.` 之後的字面句子，不動 ICU 結構。
   - 結論：查證結果與 design 假設相同，無需調整。

### 交 coordinator 裁決或列入後續候選（apply 完成時彙整，本 change 不修改）

1. `guide.conclusion.title`（`Conclusion: Key Decisions from Rules to Gear`）仍為 Title Case：是否追加為 A13（propose 審查第 1 輪 W1）。
2. `tour.fiberglassDesc`（`Affordable, durable, powerful`／「便宜、耐打、力道大」）屬價位描述但未標示 Taiwan；同組三張材質卡目前只有 carbon 標示（propose 審查 S1、Final 觀察 1）。
3. A5 `Top global brands` 比中文「全球知名品牌」多了「頂尖」之意，可考慮 `Well-known global brands`；A6 `the most convenient place to buy` 與同句 `the main places to buy` 用字重複，可考慮 `the most convenient option`（propose 審查 S4，定稿屬 coordinator）。
4. `errors.transfer` 同組句構不一：`invalidJson`、`invalidStructure` 為 `, so no data was imported`，`localStorageUnavailable`、`unsupportedVersion` 仍為 `, and no data was imported`（Final 觀察 2）。
5. `score-04` 英文解說 `it is a side out` 與新句尾 `is a side out` 用語重複，語意正確（Final 觀察 4）。
6. 中文 `guide.brands.title` 沒有英文的 `(stars show Taiwan price levels)` 括註，兩語系本就不對稱（Final 觀察 3，非本 change 造成）。
7. 新增用語「名單頁／參賽者名單／參賽者頁（指稱或前往參賽者分頁時）＝the Players page」待合併時追加到 runbook 術語表（Decision「新增翻譯用語」）。

### coordinator 第 2 輪裁決（2026-12-06，對 apply 回報的 7 個交 coordinator 項目；編號依回報）

- **回報第 1 項 → A13**：`guide.conclusion.title` 改為 `Conclusion: key decisions from rules to gear`。
- **回報第 2 項 → A14**：`tour.fiberglassDesc` 改為 `Affordable in Taiwan, durable, powerful`，與 carbon 的相對價位標示一致。
- **回報第 3 項 → A15**：`guide.brands.title` 改為 `Well-known global brands, each with its own strengths (stars show Taiwan price levels)`；`guide.twMarket.p1` 的 `(the most convenient place to buy)` 改為 `(the most convenient option)`。
- **回報第 4 項 → A16**：`errors.transfer.localStorageUnavailable` 與 `errors.transfer.unsupportedVersion` 的 `, and no data was imported` 改為 `, so no data was imported`，兩句其餘文字不變。
- **回報第 5 項**（`score-04` 用語重複，上列第 5 項）：維持現狀。
- **回報第 6 項**（新用語 the Players page，上列第 7 項）：由 coordinator 在合併時追加到 runbook 術語表。上列第 6 項（中文標題無星號括註）非本 change 造成，不修改。
- **回報第 7 項**（材質卡高度；Final 對 `carbonDesc` 手機卡片的觀察）：由 coordinator 的合併前 E2E gate 驗證。
- A13～A16 只改英文，中文不動；delta ADDED 的 Scenario 2～5 與本文已同步更新（本文 464 字，≤ 500）；封存後 strict WARNING 須維持 164。

## 審查處置紀錄

### 第 1 輪（2026-12-06，opus；CRITICAL 0／WARNING 1／SUGGESTION 5）

- **W1**（ADDED 的「`guide.*.title` SHALL 用 sentence case」會被既有 `guide.conclusion.title` 違反）：採縮窄。ADDED 本文只點名 `guide.twMarket.title`、`guide.levels.title`；Non-Goals 更正並把 `guide.conclusion.title` 交 coordinator 列為後續候選。縮窄不增減 A 範圍，leader 自行處置；是否追加為 A13 由 coordinator 決定。
- **S1**（ADDED 本文有適用全站、無法驗證的 SHALL）：採納。本文改為「下列英文文案」，台灣標示限定為 `tour.carbonDesc` 的價位等級描述與品牌段標題（本文 370 → 464 字，第 2 輪再改為 479 字，仍 ≤ 500）。`tour.fiberglassDesc`（`Affordable, durable, powerful`／「便宜、耐打、力道大」）是否也應標示 Taiwan 交 coordinator 判斷，本 change 不改（後經 coordinator 第 2 輪裁決追加為 A14）。
- **S2**（「恰好 1 次」前後不一致，mutation harness 照字面會卡住）：採納。design、tasks 1.2①、execution-plan d 統一為「在該 key 值內恰好 1 次；檔案層級替換須帶唯一定位的前後文」。
- **S3**（新增用語列不完整）：採納。改列三種中文說法，並註明頁面標題仍為 Player Roster。
- **S4**（A5 `Top global brands` 多了「頂尖」之意，可考慮 `Well-known global brands`；A6 `the most convenient place to buy` 與同句 `the main places to buy` 重複，可考慮 `the most convenient option`）：定稿屬 coordinator 裁定，依 Escalation 不自改，轉交 coordinator。
- **S5**（overview 的 tasks 數量不符）：採納。改為 13 項；依 overview 規模表改判 medium 並補 Architecture 區塊。

### 第 2 輪（2026-12-06，opus；CRITICAL 0／WARNING 0／SUGGESTION 3；PASS）

- S1（本文列舉未涵蓋 Scenario 4、5 的 `serve.p1`、`twMarket.p1`、`invalidJson`）：採納，本文改為「下列與各 Scenario 所列的英文文案」。
- S2（A1 理由「同層段落標題皆為 sentence case」與 `guide.conclusion.title` 不符）：採納，改為「其他段落標題（不含結論）」。
- S3（proposal「指南段落標題大小寫」易被讀成全部標題）：採納，改為「兩個指南段落標題的大小寫」。

## Verify 處置紀錄

### 第 1 輪（2026-12-06，coordinator 派 opus 唯讀）：CRITICAL 0／WARNING 0／SUGGESTION 2

| 項目 | 處置 |
|---|---|
| S1 | delta `specs/i18n/spec.md` 的 Scenario 標題與 test-plan 兩處 Scenario 欄改為「台灣在地價位與全球品牌的英文描述與中文一致」，與 it 名稱逐字一致（coordinator 直接修改） |
| S2 | 不改：`localStorageUnavailable` 的 `…blocking storage, so no data was imported.` 文法正確，維持 A16「同組句構一致」定稿 |

