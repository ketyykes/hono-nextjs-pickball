# Test Plan: add-king-of-the-court

> 路徑皆在 `nextjs-pickball/` 下。新測試檔為整檔載入失敗的真紅燈，工具總覽為執行失敗；E2E 在實作後執行。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| king-of-the-court-page | `page.test.tsx` 的 3 個 it | 步驟對照表與常見狀況、與輪轉表互相連結、頁面的標題與主要網址 | 文字、網址 | 主要內容 | page |
| king-of-the-court-page | 由輪轉表頁進入，兩種寬度都不溢出 | 由輪轉表頁到達 | 網址、尺寸 | 真實版面 | e2e |
