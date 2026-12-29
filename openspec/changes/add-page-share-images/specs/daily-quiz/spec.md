## MODIFIED Requirements

### Requirement: 每日挑戰頁面

系統 SHALL 提供靜態頁 `nextjs-pickball/app/[locale]/quiz/daily/page.tsx`（`/quiz/daily`、`/en/quiz/daily`）：以恰一個 `main` 包住標題、說明、紀錄保存說明與挑戰內容，題庫由伺服器端依語系選定後傳入。讀取日期與紀錄的元件 MUST 以 `ssr: false` 載入。頁面 SHALL 開放搜尋索引，標題與描述取自 `quiz.daily`，並列入 `i18n/seo.ts` 的 `PUBLIC_PATHS`、宣告自己語系的主要網址。

#### Scenario: 頁面結構與說明

- **WHEN** 以 `zh-TW` 渲染該頁
- **THEN** 恰有一個 `main`，內含 level 1 標題「每日規則挑戰」、換題時間說明與「紀錄只存在這台裝置」的說明
- **驗收**：`nextjs-pickball/app/[locale]/quiz/daily/page.test.tsx`，it 名稱「每日挑戰頁以 main 包住標題、換題說明與紀錄保存說明」

#### Scenario: 標題與描述依語系

- **WHEN** 以兩個語系呼叫該頁的 `generateMetadata`
- **THEN** `title` 依序為「每日規則挑戰 | 匹克球指南」「Daily Rules Challenge | Pickleball Guide」，`description` 為 `quiz.daily.metaDescription`；英文值不命中 `CJK_PATTERN`；回傳值不含 `robots`；`alternates.canonical` 為該語系 `/quiz/daily` 的正式網址
- **驗收**：`nextjs-pickball/app/[locale]/quiz/daily/page.test.tsx`，it 名稱「每日挑戰頁的標題與描述依語系產生且開放索引」

#### Scenario: 列入公開頁清單與網站地圖

- **WHEN** 列出 `app/[locale]/` 下的頁面檔與 `PUBLIC_PATHS`，並呼叫 `app/sitemap.ts` 的預設匯出
- **THEN** `/quiz/daily` 屬於公開頁；網站地圖含正式站的 `/quiz/daily` 與 `/en/quiz/daily`，各恰一筆
- **驗收**：`nextjs-pickball/app/[locale]/canonical.test.ts`，it 名稱「每個頁面檔都列為公開頁或不索引的頁面」；`nextjs-pickball/app/sitemap.test.ts`，it 名稱「網站地圖恰為兩語系的公開頁」

#### Scenario: 建置後為靜態頁

- **WHEN** 清除 `nextjs-pickball/.next` 後建置前端
- **THEN** 路由表的 `/[locale]/quiz/daily` 標示 ●，兩個語系皆預產
- **驗收**：tasks.md §8 的 build 紀錄（指令驗收）

#### Scenario: 英文版作答與結果

- **GIVEN** 視窗 375 × 667，瀏覽器時間固定在挑戰編號 16 的那一天
- **WHEN** 開啟 `/en/quiz/daily` 並答完 5 題
- **THEN** 題目依序為英文題庫的 `getDailyQuestions(QUESTION_BANK_EN, 16)`；作答中與結果頁移除 navbar 後的 `body` 文字不命中 `CJK_PATTERN`；兩個階段皆無水平捲動；分享內容的網址以 `/en/quiz/daily` 結尾；hydration、console 與 page error 皆為 0
- **驗收**：`nextjs-pickball/tests/e2e/i18n/daily-quiz.spec.ts`，test 名稱「英文每日挑戰的作答與結果皆為英文且手機寬度不溢出」（E2E 驗收，合併前 gate）
