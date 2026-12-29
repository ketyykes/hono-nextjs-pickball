# Test Plan: add-king-court-sign

> 路徑皆在 `nextjs-pickball/` 下。元件測試為執行失敗的真紅燈；頁面測試在實作後補上，屬 regression guard；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| court-sign | 選升降場時換成升降場的標題、步驟與 QR code，以時間取代分數 | 選升降場 | 文字、選項 | 主要行為 | component |
| court-sign | 選升降場時網址與 QR code 改指向該語系的升降場玩法頁 | 升降場的網址 | 網址、圖形 | 掃到對的頁 | page |
| court-sign | 由開團文產生器頁進入，內容最多時也印成一頁 | 升降場印成一頁 | 頁數 | 真實列印 | e2e |
