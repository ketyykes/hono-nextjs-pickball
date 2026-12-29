# Test Plan: add-ball-questions

> 路徑皆在 `nextjs-pickball/` 下。兩項皆為真紅燈：前者執行失敗，後者斷言失敗。

| Capability | Test name | Scenario | Assertion | Why first | Tier |
|---|-----------|----------|-----------|-----------|------|
| faq-page | 依分類列出每一題的問題、回答與詳細說明的連結 | 三類問題 | 文字、順序 | 主要內容 | page |
| rule-disputes | 依分類列出每條爭議的答案、理由與規則條號 | 每條的答案與條號 | 答案、條號 | 主要內容 | page |
