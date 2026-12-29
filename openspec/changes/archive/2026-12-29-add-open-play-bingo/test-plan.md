# Test Plan: add-open-play-bingo

> 路徑皆在 `nextjs-pickball/` 下。四個新測試檔為整檔載入失敗的真紅燈，第一次去臨打頁與工具總覽為執行失敗；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| open-play-bingo | 同一個種子得到同一張卡，格子不重複且都來自題目清單 | 抽卡 | 內容 | 其他行為的基礎 | unit |
| open-play-bingo | 橫、直、斜都算一線，差一格不算 | 連成一線 | 線 | 規則 | unit |
| open-play-bingo | `storage.test.ts` 的 3 個 it | 讀寫 | 內容 | 邊界 | unit |
| open-play-bingo | 點格子做記號，再點一次取消，連成一線時告知 | 做記號與取消 | 記號、狀態訊息 | 主要流程 | component |
| open-play-bingo | 重新開啟後仍是同一張卡與記號 | 重新開啟 | 內容 | 保存 | component |
| open-play-bingo | 清除記號保留同一張卡，換一張卡會換內容並清空記號 | 清除與換卡 | 內容 | 控制 | component |
| open-play-bingo | 清除記號或換卡後會告知，並可以復原 | 告知與復原 | 內容、狀態訊息 | 控制 | component |
| open-play-bingo | 儲存空間不可用時仍可玩 | 儲存空間不可用 | 記號 | 邊界 | component |
| open-play-bingo | 英文語系沒有中文 | 英文版 | 文字 | 語系 | component |
| open-play-bingo | 說明玩法，分享的是邀請文字與固定網址 | 說明與分享 | 文字、分享內容 | 內容 | unit |
| open-play-bingo | 頁面有自己的標題、描述與主要網址 | 頁面的標題與主要網址 | metadata | 搜尋 | unit |
| open-play-bingo | 第一次去臨打頁有前往這一頁的連結 | 入口 | 連結 | 入口 | unit |
| open-play-bingo | 依分類列出每一項工具的名稱、說明與連結 | 入口 | 清單 | 入口 | unit |
| open-play-page | 頁尾連到速查表、報分練習、常見爭議與賓果 | 頁尾的連結 | 連結 | 入口 | unit |
| open-play-bingo | 最窄的手機上每一題都放得進格子 | 最窄的手機 | 溢出 | 版面 | e2e |
| i18n | 英文版 /en/bingo 的可見文字與可及名稱不含中日韓字元 | 英文版每個路由不含中日韓字元 | 文字 | 語系 | e2e |
| open-play-bingo | 由第一次去臨打頁進入，重新整理後記號還在 | 由第一次去臨打頁進入後重新整理 | 內容 | 真實儲存 | e2e |

## Coverage gaps

- 題目是否好笑、合乎台灣球場：須由人確認
- 分享按鈕不支援系統分享時的複製由 `components/rulings/ShareRulingButton.test.tsx` 涵蓋
