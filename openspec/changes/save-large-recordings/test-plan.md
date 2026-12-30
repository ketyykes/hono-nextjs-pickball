# Test Plan: save-large-recordings

> 路徑皆在 `nextjs-pickball/` 下。單元測試為真紅燈；E2E 在實作後執行，不宣稱看過紅燈。

## scoreboard-recording

### Requirement: 停止後存檔

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 瀏覽器讀不到影片而分享失敗時改為下載 | 同名 | 以「reading files」拒絕 → 下載一次、結果為已下載 | 這次回報的錯誤 | unit |
| 影片超過 300 MB 時不分享直接下載 | 同名 | 300,000,001 bytes 不呼叫分享；300,000,000 bytes 照常分享 | 邊界 | unit |
| 可分享檔案時以 Web Share 分享並標記已存檔 | 同名 | 結果改為 `shared` | 既有行為，型別改變 | unit |
| 使用者取消分享時維持未存檔且不改為下載 | 同名 | 結果為 `cancelled`、未下載 | regression guard | unit |
| 無法分享或分享失敗時改為下載 | 同名 | 結果改為 `downloaded` | 既有行為，型別改變 | unit |
| 其餘「停止後存檔」的 Scenario | 同名 | 不變 | regression guard | unit／e2e |

### Requirement: 存影片後說明結果

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 影片資料被清掉後組成的檔案視為已遺失 | 同名 | 大小為 0 → 已遺失；大於 0 → 未遺失 | 避免說謊 | unit |
| 以下載存檔後說明影片位置 | 同名 | 支援與不支援分享兩種文字 | 使用者找得到檔案 | unit |
| 影片資料已遺失時說明無法存檔 | 同名 | 點擊後不等待就看得到文字；未分享、未下載、未標記 | 避免說謊 | unit |
| 英文介面的存檔結果說明不含中文 | （既有英文守門） | 三則說明與按鈕為英文、不含漢字 | i18n | unit |
| 分享讀不到影片時自動下載並說明影片位置 | 同名 | 兩次下載、檔名、大小、文字 | 完整流程 | e2e |

### Requirement: 存影片後提供下載影片

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 取消分享後說明還沒存檔並提供下載影片 | 同名 | 文字、按鈕出現時機、下載的檔案、標記次數 | 主要介面行為 | unit |
| 分享選單沒有回應時仍可下載影片 | 同名 | 停用狀態、標記次數、不出現「還沒存檔」 | 不能卡死 | unit |
| 手機橫放時存檔後的按鈕都不會被導覽列蓋住 | 同名 | 五顆按鈕的位置，兩種尺寸、兩種語系 | 真實版面 | e2e |

## Coverage gaps

- 真正的 100 MiB 限制只在 WebKit 27 出現，假攝影機只能用 Chromium。以 `WKWebView` 測試程式操作修正後的頁面確認（tasks 4.3），不進自動化測試。
- iPhone 的下載詢問、「檔案」與「照片」：須由人確認，清單在 design。
