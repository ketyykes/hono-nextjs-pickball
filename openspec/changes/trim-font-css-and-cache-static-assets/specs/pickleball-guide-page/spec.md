# Specification: pickleball-guide-page

## ADDED Requirements

### Requirement: 中文字型以單一可變字重載入

`nextjs-pickball/app/fonts.ts` SHALL 以可變字重（`weight: "variable"`）載入 Noto Sans TC，SHALL NOT 以陣列列出多個固定字重：Google 對每個字重回傳的是同一批可變字型檔，逐一列出只會讓每個檔案重複宣告，使每一頁都要先下載的 CSS 變大。建置產物中，每個 Noto Sans TC 字型檔 SHALL 恰由一條 `@font-face` 宣告，字重範圍為 `100 900`。

字重 300、400、500、700、900 的呈現 SHALL 與逐一宣告固定字重時相同；字重 600（`font-semibold`）SHALL 以 600 呈現，不以 700 代替。

#### Scenario: 中文字型只指定可變字重

- **WHEN** 載入 `nextjs-pickball/app/fonts.ts`
- **THEN** 傳給 `Noto_Sans_TC` 的 `weight` 為字串 `"variable"`，不是字重陣列
- **驗收**：`nextjs-pickball/app/fonts.test.ts`，it 名稱「中文字型以單一可變字重載入」

#### Scenario: 三套字型的變數名稱與載入方式一致

- **WHEN** 載入 `nextjs-pickball/app/fonts.ts`
- **THEN** Noto Sans TC、Bebas Neue、Outfit 的 `variable` 依序為 `--font-noto-sans-tc`、`--font-bebas-neue`、`--font-outfit`，三者的 `subsets` 皆為 `["latin"]`、`display` 皆為 `"swap"`
- **驗收**：`nextjs-pickball/app/fonts.test.ts`，it 名稱「三套字型的 CSS 變數名稱、字集與顯示方式不變」

#### Scenario: 建置產物不重複宣告中文字型檔

- **GIVEN** 已執行 OpenNext build
- **WHEN** 統計 `.open-next/assets/_next/static/chunks/*.css` 中 Noto Sans TC 的 `@font-face`（不含 Fallback）
- **THEN** 條數大於 0 且等於其中不重複的字型檔數，`font-weight` 只有 `100 900` 一種
- **驗收**：tasks.md 指令驗收 C1 紀錄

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
