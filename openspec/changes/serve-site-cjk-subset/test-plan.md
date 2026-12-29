# Test Plan: serve-site-cjk-subset

> 路徑皆在 `nextjs-pickball/` 下。單元測試為真紅燈（順序比對失敗、檔案不存在）；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| pickleball-guide-page | 宣告在套件分片之後，家族、字重與顯示方式相同 | 宣告的順序與描述 | 順序、描述 | 順序決定是否生效 | unit |
| pickleball-guide-page | 英文頁用得到的字獨立一檔，與本站用字不重疊 | 英文版用得到的字獨立 | 範圍、大小 | 英文版 | unit |
| pickleball-guide-page | 涵蓋中文版幾乎所有的字 | 涵蓋範圍 | 缺字數、大小 | 防止日後失效 | unit |
| pickleball-guide-page | <路徑> 不下載套件的中文分片（6 條） | 各頁實際下載的字型 | 請求的檔名 | 瀏覽器行為 | e2e |
| pickleball-guide-page | 宣告的每個字都有字形，清單以外的字由套件分片顯示 | 字形齊全與清單以外的字 | 請求的檔名 | 不缺字 | e2e |

## Coverage gaps

- 變更前後的畫面以全頁截圖逐一比對，屬指令驗收，不留在測試裡
- 真實行動網路的體感：須由人確認
