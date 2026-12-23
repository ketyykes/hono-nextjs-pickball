# Test Plan: fix-rotation-footer-link-crash

> 路徑皆在 `nextjs-pickball/` 下。1 個新 it（真紅燈）；1 個新 E2E test（錯誤為偶發，視為 regression guard）。

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 使用 asChild 的檔案都宣告為 client 元件 | 檢查所有使用 asChild 的檔案 | 違規清單為空陣列；先確認掃到的檔案不少於 15 個 | 偶發錯誤只能從寫法擋 | unit |
| 連續開啟輪轉表頁都正常顯示，頁尾按鈕前往對戰分配 | 連續開啟輪轉表頁 | React 接管後的 `h1`、`pageerror` 與 console 的 `Slot failed`、點擊後的網址 | 回歸檢查 | E2E |

## Coverage gaps

- 錯誤為偶發，E2E 通過不代表不會發生；主要靠守門測試
