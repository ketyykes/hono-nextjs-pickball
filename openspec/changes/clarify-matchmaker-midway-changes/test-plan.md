# Test Plan: clarify-matchmaker-midway-changes

> 路徑皆在 `nextjs-pickball/` 下。描述的定稿文字為斷言失敗的真紅燈；預覽圖的比對為既有測試，改文案後會失敗，重做圖片後通過。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| match-stage | 對戰分配五頁的 generateMetadata 依語系回傳頁面描述 | 對戰分配頁的描述 | 文字 | 定稿文字 | unit |
| match-stage | 圖上的文字與目前的翻譯檔相同 | 預覽圖與說明同步 | 文字 | 防止過時 | unit |

## Coverage gaps

- 另外兩處文案沒有逐字測試，元件測試以翻譯檔取文字
