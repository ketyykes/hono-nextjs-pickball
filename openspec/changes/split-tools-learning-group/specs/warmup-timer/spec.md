## MODIFIED Requirements

### Requirement: 暖身頁的入口

練習菜單頁 SHALL 在說明之後提供一個前往 `/warmup` 的連結，點擊範圍高度至少 44px。工具總覽頁 SHALL 列出本頁。

#### Scenario: 練習菜單頁的入口

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染練習菜單頁
- **THEN** 恰有一個 `href` 為 `/warmup` 的連結，名稱為該語系的 `warmup.entryLink`
- **驗收**：`nextjs-pickball/app/[locale]/warmup/page.test.tsx`，it 名稱「練習菜單頁有前往這一頁的連結」

#### Scenario: 工具總覽頁列出本頁

- **WHEN** 渲染工具總覽頁
- **THEN** 「練習與測驗」分類在練習菜單之前列出本頁
- **驗收**：`nextjs-pickball/app/[locale]/tools/page.test.tsx`，it 名稱「依分類列出每一項工具的名稱、說明與連結」

#### Scenario: 由練習菜單頁到達

- **WHEN** 開啟 `/drills` 與 `/en/drills`，點擊該入口
- **THEN** 連結高度至少 44px，點擊後到達該語系的頁面
- **驗收**：`nextjs-pickball/tests/e2e/i18n/warmup.spec.ts`，test 名稱「練習菜單頁的入口夠大且能到達」（E2E 驗收，合併前 gate）
