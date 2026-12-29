# rule-changes-page Specification

## Purpose

定義規則變更頁如何並列 USA Pickleball 規則書前後兩年的規定、內容的依據，以及常見爭議頁與工具總覽頁的入口。

## Requirements

### Requirement: 規則變更頁的內容

`/rule-changes` 與 `/en/rule-changes` SHALL 分「平常打球就會遇到」與「比賽才有的規定」兩組，列出 USA Pickleball 規則書 2027 年版相對於 2026 年版的 12 條變更；每一條 SHALL 有名稱、去年的規定、今年的規定與 2027 年版條號，並有自己的錨點。內容 MUST 與兩版規則書原文一致，SHALL NOT 列入尚未定案的提案。頁面 SHALL 寫明生效日與比賽以主辦單位公告為準，並連到官方規則書。頁面 SHALL 由伺服器渲染並可被搜尋引擎索引，英文頁 SHALL NOT 出現中文。

#### Scenario: 兩年對照

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 兩組依序有 9 條與 3 條，每條的錨點、名稱、兩年的規定與條號正確；英文頁不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/rule-changes/page.test.tsx`，it 名稱「每一條都並列去年與今年的規定，附條號」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/rule-changes`
- **驗收**：`nextjs-pickball/app/[locale]/rule-changes/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」

#### Scenario: 由錨點開啟

- **WHEN** 以 375 寬開啟 `/rule-changes#coaching`
- **THEN** 該條的標題在畫面內，沒有被導覽列蓋住
- **驗收**：`nextjs-pickball/tests/e2e/i18n/rule-changes.spec.ts`，test 名稱「由錨點開啟時，那一條的標題不被導覽列蓋住」（E2E 驗收，合併前 gate）

### Requirement: 規則變更頁的入口

常見爭議頁 SHALL 在官方規則書的連結旁提供前往本頁的連結，本頁頁尾 SHALL 連回常見爭議頁；點擊範圍高度至少 44px。工具總覽頁 SHALL 列出本頁。

#### Scenario: 常見爭議頁的入口

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染兩頁
- **THEN** 常見爭議頁恰有一個前往 `/rule-changes` 的連結，名稱為該語系的 `ruleChanges.entryLink`；本頁有官方規則書與前往 `/rulings` 的連結
- **驗收**：`nextjs-pickball/app/[locale]/rule-changes/page.test.tsx`，it 名稱「連到官方規則書與常見爭議頁，爭議頁也連回來」

#### Scenario: 由常見爭議頁到達

- **WHEN** 以 320 寬開啟兩語系的常見爭議頁並點擊入口，再改為 1280 寬
- **THEN** 到達該語系的頁面，連結高度至少 44px，兩種寬度都沒有水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/i18n/rule-changes.spec.ts`，test 名稱「由常見爭議頁進入，兩種寬度都不溢出」（E2E 驗收，合併前 gate）

### Requirement: 首頁與速查表的規則變更入口

首頁犯規段落與規則速查表的「常見犯規」SHALL 各提供一個前往 `/rule-changes` 的連結，文字取自 `ruleChanges.entryLink`，點擊範圍高度至少 44px，列印時 SHALL NOT 出現。

#### Scenario: 兩個入口

- **WHEN** 以 `zh-TW` 與 `en` 各渲染一次犯規段落與速查表
- **THEN** 各恰有一個 `href` 為 `/rule-changes` 的連結，名稱為該語系的 `ruleChanges.entryLink`，並位於 `data-print="hide"` 的元素內
- **驗收**：`nextjs-pickball/app/[locale]/rule-changes/entry-links.test.tsx`，it 名稱「首頁犯規段落與速查表各有一個前往規則變更頁的連結，列印時不顯示」

#### Scenario: 點擊入口

- **WHEN** 以 320 寬開啟兩語系的首頁與速查表並點擊入口
- **THEN** 連結高度至少 44px，到達該語系的規則變更頁
- **驗收**：`nextjs-pickball/tests/e2e/i18n/rule-changes.spec.ts`，test 名稱「首頁與速查表的入口夠大且能到達」（E2E 驗收，合併前 gate）
