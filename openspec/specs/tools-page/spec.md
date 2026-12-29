# tools-page Specification

## Purpose

工具總覽頁（/tools）：依分類列出站上所有公開工具與指南頁，每項一句說明，並由首頁提供入口；新增公開頁時必須同步列入。

## Requirements

### Requirement: 工具總覽頁的入口

首頁 SHALL 在規則速查表的連結旁提供一個前往 `/tools` 的連結，文字取自 `tools.entryLink`，點擊範圍高度至少 44px，列印時 SHALL NOT 出現。結語的入口見 pickleball-guide-page「結語的下一步入口」。

#### Scenario: 首頁的入口

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染首頁
- **THEN** 球場段落之前恰有一個 `href` 為 `/tools` 的連結，名稱為該語系的 `tools.entryLink`，並位於 `data-print="hide"` 的元素內
- **驗收**：`nextjs-pickball/app/[locale]/tools/page.test.tsx`，it 名稱「首頁在球場段落之前有前往總覽的連結，列印時不顯示」

#### Scenario: 由首頁到達

- **WHEN** 開啟 `/` 與 `/en`，依序點擊速查表旁的入口與結語的入口
- **THEN** 兩者高度至少 44px，都到達該語系的總覽頁
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tools.spec.ts`，test 名稱「首頁的兩個入口都能到達總覽頁」（E2E 驗收，合併前 gate）

### Requirement: 工具總覽頁的分類與內容

`/tools` 與 `/en/tools` SHALL 依揪團與打球、辦比賽、查規則、新手入門、練習與測驗五類列出站上的工具與教學，每一項為一個連結，含名稱與一句說明。頁首 SHALL 有依序指向各分類的連結。每個公開頁 MUST 列在這一頁，例外只有首頁、本頁、球友類型測驗的結果頁與對戰分配的子頁；新增公開頁而沒有列入時，測試 MUST 失敗。頁面 SHALL 由伺服器渲染並可被搜尋引擎索引，英文頁 SHALL NOT 出現中文。

#### Scenario: 五類工具

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 五個分類依序出現，每一項有該語系的名稱與說明，連結不重複；英文頁不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/tools/page.test.tsx`，it 名稱「依分類列出每一項工具的名稱、說明與連結」

#### Scenario: 分類連結

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 頁首的連結依序指向每一個分類，文字與分類標題相同，錨點不重複
- **驗收**：`nextjs-pickball/app/[locale]/tools/page.test.tsx`，it 名稱「頁首的分類連結依序指向每一個分類」

#### Scenario: 跳到分類

- **WHEN** 以 375 寬開啟 `/tools` 與 `/en/tools`，點「新手入門」的分類連結
- **THEN** 該分類的標題在畫面內，沒有被導覽列蓋住
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tools.spec.ts`，test 名稱「點分類連結會捲到該分類，標題不被導覽列蓋住」（E2E 驗收，合併前 gate）

#### Scenario: 沒有遺漏的公開頁

- **WHEN** 比對頁面上的連結與 `nextjs-pickball/i18n/seo.ts` 的 `PUBLIC_PATHS`
- **THEN** 除上述例外，兩者相同
- **驗收**：`nextjs-pickball/app/[locale]/tools/page.test.tsx`，it 名稱「每個公開頁都列在總覽，例外只有首頁、本頁、類型結果與對戰分配子頁」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/tools`
- **驗收**：`nextjs-pickball/app/[locale]/tools/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」

#### Scenario: 每個連結都能開啟

- **WHEN** 以 320 與 1280 寬開啟 `/tools` 與 `/en/tools`，再請求每個工具的連結
- **THEN** 連結高度至少 44px，沒有水平捲動，每個網址都回 200 且維持該語系
- **驗收**：`nextjs-pickball/tests/e2e/i18n/tools.spec.ts`，test 名稱「總覽頁的每個連結都能開啟」（E2E 驗收，合併前 gate）
