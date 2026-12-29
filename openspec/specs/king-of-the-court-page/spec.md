# king-of-the-court-page Specification

## Purpose

定義升降場（King of the Court）玩法頁的步驟、換場地的方向、常見問題，以及輪轉表頁與工具總覽頁的入口。

## Requirements

### Requirement: 升降場玩法頁的內容

`/king-of-the-court` 與 `/en/king-of-the-court` SHALL 說明贏的往上一面場、輸的往下一面場的打法：依序的六個步驟、最高／中間／最低的場贏的與輸的各往哪裡走的對照表，以及人數超過場地能容納的、固定搭檔、與贏的留場的差別。換場地的方向 MUST 讓每面場換完仍是 4 個人。頁面 SHALL 寫明沒有官方規則、開打前先講好。頁尾 SHALL 連到 `/rotation` 與 `/tournament`。頁面 SHALL 由伺服器渲染並可被搜尋引擎索引，英文頁 SHALL NOT 出現中文。

#### Scenario: 步驟、對照表與常見狀況

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 六個步驟、三列對照表與三種狀況依序出現；最高的場贏的留下、輸的往下，中間的場贏的往上、輸的往下，最低的場贏的往上、輸的留下；英文頁不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/king-of-the-court/page.test.tsx`，it 名稱「依序說明步驟、換場地的方向與常見狀況」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/king-of-the-court`
- **驗收**：`nextjs-pickball/app/[locale]/king-of-the-court/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」

### Requirement: 升降場玩法頁的入口

雙打輪轉表頁尾 SHALL 提供一個前往 `/king-of-the-court` 的連結，點擊範圍高度至少 44px，列印時 SHALL NOT 出現。工具總覽頁 SHALL 列出本頁。

#### Scenario: 與輪轉表互相連結

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染兩頁
- **THEN** 本頁有前往 `/rotation` 與 `/tournament` 的連結；輪轉表頁恰有一個前往本頁的連結，位於 `data-print="hide"` 的元素內
- **驗收**：`nextjs-pickball/app/[locale]/king-of-the-court/page.test.tsx`，it 名稱「連到輪轉表與賽程表，輪轉表頁也連回來」

#### Scenario: 由輪轉表頁到達

- **WHEN** 以 320 寬開啟兩語系的輪轉表頁並點擊入口，再改為 1280 寬
- **THEN** 到達該語系的頁面，連結高度至少 44px，表格的字不超出格子，兩種寬度都沒有水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/i18n/king-of-the-court.spec.ts`，test 名稱「由輪轉表頁進入，兩種寬度都不溢出」（E2E 驗收，合併前 gate）
