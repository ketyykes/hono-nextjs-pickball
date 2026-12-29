## MODIFIED Requirements

### Requirement: 新手常見問題頁的內容

`/faq` 與 `/en/faq` SHALL 依認識匹克球、開始打、規則三類，列出 15 題的問題與回答，全部直接顯示，不需要點開。每一題 SHALL 有固定的網址錨點，並最多提供一個前往站內詳細說明的連結。規則的說法 MUST 與指南、常見爭議頁一致。頁面 SHALL 由伺服器渲染並可被搜尋引擎索引，英文頁 SHALL NOT 出現中文。

#### Scenario: 三類問題

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 三類依序出現，頁首三個連結依序指向它們；每題有該語系的問題與回答，有詳細說明者連到對應路徑；英文頁不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/faq/page.test.tsx`，it 名稱「依分類列出每一題的問題、回答與詳細說明的連結」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/faq`
- **驗收**：`nextjs-pickball/app/[locale]/faq/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」

#### Scenario: 由錨點開啟

- **WHEN** 以 375 寬開啟 `/faq#length`
- **THEN** 該題出現在導覽列下方
- **驗收**：`nextjs-pickball/tests/e2e/i18n/faq.spec.ts`，test 名稱「由問題的錨點開啟時，問題在導覽列下方」（E2E 驗收，合併前 gate）
