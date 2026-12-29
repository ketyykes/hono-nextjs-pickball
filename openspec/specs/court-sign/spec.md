# court-sign Specification

## Purpose

定義臨打告示頁的選項、告示內容與 QR code、列印成一頁的要求，以及第一次去臨打頁與工具總覽頁的入口。

## Requirements

### Requirement: 臨打告示的內容

`/court-sign` 與 `/en/court-sign` SHALL 顯示一張告示。選四上四下或贏的留場時，依序列出排拍、上場、一局的分數、打完怎麼換人、重新排隊、沒人等時繼續打六條。使用者 SHALL 能選擇四上四下、贏的留場或升降場（見「升降場的告示」）；前兩者可選一局 11／15／21 分；選贏的留場時 SHALL 另能選最多連打 2 或 3 局。告示 SHALL 隨選項立即更新，並可加上最多 60 字的補充，只有空白時不顯示。排隊與換人的說法 MUST 與第一次去臨打頁一致。英文頁 SHALL NOT 出現中文。

#### Scenario: 預設內容

- **WHEN** 開啟頁面，未改任何選項
- **THEN** 告示為四上四下、打到 11 分的六條，並有網址與 QR code；沒有連打上限的選項
- **驗收**：`nextjs-pickball/components/court-sign/CourtSign.test.tsx`，it 名稱「預設為四上四下、打到 11 分，附網址與 QR code」

#### Scenario: 改變選項

- **WHEN** 改選贏的留場、最多 3 局、15 分
- **THEN** 對應的兩條跟著改
- **驗收**：`nextjs-pickball/components/court-sign/CourtSign.test.tsx`，it 名稱「改選贏的留場、局數與分數時，告示跟著改」

#### Scenario: 補充

- **WHEN** 填入前後有空白的補充，再改成只有空白
- **THEN** 前者去掉前後空白後顯示，後者不顯示；欄位上限 60 字
- **驗收**：`nextjs-pickball/components/court-sign/CourtSign.test.tsx`，it 名稱「有填補充時顯示在告示上，只有空白時不顯示」

#### Scenario: 英文版

- **WHEN** 以 `en` 渲染，依序選贏的留場與升降場
- **THEN** 告示為英文，不含中日韓字元
- **驗收**：`nextjs-pickball/components/court-sign/CourtSign.test.tsx`，it 名稱「英文語系沒有中文」

#### Scenario: 告示上的網址

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 告示的網址為該語系的第一次去臨打頁，不含 `https://`；QR code 編碼的是同一頁的完整網址
- **驗收**：`nextjs-pickball/app/[locale]/court-sign/page.test.tsx`，it 名稱「告示上的網址與 QR code 指向該語系的第一次去臨打頁」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/court-sign`
- **驗收**：`nextjs-pickball/app/[locale]/court-sign/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」

### Requirement: 臨打告示的列印

列印時 SHALL 只印出告示，不印導覽列、標題、選項與按鈕。內容最多時，中英文在 A4 與 Letter MUST 都印成一頁。

#### Scenario: 列印的範圍

- **WHEN** 渲染頁面
- **THEN** 選項與列印按鈕位於 `data-print="hide"` 的元素內，告示不在其內
- **驗收**：`nextjs-pickball/components/court-sign/CourtSign.test.tsx`，it 名稱「列印時只留下告示」

#### Scenario: 印成一頁

- **WHEN** 由兩語系的開團文產生器頁進入，選贏的留場、21 分並填滿 60 字的補充，以 A4 與 Letter 輸出
- **THEN** 都是一頁；列印時只看得到告示；320 寬的螢幕沒有水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/i18n/court-sign.spec.ts`，test 名稱「由開團文產生器頁進入，內容最多時也印成一頁」（E2E 驗收，合併前 gate）

### Requirement: 臨打告示頁的入口

開團文產生器頁 SHALL 在前往參賽者頁的連結之後提供一個前往 `/court-sign` 的連結，點擊範圍高度至少 44px。工具總覽頁 SHALL 在場地貼線教學之後列出本頁。

#### Scenario: 開團文產生器頁與工具總覽頁的入口

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染兩頁
- **THEN** 前者恰有一個前往 `/court-sign` 的連結，後者列出本頁
- **驗收**：`nextjs-pickball/app/[locale]/court-sign/page.test.tsx`，it 名稱「開團文產生器頁有前往這一頁的連結」；`nextjs-pickball/app/[locale]/tools/page.test.tsx`，it 名稱「依分類列出每一項工具的名稱、說明與連結」

### Requirement: 升降場的告示

選升降場時，告示 SHALL 換成升降場的標題與五個步驟：時間到就停、贏的往上、輸的往下、拆開搭檔、有人等時怎麼換；說法 MUST 與升降場玩法頁一致。每輪 SHALL 可選 10 或 12 分鐘，預設 12，並隱藏一局的分數與連打上限。網址與 QR code SHALL 指向該語系的 `/king-of-the-court`。內容最多時 MUST 仍印成一頁。

#### Scenario: 選升降場

- **WHEN** 選升降場、改為 10 分鐘，再改回四上四下
- **THEN** 標題、五個步驟、分鐘數與 QR code 為升降場的內容，沒有分數與連打上限的選項；改回後恢復原本的告示
- **驗收**：`nextjs-pickball/components/court-sign/CourtSign.test.tsx`，it 名稱「選升降場時換成升降場的標題、步驟與 QR code，以時間取代分數」

#### Scenario: 升降場的網址

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面並選升降場
- **THEN** 告示的網址與 QR code 為該語系的升降場玩法頁
- **驗收**：`nextjs-pickball/app/[locale]/court-sign/page.test.tsx`，it 名稱「選升降場時網址與 QR code 改指向該語系的升降場玩法頁」

#### Scenario: 升降場印成一頁

- **WHEN** 選升降場並填滿補充，兩語系以 A4 與 Letter 輸出
- **THEN** 每份都是一頁
- **驗收**：`nextjs-pickball/tests/e2e/i18n/court-sign.spec.ts`，test 名稱「由開團文產生器頁進入，內容最多時也印成一頁」（E2E 驗收，合併前 gate）
