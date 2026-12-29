## ADDED Requirements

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
