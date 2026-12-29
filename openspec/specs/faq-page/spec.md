# faq-page Specification

## Purpose

定義新手常見問題頁的題目分類、回答、前往站內詳細說明的連結，以及首頁與工具總覽頁的入口，讓還沒打過的人幾分鐘內看懂。

## Requirements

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

### Requirement: 新手常見問題頁的入口

首頁指南開頭 SHALL 在規則速查表的連結之前提供一個前往 `/faq` 的連結，點擊範圍高度至少 44px，列印時 SHALL NOT 出現。工具總覽頁 SHALL 列出本頁。

#### Scenario: 首頁與工具總覽頁的入口

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染首頁與工具總覽頁
- **THEN** 首頁恰有一個前往 `/faq` 的連結，排在規則速查表之前，位於 `data-print="hide"` 的元素內；工具總覽頁列出本頁
- **驗收**：`nextjs-pickball/app/[locale]/faq/page.test.tsx`，it 名稱「首頁指南開頭有前往這一頁的連結，列印時不顯示」；`nextjs-pickball/app/[locale]/tools/page.test.tsx`，it 名稱「依分類列出每一項工具的名稱、說明與連結」

#### Scenario: 由首頁到達並前往詳細說明

- **WHEN** 以 320 寬開啟兩語系的首頁，點入口，再點其中一題的連結
- **THEN** 依序到達該語系的常見問題頁與詳細頁；連結高度至少 44px，沒有水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/i18n/faq.spec.ts`，test 名稱「由首頁進入，再由答案前往詳細說明」（E2E 驗收，合併前 gate）
