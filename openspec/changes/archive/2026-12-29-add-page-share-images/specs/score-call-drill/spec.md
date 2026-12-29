## MODIFIED Requirements

### Requirement: 報分練習頁

`/quiz/score-call` 與 `/en/quiz/score-call` SHALL 為公開靜態頁，各有依語系的標題、描述與主要網址，並列入網站地圖。頁面 SHALL 以一個 `main` 包住標題、玩法與計分方式說明；練習本體只在瀏覽器端渲染。

#### Scenario: 頁面結構

- **WHEN** 以兩個語系各渲染一次頁面
- **THEN** 恰有一個 `main`，內含 `h1`、玩法說明與計分方式說明；英文不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/quiz/score-call/page.test.tsx`，it 名稱「報分練習頁以 main 包住標題、玩法與計分方式說明」

#### Scenario: 標題、描述與主要網址

- **WHEN** 以兩個語系產生 metadata
- **THEN** 標題為「報分練習 | 匹克球指南」與「Score-Calling Practice | Pickleball Guide」；主要網址為該語系的正式網址；不設定 `robots`
- **驗收**：`nextjs-pickball/app/[locale]/quiz/score-call/page.test.tsx`，it 名稱「報分練習頁的標題、描述與主要網址依語系產生且開放索引」

#### Scenario: 列入公開頁與網站地圖

- **WHEN** 比對公開頁清單、頁面檔與網站地圖
- **THEN** `/quiz/score-call` 為公開頁；網站地圖多出兩個語系的網址
- **驗收**：`nextjs-pickball/app/[locale]/canonical.test.ts`，it 名稱「每個頁面檔都列為公開頁或不索引的頁面」；`nextjs-pickball/app/sitemap.test.ts`，it 名稱「網站地圖恰為兩語系的公開頁」

#### Scenario: 英文版在手機寬度

- **GIVEN** 前後端 dev server 皆已啟動，視窗為 375 × 667
- **WHEN** 開啟 `/en/quiz/score-call` 並作答到看見成績
- **THEN** 每一題與成績都不水平溢出，可見文字不含中日韓字元；每題作答後「下一題」完整位於畫面內；選項與按鈕高度至少 44px；console 沒有錯誤
- **驗收**：`nextjs-pickball/tests/e2e/i18n/score-call.spec.ts`，test 名稱「英文報分練習在手機寬度不溢出且全程為英文」（E2E 驗收，合併前 gate）
