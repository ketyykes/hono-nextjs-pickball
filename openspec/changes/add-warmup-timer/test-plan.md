# Test Plan: add-warmup-timer

> 路徑皆在 `nextjs-pickball/` 下。三個新測試檔為整檔載入失敗的真紅燈，工具總覽的比對為執行失敗；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| warmup-timer | `clock.test.ts` 的 6 個 it | 時間的計算 | 位置與秒數 | 其他行為的基礎 | unit |
| warmup-timer | 開始後倒數，時間到換下一個動作並念出名稱與做法 | 開始後自動換動作 | 文字、狀態訊息 | 主要流程 | component |
| warmup-timer | 暫停時停住，繼續後接著倒數 | 暫停與繼續 | 秒數 | 控制 | component |
| warmup-timer | 跳過最後一個動作就完成，焦點移到再做一次，按了從頭開始 | 跳過最後一個與再做一次 | 焦點 | 邊界 | component |
| warmup-timer | 焦點在跳過鈕時自然做完，焦點移到再做一次 | 焦點在跳過鈕時自然做完 | 焦點 | 邊界 | component |
| warmup-timer | 跳過的是畫面上的動作，畫面還沒更新時不會多跳一個 | 換動作的瞬間按跳過 | 動作、秒數 | 邊界 | component |
| warmup-timer | 由頭開始時把計時區捲到畫面內，暫停與繼續不捲動 | 開始時帶到畫面內 | 捲動次數 | 手機立著看 | component |
| warmup-timer | 只有計時中保持螢幕常亮 | 螢幕常亮的期間 | 申請與放開次數 | 資源 | component |
| warmup-timer | 英文語系沒有中文 | 動作清單與注意事項 | 文字 | 語系 | component |
| warmup-timer | 列出每個動作的名稱與做法、注意事項與來源 | 動作清單與注意事項 | 文字 | 內容 | unit |
| warmup-timer | 頁面有自己的標題、描述與主要網址 | 頁面的標題與主要網址 | metadata | 搜尋 | unit |
| warmup-timer | 練習菜單頁有前往這一頁的連結 | 練習菜單頁的入口 | 連結 | 入口 | unit |
| warmup-timer | 依分類列出每一項工具的名稱、說明與連結 | 工具總覽頁列出本頁 | 清單 | 入口 | unit |
| warmup-timer | 跟著倒數做完全部動作，換動作時按鈕不移動 | 在手機上做完全部動作 | 順序、位置 | 版面 | e2e |
| warmup-timer | 練習菜單頁的入口夠大且能到達 | 由練習菜單頁到達 | 網址、高度 | 語系 | e2e |

## Coverage gaps

- 真機的螢幕常亮與可讀距離：須由人確認
