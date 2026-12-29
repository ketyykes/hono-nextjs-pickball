## MODIFIED Requirements

### Requirement: 從其他球類轉打匹克球頁的入口

首頁「場地與球網」段落 SHALL 在場地比較表之後提供一個前往 `/from-other-sports` 的連結，點擊範圍高度至少 44px，列印時 SHALL NOT 出現。工具總覽頁 SHALL 列出本頁。

#### Scenario: 首頁段落的入口

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染該段落
- **THEN** 恰有一個 `href` 為 `/from-other-sports` 的連結，名稱為該語系的 `racketSwitch.entryLink`，並位於 `data-print="hide"` 的元素內
- **驗收**：`nextjs-pickball/app/[locale]/from-other-sports/page.test.tsx`，it 名稱「首頁場地段落有前往這一頁的連結，列印時不顯示」

#### Scenario: 工具總覽頁列出本頁

- **WHEN** 渲染工具總覽頁
- **THEN** 「新手入門」分類在第一次去臨打之後列出本頁
- **驗收**：`nextjs-pickball/app/[locale]/tools/page.test.tsx`，it 名稱「依分類列出每一項工具的名稱、說明與連結」

#### Scenario: 由首頁到達

- **WHEN** 開啟 `/` 與 `/en`，點擊該入口
- **THEN** 連結高度至少 44px，點擊後到達該語系的頁面
- **驗收**：`nextjs-pickball/tests/e2e/i18n/from-other-sports.spec.ts`，test 名稱「首頁入口夠大且能到達」（E2E 驗收，合併前 gate）
