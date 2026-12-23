# Specification: pickleball-guide-page

## REMOVED Requirements

### Requirement: 字型保留三套並由 nextjs-pickball/app/fonts.ts 以 next/font/google 載入

**Reason**: 字型檔改由 npm 套件提供，不再使用 `next/font/google`，名稱與「使用 next/font/google 載入三家族」這個 Scenario 都不再成立。

**Migration**: 由同一份 delta 新增的「字型保留三套並由 nextjs-pickball/app/fonts.ts 以套件內的字型檔載入」取代；三套字型、CSS 變數名稱、共用文件外殼、`<html lang>` 與預設 metadata 的規則都保留。

## MODIFIED Requirements

### Requirement: 中文字型以單一可變字重載入

`nextjs-pickball/app/fonts.ts` SHALL 匯入 Noto Sans TC 的可變字重樣式表，SHALL NOT 匯入多個固定字重的樣式表：逐一宣告固定字重會讓約 108 個分片各重複宣告多次，使每一頁都要先下載的 CSS 變大。建置產物中，每個 Noto Sans TC 字型檔 SHALL 恰由一條 `@font-face` 宣告，字重範圍為 `100 900`。

字重 300、400、500、700、900 的呈現 SHALL 與逐一宣告固定字重時相同；字重 600（`font-semibold`）SHALL 以 600 呈現，不以 700 代替。

#### Scenario: 中文字型只指定可變字重

- **WHEN** 讀取 `nextjs-pickball/app/fonts.ts` 匯入的樣式表中 `Noto Sans TC Variable` 的 `@font-face`
- **THEN** 條數大於 0 且等於其中不重複的字型檔數，`font-weight` 只有 `100 900` 一種
- **驗收**：`nextjs-pickball/app/fonts.test.ts`，it 名稱「中文字型以單一可變字重載入」

#### Scenario: 三套字型的變數名稱與載入方式一致

- **WHEN** 讀取 `nextjs-pickball/app/fonts.css` 與 `fonts.ts` 匯入的樣式表
- **THEN** CSS 變數恰為 `--font-noto-sans-tc`、`--font-bebas-neue`、`--font-outfit`，三套字型都含拉丁字集分片，所有 `@font-face` 的 `font-display` 皆為 `swap`
- **驗收**：`nextjs-pickball/app/fonts.test.ts`，it 名稱「三套字型的 CSS 變數名稱、字集與顯示方式不變」

#### Scenario: 建置產物不重複宣告中文字型檔

- **GIVEN** 已執行 OpenNext build 並啟動 preview
- **WHEN** 統計首頁樣式表中 `Noto Sans TC Variable` 的 `@font-face`
- **THEN** 條數大於 0 且等於其中不重複的字型檔數，`font-weight` 只有 `100 900` 一種
- **驗收**：tasks.md 指令驗收 C2 紀錄

#### Scenario: 固定字重與可變字重的呈現相同

- **GIVEN** 同一頁以同一批字型檔宣告兩個家族：一個逐一列出 300、400、500、700、900，另一個為 `100 900`
- **WHEN** 在 Chromium 與 WebKit 以這五種字重各渲染同一段中英數字樣並截圖
- **THEN** 每一種字重的兩張截圖內容相同
- **驗收**：tasks.md 指令驗收 C3 紀錄

#### Scenario: 字重 600 不以 700 代替

- **GIVEN** 與前一個 Scenario 相同的兩個家族，字型檔皆載入成功
- **WHEN** 在 Chromium 與 WebKit 以 600 與 700 各渲染同一段中英數字樣並截圖
- **THEN** `100 900` 的家族，600 與 700 的截圖不同；固定字重的家族沒有宣告 600，兩者截圖相同
- **驗收**：tasks.md 指令驗收 C3 紀錄

## ADDED Requirements

### Requirement: 字型保留三套並由 nextjs-pickball/app/fonts.ts 以套件內的字型檔載入

系統 SHALL 在 `nextjs-pickball/app/fonts.ts` 匯入 Noto Sans TC、Bebas Neue、Outfit 三個字型套件的樣式表與 `app/fonts.css`，並在後者的 `:root` 定義 `--font-noto-sans-tc`、`--font-bebas-neue`、`--font-outfit`。`app/site-document.tsx`（`app/[locale]/layout.tsx` 與 `app/global-not-found.tsx` 共用的文件外殼）SHALL 匯入 `fonts.ts`，兩邊字型一致。元件 SHALL 透過 Tailwind utility class（如 `font-bebas`、`font-outfit`）套用。`<html lang>` 依語系決定（中文為 `zh-Hant`，見 `i18n`）；全站預設 metadata 由 `app/[locale]/layout.tsx` 的 `generateMetadata` 產生，中文值與變更前逐字相同。

#### Scenario: nextjs-pickball/app/fonts.ts 匯入三個字型套件

- **WHEN** 讀取 `nextjs-pickball/app/fonts.ts` 匯入的套件樣式表與 `nextjs-pickball/app/fonts.css`
- **THEN** `fonts.ts` 匯入 `./fonts.css`，三個 CSS 變數定義在 `:root`，第一個字型家族依序為 `Noto Sans TC Variable`、`Bebas Neue`、`Outfit Variable`，三者都在匯入的樣式表中有 `@font-face` 宣告
- **驗收**：`nextjs-pickball/app/fonts.test.ts`，it 名稱「三套字型的 CSS 變數名稱、字集與顯示方式不變」

#### Scenario: HTML lang 與 metadata title 已設定
- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/`
- **THEN** `<html>` 的 `lang` 屬性為 `zh-Hant`，文件 `<title>` 為「匹克球新手完全入門：規則與球拍選購一次搞懂」（內含「匹克球新手完全入門」）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「英文首頁回應 200 且 html lang 為 en，中文首頁維持 zh-Hant」與「英文首頁的標題與描述為英文，中文首頁維持原文」

### Requirement: 拉丁字集預先載入並以調整過度量的後備字型銜接

文件外殼 SHALL 在渲染時預先載入三套字型的拉丁字集檔案，每套一個，靜態預產的頁面 SHALL 在 HTML 的 `<head>` 含對應的 preload（逐次渲染的 404 頁不要求）；網址 SHALL 與樣式表 `@font-face` 宣告的相同，避免重複下載。其他分片 SHALL NOT 預先載入，由瀏覽器依頁面用字取得。

每套字型 SHALL 各有一個以 `local("Arial")` 為來源的後備字型，以 `size-adjust`、`ascent-override`、`descent-override`、`line-gap-override` 調整成與網頁字型相近的字寬與行高，讓網頁字型換上時版面位移維持在最小。

#### Scenario: 預先載入的檔案就是樣式表宣告的拉丁字集

- **WHEN** 呼叫 `nextjs-pickball/app/fonts.ts` 的 `preloadFonts()`
- **THEN** 恰預先載入三個檔案，依序與三個套件樣式表中 unicode-range 以 `U+0000-00FF` 開頭的 `@font-face` 指向同一個檔案，選項為 `as: "font"`、`type: "font/woff2"`、`crossOrigin: "anonymous"`
- **驗收**：`nextjs-pickball/app/fonts.test.ts`，it 名稱「預先載入三套字型宣告的拉丁字集檔案」

#### Scenario: 文件外殼渲染時呼叫預先載入

- **WHEN** 渲染 `nextjs-pickball/app/site-document.tsx` 的 `SiteDocument`
- **THEN** `preloadFonts` 被呼叫一次，`<html>` 的 `className` 為 `antialiased`
- **驗收**：`nextjs-pickball/app/site-document.test.tsx`，it 名稱「文件外殼預先載入字型且 html 不需要字型 class」

#### Scenario: 建置產物的預先載入網址與樣式表一致

- **GIVEN** 已執行 OpenNext build 並啟動 preview
- **WHEN** 請求 `/`、`/en`
- **THEN** 每份 HTML 恰有三個字型 preload，網址都在該頁樣式表宣告的字型檔內，且都回應 200 與長效快取
- **驗收**：tasks.md 指令驗收 C2 紀錄

#### Scenario: 後備字型的度量調整值

- **WHEN** 讀取 `nextjs-pickball/app/fonts.css` 的三條 `@font-face`
- **THEN** 來源皆為 `local("Arial")`，`size-adjust` 依 Noto Sans TC、Bebas Neue、Outfit 為 `104.76%`、`76.72%`、`99.82%`，其餘度量與改用套件前的建置產物相同
- **驗收**：`nextjs-pickball/app/fonts.test.ts`，it 名稱「後備字型以 Arial 調整成網頁字型的度量」
