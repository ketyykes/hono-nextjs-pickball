# Test Plan: add-rule-changes-page

> 路徑皆在 `nextjs-pickball/` 下。新測試檔為整檔載入失敗的真紅燈，工具總覽為執行失敗；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| rule-changes-page | 每一條都並列去年與今年的規定，附條號 | 兩年對照 | 文字、錨點 | 主要內容 | page |
| rule-changes-page | 連到官方規則書與常見爭議頁，爭議頁也連回來 | 常見爭議頁的入口 | 網址、文字 | 找得到這一頁 | page |
| rule-changes-page | 頁面有自己的標題、描述與主要網址 | 頁面的標題與主要網址 | metadata | 搜尋結果 | page |
| rule-changes-page | 由錨點開啟時，那一條的標題不被導覽列蓋住 | 由錨點開啟 | 位置 | 真實版面 | e2e |
| rule-changes-page | 由常見爭議頁進入，兩種寬度都不溢出 | 由常見爭議頁到達 | 網址、尺寸 | 真實版面 | e2e |

## Coverage gaps

- 內容是否符合規則書由人工對照原文，見 design 的對照表
