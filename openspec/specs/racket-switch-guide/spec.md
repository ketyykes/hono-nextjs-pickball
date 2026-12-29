# racket-switch-guide Specification

## Purpose

定義從羽球、網球、桌球轉打匹克球頁的內容（規則差異、用得上的底子、要改的習慣）與入口。

## Requirements

### Requirement: 從其他球類轉打匹克球頁的內容

`/from-other-sports` 與 `/en/from-other-sports` SHALL 依羽球、網球、桌球分成三段，每段有固定的網址錨點，並依序列出與匹克球的規則差異表、用得上的底子與要改的習慣。規則 MUST 以各項目的規則書為準，匹克球的規則 MUST 與指南一致；頁面 MUST 寫明打法是整理來的建議。頁尾 SHALL 提供前往第一次去臨打、規則速查表與練習菜單的連結。頁面 SHALL 由伺服器渲染並可被搜尋引擎索引，英文頁 SHALL NOT 出現中文。

#### Scenario: 三種球的內容

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 三段依序出現，頁首三個連結依序指向它們；每段有名稱為該球類的規則差異表、用得上的底子與數項要改的習慣；英文頁不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/from-other-sports/page.test.tsx`，it 名稱「三種球各有規則差異表、用得上的底子與要改的習慣」

#### Scenario: 頁尾的連結

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 頁尾依序有前往 `/open-play`、`/cheatsheet`、`/drills` 的連結，文字為各頁既有的入口文字
- **驗收**：`nextjs-pickball/app/[locale]/from-other-sports/page.test.tsx`，it 名稱「頁尾連到第一次去臨打、速查表與練習菜單」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/from-other-sports`
- **驗收**：`nextjs-pickball/app/[locale]/from-other-sports/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」

#### Scenario: 由錨點開啟

- **WHEN** 以 320 與 1280 寬開啟 `/from-other-sports#table-tennis` 與 `/en/from-other-sports#table-tennis`
- **THEN** 該段標題出現在導覽列下方，沒有水平捲動，表格的字不超出格子，頁首與頁尾的連結高度至少 44px
- **驗收**：`nextjs-pickball/tests/e2e/i18n/from-other-sports.spec.ts`，test 名稱「由錨點開啟，兩種寬度的表格都不溢出」（E2E 驗收，合併前 gate）

### Requirement: 從其他球類轉打匹克球頁的入口

首頁「場地與球網」段落 SHALL 在場地比較表之後提供一個前往 `/from-other-sports` 的連結，點擊範圍高度至少 44px，列印時 SHALL NOT 出現。工具總覽頁 SHALL 列出本頁。

#### Scenario: 首頁段落的入口

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染該段落
- **THEN** 恰有一個 `href` 為 `/from-other-sports` 的連結，名稱為該語系的 `racketSwitch.entryLink`，並位於 `data-print="hide"` 的元素內
- **驗收**：`nextjs-pickball/app/[locale]/from-other-sports/page.test.tsx`，it 名稱「首頁場地段落有前往這一頁的連結，列印時不顯示」

#### Scenario: 工具總覽頁列出本頁

- **WHEN** 渲染工具總覽頁
- **THEN** 「學習與練習」分類在第一次去臨打之後列出本頁
- **驗收**：`nextjs-pickball/app/[locale]/tools/page.test.tsx`，it 名稱「依分類列出每一項工具的名稱、說明與連結」

#### Scenario: 由首頁到達

- **WHEN** 開啟 `/` 與 `/en`，點擊該入口
- **THEN** 連結高度至少 44px，點擊後到達該語系的頁面
- **驗收**：`nextjs-pickball/tests/e2e/i18n/from-other-sports.spec.ts`，test 名稱「首頁入口夠大且能到達」（E2E 驗收，合併前 gate）
