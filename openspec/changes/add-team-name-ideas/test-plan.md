# Test Plan: add-team-name-ideas

> 路徑皆在 `nextjs-pickball/` 下。兩個新測試檔為整檔載入失敗的真紅燈，工具總覽為執行失敗；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| team-name-ideas | 抽出清單中的隊名，再抽時不會連續兩次相同 | 連續抽 | 內容 | 主要行為 | component |
| team-name-ideas | 亂數接近 1 時取最後一個 | 亂數的上界 | 內容 | 邊界 | component |
| team-name-ideas | 複製抽到的隊名並告知結果，再抽時清掉訊息 | 複製 | 剪貼簿、訊息 | 控制 | component |
| team-name-ideas | 複製還沒完成就再抽一個，不會把舊結果顯示在新隊名下 | 複製途中再抽 | 訊息 | 邊界 | component |
| team-name-ideas | 依四種風格列出 48 個不重複的隊名，抽到的也在清單內 | 四種風格的清單 | 清單 | 內容 | unit |
| team-name-ideas | 頁面有自己的標題、描述與主要網址 | 頁面的標題與主要網址 | metadata | 搜尋 | unit |
| team-name-ideas | 隊伍抽籤頁有前往這一頁的連結 | 隊伍抽籤頁與工具總覽頁的入口 | 連結 | 入口 | unit |
| team-name-ideas | 依分類列出每一項工具的名稱、說明與連結 | 隊伍抽籤頁與工具總覽頁的入口 | 清單 | 入口 | unit |
| team-name-ideas | 由隊伍抽籤頁進入，抽隊名並複製 | 由隊伍抽籤頁進入 | 網址、剪貼簿、高度 | 真實流程 | e2e |

## Coverage gaps

- 隊名是否好笑、有沒有不妥的聯想：須由人確認
