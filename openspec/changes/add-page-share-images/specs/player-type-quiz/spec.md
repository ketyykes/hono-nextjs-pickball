## MODIFIED Requirements

### Requirement: 球友類型頁開放搜尋並各有標題與描述

`/quiz/type` 與六個結果頁 SHALL 對搜尋引擎開放索引、列入 `nextjs-pickball/i18n/seo.ts` 的 `PUBLIC_PATHS` 並宣告自己語系的主要網址，因此也列入網站地圖。標題與描述 MUST 經 `pageMetadata` 取自 `typeQuiz` 與 `playerTypes.<型別>`；結果頁的標題 MUST 含型別名稱，描述 MUST 以該型別的標語開頭。

#### Scenario: 測驗頁的標題與描述

- **WHEN** 以兩個語系呼叫 `/quiz/type` 的 `generateMetadata`
- **THEN** `title` 依序為「你是哪一型球友？ | 匹克球指南」「What's Your Pickleball Type? | Pickleball Guide」；`description` 為該語系的 `typeQuiz.metaDescription`；`alternates.canonical` 為該語系的正式網址；不含 `robots`
- **驗收**：`nextjs-pickball/app/[locale]/quiz/type/page.test.tsx`，it 名稱「測驗頁的標題、描述與主要網址依語系產生且開放索引」

#### Scenario: 結果頁的標題與描述

- **WHEN** 以兩個語系、六個代號呼叫結果頁的 `generateMetadata`
- **THEN** 12 個標題互不相同，各以該型別的名稱開頭；描述以該型別的標語開頭；主要網址為該語系該代號的正式網址；不含 `robots`；英文值不命中 `CJK_PATTERN`
- **驗收**：`nextjs-pickball/app/[locale]/quiz/type/[slug]/page.test.tsx`，it 名稱「結果頁的標題、描述與主要網址依語系與型別產生且開放索引」

#### Scenario: 列入公開頁清單與網站地圖

- **WHEN** 列出 `app/[locale]/` 下的頁面檔（結果頁以其 `generateStaticParams` 展開為六個路由）與 `PUBLIC_PATHS`，並呼叫 `app/sitemap.ts` 的預設匯出
- **THEN** 七個路由都屬於公開頁；網站地圖含其中英文正式網址各一筆，總數為 34
- **驗收**：`nextjs-pickball/app/[locale]/canonical.test.ts`，it 名稱「每個頁面檔都列為公開頁或不索引的頁面」；`nextjs-pickball/app/sitemap.test.ts`，it 名稱「網站地圖恰為兩語系的公開頁」
