# Test Plan: add-paddle-size-helper

> 路徑皆在 `nextjs-pickball/` 下。四個新測試檔為整檔載入失敗的真紅燈，工具總覽為執行失敗；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| paddle-size-helper | `grip.test.ts` 的 3 個 it | 尺寸的換算、由長度取尺寸、不合理的長度 | 尺寸 | 其他行為的基礎 | unit |
| paddle-size-helper | `weight.test.ts` 的 3 個 it | 換算的精度、分級、不合理的重量 | 數字 | 其他行為的基礎 | unit |
| paddle-size-helper | 輸入手掌長度後給出尺寸，介於兩者之間時說明選小的 | 畫面上的結果 | 狀態訊息 | 主要流程 | component |
| paddle-size-helper | 填盎司或公克其中一格，另一格跟著換算並說明輕重 | 兩格互換 | 欄位、訊息 | 主要流程 | component |
| paddle-size-helper | 英文語系沒有中文 | 英文版的結果 | 文字 | 語系 | component |
| paddle-size-helper | 有量法、對照表與前往指南規格段落的連結 | 對照表與連結 | 表格、連結 | 內容 | unit |
| paddle-size-helper | 頁面有自己的標題、描述與主要網址 | 頁面的標題與主要網址 | metadata | 搜尋 | unit |
| paddle-size-helper | 首頁規格段落有前往這一頁的連結，列印時不顯示 | 首頁與工具總覽頁的入口 | 連結 | 入口 | unit |
| paddle-size-helper | 依分類列出每一項工具的名稱、說明與連結 | 首頁與工具總覽頁的入口 | 清單 | 入口 | unit |
| paddle-size-helper | 由首頁規格段落進入，換算握把與重量時版面不移動 | 在手機上使用 | 結果、位置 | 真實輸入 | e2e |

## 既有測試涵蓋（regression guard）

- 首頁快照只多出一個入口的文字；分享預覽圖的清單測試會擋下漏做的圖

## Coverage gaps

- 三種手機鍵盤的小數點輸入：須由人確認
