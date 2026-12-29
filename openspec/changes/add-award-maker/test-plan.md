# Test Plan: add-award-maker

> 路徑皆在 `nextjs-pickball/` 下。兩個新測試檔為整檔載入失敗的真紅燈，工具總覽為執行失敗；E2E 在實作後執行。日期的單元測試加入即綠：happy-dom 會清空不合法的值，無法重現，由 E2E 守住。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| award-maker | 可選全部獎項，獎狀顯示該獎項的名稱與賀詞 | 選擇獎項 | 選項、文字 | 主要流程 | component |
| award-maker | 填得獎人、活動與日期後顯示在獎狀上，留空時不佔位 | 填寫內容 | 文字 | 主要流程 | component |
| award-maker | 日期不完整或年份多打一位時不顯示日期 | 不是真實日期 | 文字 | 不當掉 | component |
| award-maker | 年份多打一位時頁面照常，不顯示日期 | 不是真實日期 | 文字 | 真實的日期欄 | e2e |
| award-maker | 自己寫獎項時用輸入的名稱，沒有賀詞 | 自己寫獎項 | 文字、上限 | 分支 | component |
| award-maker | 列印時只留下獎狀 | 列印的範圍 | 屬性 | 列印 | component |
| award-maker | 英文語系沒有中文，日期依語系顯示 | 英文版 | 文字 | 語系 | component |
| award-maker | 說明名字不會傳出去並顯示獎狀預覽 | 頁面說明 | 文字 | 內容 | unit |
| award-maker | 頁面有自己的標題、描述與主要網址 | 頁面的標題與主要網址 | metadata | 搜尋 | unit |
| award-maker | 賽程表頁有前往這一頁的連結，列印時不顯示 | 入口 | 連結 | 入口 | unit |
| award-maker | 依分類列出每一項工具的名稱、說明與連結 | 入口 | 清單 | 入口 | unit |
| award-maker | 由賽程表頁進入，內容最多時橫式與直式都印成一頁 | 印成一頁 | 頁數、方向 | 真實列印 | e2e |
| award-maker | 其他頁面的列印方向不受影響 | 其他頁面的方向 | 頁數、方向 | 不影響別頁 | e2e |

## 既有測試涵蓋（regression guard）

- 臨打告示的元件測試與 E2E 守住抽出下拉選單後的行為

## Coverage gaps

- Safari 與手機的列印：須由人確認
