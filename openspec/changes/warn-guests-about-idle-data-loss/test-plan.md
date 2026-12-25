# Test Plan: warn-guests-about-idle-data-loss

> 路徑皆在 `nextjs-pickball/` 下。`idle-storage-deletion.test.ts` 為整檔載入失敗的真紅燈；頁面測試先寫三個 it，都因翻譯 key 與提示不存在而失敗，其中「不顯示」那一個在 key 存在後即使沒有實作也會通過，屬 regression guard；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| player-roster | 只有 iPhone、iPad 與 macOS 的 Safari 會刪除閒置資料 | 判定會刪除閒置資料的瀏覽器 | 布林值 | 顯示條件 | unit |
| player-roster | 由主畫面開啟時不會刪除 | 同上 | 布林值 | 例外 | unit |
| player-roster | 訪客在 iPhone 上看到資料可能被清掉的提示 | 訪客看到提示 | 文字、連結 | 主要行為 | unit |
| player-roster | 以電腦版網站顯示的 iPad 也看到提示 | 訪客看到提示 | 文字 | 觸控點數接線 | unit |
| player-roster | 不能登入或登入後找不到名單的環境只提供匯出備份 | 只提供匯出備份的情況 | 連結 | 無效連結 | unit |
| player-roster | 名單為空、等待資料、已登入、本機備援、主畫面 App 或其他瀏覽器時不顯示 | 不需要提示的情況 | 不存在 | 干擾 | unit |
| player-roster | 窄螢幕的提示不溢出，備份連結可到達資料頁 | 窄螢幕的提示 | 寬度、高度、網址 | 版面 | e2e |

## 既有測試涵蓋（regression guard）

- `matchmaker-local-mode.spec.ts` 等既有訪客流程在 `webkit`、`mobile-safari` 會看到提示，須維持通過

## Coverage gaps

- 瀏覽器實際刪除資料的時機：無法以自動化驗證，依官方文件
