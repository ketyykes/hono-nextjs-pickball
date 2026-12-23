# Proposal: adopt-2027-rulebook

## Why

USA Pickleball 已公布 2027 年版規則書，新增 6.G：沒有報分就發球不是犯規，對方回發球前可以喊停重打，沒有人喊停則結果照算。站上三處仍寫「沒有報分就發球算犯規」，速查表也還寫依 2026 年版。爭議頁 `/rulings` 已採用 2027 年版，同一個站會出現兩個版次。

使用者 2026-12-24 裁決：先採用 2027 年版。

## What Changes

- 指南計分段落、指南犯規清單、速查表改為：邊報分邊發球才是犯規；完全沒有報分不算犯規，回發球前喊停就重打。
- 速查表的版次改為 2027 年版。
- 「這球怎麼判」新增一條「沒有報分就發球，算犯規嗎？」。
- 落地得分制不再寫「屬暫行規則」：2027 年版的條文已拿掉這個標記。
- 順帶修正兩處不準確的說法：廚房上空截擊的條件（不只是腳，身上與手上的東西也不可碰到廚房）、英文「干擾對手」的用詞。
- 指南與測驗題庫的規格改以 2027 年版為準，名稱不再帶年份。

沒有 **BREAKING** 變更。

不做：計分板規格與註解中的 2026 字樣（發球得分制的規則兩版相同，畫面上看不到年份）；只影響正式比賽與裁判的 2027 變更（場外指導、器材檢查、10 秒發球的罰則）；吹氣或揮動物品影響球（站上沒有相關說法）。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `pickleball-guide-page`：RENAMED 與 MODIFIED「指南的規則敘述與 USA Pickleball 規則書一致」；引用它的兩個 Requirement 改名稱；MODIFIED「球場示意圖的左右發球區」（拿掉年份）
- `quiz`：RENAMED 與 MODIFIED「測驗題庫的規則敘述與 USA Pickleball 規則書一致」；引用它的 Requirement 改名稱
- `rules-cheatsheet`：MODIFIED「規則速查表的內容」
- `rule-disputes`：MODIFIED「常見爭議頁的內容」（11 條 → 12 條）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`messages/{zh-TW,en}.json`（改 6 個 key、新增 3 個 key）、`data/rulings.ts`（新增 1 條）、`data/guide/kitchenMyths{,.en}.ts`（1 筆）、`CLAUDE.md`（換版時要改的地方）
- **測試**：`messages/guide-rules.test.ts` 新增 3 個 it 並改 1 個、`messages/cheatsheet-rules.test.ts` 新增 1 個 it；`data/guide/bilingual.test.ts` 的片段；`app/[locale]/rulings/page.test.tsx` 的表加一列；首頁中文快照更新；`data/quiz/questions.rules.test.ts` 的註解
- **不動**：後端、核心套件、元件、題庫內容、`package.json`
