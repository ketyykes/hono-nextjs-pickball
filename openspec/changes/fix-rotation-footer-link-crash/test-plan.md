# Test Plan: fix-rotation-footer-link-crash

> 路徑皆在 `nextjs-pickball/` 下。1 個新 it（真紅燈）；1 個新 E2E test（錯誤為偶發，視為 regression guard）。

## doubles-rotation

### Requirement: 輪轉表頁尾按鈕不使頁面出錯

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| server 元件的頁面檔不使用 asChild | 伺服器頁面檔不使用 asChild | 違規清單為空陣列；先確認掃到的 server 檔不少於 15 個 | 偶發錯誤只能從寫法擋 | unit |
| 連續開啟輪轉表頁都正常顯示，頁尾按鈕前往對戰分配 | 連續開啟輪轉表頁 | 每次的 `h1`、`pageerror` 為空、點擊後的網址 | 回歸檢查 | E2E |

## Coverage gaps

- `components/` 內由 server 元件引用的檔案：靜態判斷不出執行端，靠規範與審查
