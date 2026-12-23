# court-setup-guide Specification

## Purpose

場地貼線教學頁（`/court-setup`）：教人把羽球場或空地貼成標準匹克球場，含步驟、半場示意圖、膠帶長度、球網高度與四周空間，以及首頁的入口。尺寸依 USA Pickleball 規則書。

## Requirements

### Requirement: 場地貼線教學頁的內容

`/court-setup` 與 `/en/court-setup` SHALL 依序提供三個段落：用羽球場改、在空地從頭貼、球網與空間及收拾。前兩段 SHALL 為有順序的步驟並寫明膠帶長度；羽球場段落 SHALL 附半場示意圖，以線條樣式（不只顏色）與圖例區分要貼的線、沿用的線與不算的線。羽球場的廚房線 SHALL 從底線量起，不依賴球網的位置。匹克球尺寸 SHALL 與 2027 年版 USA Pickleball 規則書 3.A、3.B 一致，由英尺換算後四捨五入，公尺取小數兩位、公分取一位（膠帶長度取一位）。頁面 SHALL 寫明依據的版次、可被搜尋引擎索引並列入網站地圖。

#### Scenario: 三個段落的步驟

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 段落錨點依序為 `badminton`、`blank`、`finish`，頁首三個連結依序指向它們；步驟依序為先問場館、最外圈的線、廚房線、中線、不算的線；第一條底線、另外兩個角、檢查、標記、貼膠帶；球網高度、四周空間、收拾，內容為該語系的文案；英文頁不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/court-setup/page.test.tsx`，it 名稱「依序列出羽球場、空地與收尾三段步驟」

#### Scenario: 文案的尺寸等於規則書換算值

- **WHEN** 由英尺與英寸換算規則書的尺寸，並計算對角線與兩種膠帶長度
- **THEN** 兩語系對應的步驟都依正確的先後順序寫出換算值，英文先寫英制再寫公制：廚房線離網 2.13、離底線 4.57，球網離底線 6.71，中線離邊線 3.05，對角線 14.73，全場 6.10 與 13.41，網高 91.4 與 86.4，最小空間 9.14 × 18.29，建議空間 10.36 × 19.51，膠帶 12.2 與 60.4；羽球前發球線離網 1.98 與邊線上方網高 1.55 也在內
- **驗收**：`nextjs-pickball/app/[locale]/court-setup/page.test.tsx`，it 名稱「文案中的尺寸等於規則書英尺換算的結果」

#### Scenario: 示意圖的線條

- **WHEN** 渲染頁面的示意圖
- **THEN** 圖中有 1 條要貼的廚房線、4 條沿用的線（底線、兩條邊線、中線）與 4 條虛線的不算的線（前發球線、後發球線、兩條單打邊線）；廚房線、前發球線、後發球線與單打邊線的位置都與公尺數成比例，中線從廚房線畫到底線；圖上標出廚房線與前發球線離網的距離及單位；圖例三項對應三種線條；圖與圖例有該語系的無障礙名稱
- **驗收**：`nextjs-pickball/app/[locale]/court-setup/page.test.tsx`，it 名稱「示意圖依比例畫出要貼、沿用與不算的線」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/court-setup`
- **驗收**：`nextjs-pickball/app/[locale]/court-setup/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」

### Requirement: 場地貼線教學頁的入口

首頁「場地與球網」段落 SHALL 提供一個前往 `/court-setup` 的連結，點擊範圍高度至少 44px，列印時 SHALL NOT 出現。

#### Scenario: 場地段落的入口

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染場地段落
- **THEN** 恰有一個 `href` 為 `/court-setup` 的連結（單元測試替身不補語系前綴），名稱為該語系的 `courtSetup.entryLink`，並位於 `data-print="hide"` 的元素內
- **驗收**：`nextjs-pickball/app/[locale]/court-setup/page.test.tsx`，it 名稱「首頁場地段落有前往貼線教學的連結，列印時不顯示」
