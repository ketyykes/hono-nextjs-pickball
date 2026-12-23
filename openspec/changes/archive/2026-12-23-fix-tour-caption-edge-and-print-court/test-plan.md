# Test Plan: fix-tour-caption-edge-and-print-court

> 路徑皆在 `nextjs-pickball/` 下。1 個新 it 與 1 個新 E2E test，兩者都是真紅燈。

## tour-experience

### Requirement: 廚房段落的說明文字與螢幕邊緣保持距離

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 手機直向時廚房段落的說明文字離螢幕兩側至少 16px | 常見手機寬度下說明文字不貼邊 | 以 `Range.getClientRects()` 量每一行；中英 × 5 種寬度，列出不足 16px 的行，斷言為空陣列；先確認量到至少 2 行 | 元素外框是整欄寬，量不出文字位置 | E2E |

## pickleball-guide-page

### Requirement: 首頁列印時球場示意圖的大小

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 球場圖列印時限制高度，不獨佔一頁 | 列印規則限制球場圖高度 | 讀 `globals.css` 列印區塊的三個宣告 | happy-dom 不計算 media query | unit |

## Coverage gaps

- 實際分頁由 PDF 目視確認；Safari 與 Firefox 的列印分頁無法自動化。
