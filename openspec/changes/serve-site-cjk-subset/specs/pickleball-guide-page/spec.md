## ADDED Requirements

### Requirement: 中文版以本站用字的單一字型檔顯示

系統 SHALL 另以一個 Noto Sans TC 可變字重檔提供中文版用得到的字，家族、字重範圍與顯示方式與套件相同，並在 `nextjs-pickball/app/fonts.ts` 中宣告於套件樣式表之後，使中文版頁面 SHALL NOT 下載套件的中文分片。語言名稱「繁體中文」SHALL 獨立成一個小檔，英文版 SHALL NOT 下載前述的檔。不在其中的字 SHALL 仍由套件的分片顯示。字型檔由腳本產生並 commit；建置與開發 SHALL NOT 執行該腳本或連線下載。字形、度量與排版特性 MUST 與套件相同，版面不變。

#### Scenario: 宣告的順序與描述

- **WHEN** 讀取 `fonts.ts` 的匯入順序與 `site-fonts.css`
- **THEN** 本站的樣式表排在 Noto Sans TC 套件之後，兩條 `@font-face` 的家族、字重、樣式與顯示方式皆與套件相同
- **驗收**：`nextjs-pickball/app/site-fonts/site-fonts.test.ts`，it 名稱「宣告在套件分片之後，家族、字重與顯示方式相同」

#### Scenario: 語言名稱獨立

- **WHEN** 比對兩條 `@font-face` 的範圍
- **THEN** 語言名稱的檔恰含「繁體中文」四個字且小於 5 KB，與另一個檔不重疊
- **驗收**：`nextjs-pickball/app/site-fonts/site-fonts.test.ts`，it 名稱「語言名稱獨立一檔，與本站用字不重疊」

#### Scenario: 涵蓋範圍

- **WHEN** 以翻譯檔與資料檔的文字比對字型的範圍
- **THEN** 缺少的字不超過 30 個，檔案小於 420 KB；超過時訊息列出缺字與重新產生的指令
- **驗收**：`nextjs-pickball/app/site-fonts/site-fonts.test.ts`，it 名稱「涵蓋中文版幾乎所有的字」

#### Scenario: 各頁實際下載的字型

- **WHEN** 開啟 `/`、`/rulings`、`/warmup`、`/en`、`/en/rulings` 並捲到底
- **THEN** 都不下載套件的中文分片；中文版恰下載一次本站用字的檔，英文版不下載；兩者都下載語言名稱的檔
- **驗收**：`nextjs-pickball/tests/e2e/i18n/site-fonts.spec.ts`，test 名稱「<路徑> 不下載套件的中文分片」（E2E 驗收，合併前 gate）

#### Scenario: 清單以外的字

- **WHEN** 頁面出現站上沒有用過的字
- **THEN** 瀏覽器下載套件的對應分片
- **驗收**：`nextjs-pickball/tests/e2e/i18n/site-fonts.spec.ts`，test 名稱「清單以外的字仍以同一套字型顯示」（E2E 驗收，合併前 gate）

#### Scenario: 畫面與原本相同

- **GIVEN** 變更前後的正式建置
- **WHEN** 以 375 與 1280 寬對多個中文與英文頁面各截一張全頁圖
- **THEN** 每一組的內容相同
- **驗收**：tasks.md 指令驗收 4.5 紀錄
