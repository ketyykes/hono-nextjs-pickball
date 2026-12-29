## ADDED Requirements

### Requirement: 中文版以本站用字的單一字型檔顯示

系統 SHALL 另以一個 Noto Sans TC 可變字重檔提供中文版用得到的字，家族、字重範圍與顯示方式與套件相同，並在 `nextjs-pickball/app/fonts.ts` 中宣告於套件樣式表之後，使中文版頁面 SHALL NOT 下載套件的中文分片（國旗所在的分片例外，套件宣告了國旗卻沒有字形）。語言名稱與英文版也會用到的符號 SHALL 獨立成一個小檔，英文版 SHALL NOT 下載前述的檔。不在其中的字 SHALL 仍由套件的分片顯示。字型檔由腳本產生並 commit；建置與開發 SHALL NOT 執行該腳本或連線下載。字形、度量與排版特性 MUST 與套件相同，版面不變。

#### Scenario: 宣告的順序與描述

- **WHEN** 讀取 `fonts.ts` 的匯入順序與 `site-fonts.css`
- **THEN** 本站的樣式表排在 Noto Sans TC 套件之後，兩條 `@font-face` 的家族、字重、樣式與顯示方式皆與套件相同
- **驗收**：`nextjs-pickball/app/site-fonts/site-fonts.test.ts`，it 名稱「宣告在套件分片之後，家族、字重與顯示方式相同」

#### Scenario: 英文版用得到的字獨立

- **WHEN** 比對兩條 `@font-face` 的範圍與英文版的文字
- **THEN** 小檔恰含語言名稱與英文版用到、拉丁字集沒有的字，小於 10 KB，與另一個檔不重疊
- **驗收**：`nextjs-pickball/app/site-fonts/site-fonts.test.ts`，it 名稱「英文頁用得到的字獨立一檔，與本站用字不重疊」

#### Scenario: 涵蓋範圍

- **WHEN** 以翻譯檔與資料檔的文字比對字型的範圍
- **THEN** 缺少的字不超過 30 個，檔案小於 420 KB；超過時訊息列出缺字與重新產生的指令
- **驗收**：`nextjs-pickball/app/site-fonts/site-fonts.test.ts`，it 名稱「涵蓋中文版幾乎所有的字」

#### Scenario: 各頁實際下載的字型

- **WHEN** 開啟 `/`、`/rulings`、`/warmup`、`/en`、`/en/rulings`、`/en/tour` 並捲到底
- **THEN** 都不下載套件的中文分片（首頁的國旗分片例外）；中文版恰下載一次本站用字的檔，英文版不下載；兩者都下載小檔
- **驗收**：`nextjs-pickball/tests/e2e/i18n/site-fonts.spec.ts`，test 名稱「<路徑> 不下載套件的中文分片」（E2E 驗收，合併前 gate）

#### Scenario: 字形齊全與清單以外的字

- **WHEN** 把兩個檔宣告的每個字放上頁面，再放一個站上沒有用過的字
- **THEN** 前者不下載任何套件分片，後者才下載對應的分片
- **驗收**：`nextjs-pickball/tests/e2e/i18n/site-fonts.spec.ts`，test 名稱「宣告的每個字都有字形，清單以外的字由套件分片顯示」（E2E 驗收，合併前 gate）

#### Scenario: 畫面與原本相同

- **GIVEN** 變更前後的正式建置
- **WHEN** 以 375 與 1280 寬對多個中文與英文頁面各截一張全頁圖
- **THEN** 每一組的內容相同；緊鄰「；」的標點可多壓縮半格
- **驗收**：tasks.md 指令驗收 4.5 紀錄

## MODIFIED Requirements

### Requirement: 字型保留三套並由 nextjs-pickball/app/fonts.ts 以套件內的字型檔載入

系統 SHALL 在 `nextjs-pickball/app/fonts.ts` 匯入 Noto Sans TC、Bebas Neue、Outfit 三個字型套件的樣式表與 `app/fonts.css`，（中文另有本站用字的檔案，見「中文版以本站用字的單一字型檔顯示」），並在 `app/fonts.css` 的 `:root` 定義 `--font-noto-sans-tc`、`--font-bebas-neue`、`--font-outfit`。`app/site-document.tsx`（`app/[locale]/layout.tsx` 與 `app/global-not-found.tsx` 共用的文件外殼）SHALL 匯入 `fonts.ts`，兩邊字型一致。元件 SHALL 透過 Tailwind utility class（如 `font-bebas`、`font-outfit`）套用。`<html lang>` 依語系決定（中文為 `zh-Hant`，見 `i18n`）；全站預設 metadata 由 `app/[locale]/layout.tsx` 的 `generateMetadata` 產生，中文值與變更前逐字相同。

#### Scenario: nextjs-pickball/app/fonts.ts 匯入三個字型套件

- **WHEN** 讀取 `nextjs-pickball/app/fonts.ts` 匯入的套件樣式表與 `nextjs-pickball/app/fonts.css`
- **THEN** `fonts.ts` 匯入 `./fonts.css`，三個 CSS 變數定義在 `:root`，第一個字型家族依序為 `Noto Sans TC Variable`、`Bebas Neue`、`Outfit Variable`，三者都在匯入的樣式表中有 `@font-face` 宣告
- **驗收**：`nextjs-pickball/app/fonts.test.ts`，it 名稱「三套字型的 CSS 變數名稱、字集與顯示方式不變」

#### Scenario: HTML lang 與 metadata title 已設定
- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/`
- **THEN** `<html>` 的 `lang` 屬性為 `zh-Hant`，文件 `<title>` 為「匹克球新手完全入門：規則與球拍選購一次搞懂」（內含「匹克球新手完全入門」）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「英文首頁回應 200 且 html lang 為 en，中文首頁維持 zh-Hant」與「英文首頁的標題與描述為英文，中文首頁維持原文」
