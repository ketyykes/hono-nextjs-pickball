# Test Plan: add-home-screen-icon

> 路徑皆在 `nextjs-pickball/` 下。兩個單元測試都是斷言失敗或讀不到檔案的真紅燈；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| site-appearance | 全站預設 metadata 提供主畫面圖示與名稱 | 宣告圖示與名稱 | metadata | 主要行為 | unit |
| site-appearance | 主畫面圖示為 180×180 且不透明 | 圖示檔的尺寸與底色 | PNG 檔頭 | 透明區域在 iPhone 會變黑 | unit |
| site-appearance | 頁面提供主畫面圖示與名稱，不要求以網頁 App 開啟 | 頁面輸出的標籤 | head 標籤、下載 | 實際輸出 | e2e |

## Coverage gaps

- 主畫面上實際顯示的樣子：須以實機確認
