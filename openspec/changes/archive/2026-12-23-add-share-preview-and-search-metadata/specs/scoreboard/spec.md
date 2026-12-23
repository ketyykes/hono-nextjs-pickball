# Specification: scoreboard

## MODIFIED Requirements

### Requirement: `/scoreboard` 之 metadata

系統 SHALL 為 `nextjs-pickball/app/[locale]/scoreboard/page.tsx` 以依語系的 `generateMetadata` 提供獨立 metadata（經 `nextjs-pickball/i18n/page-metadata.ts` 取翻譯檔 `scoreboard.metaTitle`、`scoreboard.metaDescription`；英文值見 `messages/en.json`）。中文 title 為「計分板 | 匹克球指南」、description 為「匹克球計分板，支援單打與雙打、發球得分與落地得分，還能用手機錄影並把比分顯示在影片上。」。

`/scoreboard` 為公開內容頁，SHALL 對搜尋引擎開放索引，SHALL NOT 設定 `robots.index: false` —— noindex 只適用於 `/health` 這類內部診斷路由（見 `api-connectivity` capability）。

#### Scenario: `/scoreboard` 匯出 metadata 且開放索引

- **WHEN** 以 `params` 為 `{ locale: "zh-TW" }` 呼叫 `nextjs-pickball/app/[locale]/scoreboard/page.tsx` 匯出的 `generateMetadata`
- **THEN** 回傳值的 title 與 description 如上；回傳值不含 `robots` key（layout 兩語系皆不設定 robots，見 `i18n`「兩個語系的公開頁開放搜尋索引並宣告語系對應」）
- **驗收**：`nextjs-pickball/app/[locale]/metadata.test.ts`，it 名稱「各頁 generateMetadata 在中文語系回傳原有的標題與描述」與「公開內容頁的 generateMetadata 不設定 robots」
