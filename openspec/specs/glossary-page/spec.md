# glossary-page Specification

## Purpose

匹克球術語表頁（`/glossary`）：依分類列出球友常用的說法，中英名稱對照並附白話解釋，可搜尋名稱，每個詞有固定錨點可分享，以及首頁的入口。規則類的解釋依 USA Pickleball 規則書。

## Requirements

### Requirement: 術語表頁的內容

`/glossary` 與 `/en/glossary` SHALL 依擊球、發球與雙打配合、場地與規則、計分與球友用語四類列出 47 個術語，每個詞有名稱與白話解釋；中文頁 SHALL 同時列出英文名稱，英文頁 SHALL NOT 出現中文。每個詞 SHALL 有固定的網址錨點。沒有 JavaScript 時 SHALL 仍看得到全部內容。規則類的解釋 MUST 與 2027 年版 USA Pickleball 規則書一致，頁面 SHALL 寫明版次並可被搜尋引擎索引。

#### Scenario: 四類術語

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 四個分類依序出現，頁首四個連結依序指向它們；每個詞的錨點不重複，並有該語系的名稱與解釋；中文頁每個詞另有英文名稱且標記為英文，英文頁不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/glossary/page.test.tsx`，it 名稱「依分類列出每個術語的名稱與解釋，中文頁附英文」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/glossary`
- **驗收**：`nextjs-pickball/app/[locale]/glossary/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」

### Requirement: 術語表的搜尋

頁面 SHALL 提供搜尋欄，以名稱（中文頁含英文名稱）篩選，忽略大小寫、全形半形、空白與連字號；輸入法組字中 SHALL NOT 篩選。搜尋時 SHALL 只列出符合的詞與其分類、收起分類連結，並以狀態訊息告知符合的數量；沒有符合時 SHALL 顯示提示。清空後 SHALL 恢復全部內容。

#### Scenario: 篩選術語

- **WHEN** 依序輸入英文大小寫混合的名稱、少了連字號的名稱、中文名稱、查無此詞的文字，最後清空
- **THEN** 前三者只列出符合的詞並顯示數量；查無此詞時沒有任何詞並顯示提示；清空後列出全部，狀態訊息為空
- **驗收**：`nextjs-pickball/components/glossary/GlossaryBrowser.test.tsx`，it 名稱「依中英文名稱篩選，忽略大小寫、空白與連字號」

#### Scenario: 輸入法組字

- **WHEN** 以注音輸入，組字尚未完成，接著選字完成
- **THEN** 組字中清單不變且沒有狀態訊息；完成後只列出符合的詞
- **驗收**：`nextjs-pickball/components/glossary/GlossaryBrowser.test.tsx`，it 名稱「注音組字中不篩選，選好字才篩選」

#### Scenario: 站上其他頁面的說法

- **WHEN** 在中文頁搜尋 `0-0-2`、`雙彈跳`、`回合`、`讓球`、`殺球`
- **THEN** 各找到對應的一個詞
- **驗收**：`nextjs-pickball/app/[locale]/glossary/page.test.tsx`，it 名稱「用站上其他頁面的說法也搜尋得到」

#### Scenario: 停用 JavaScript

- **WHEN** 停用 JavaScript 開啟 `/glossary` 與 `/en/glossary`
- **THEN** 全部術語都看得到
- **驗收**：`nextjs-pickball/tests/e2e/i18n/glossary.spec.ts`，test 名稱「停用 JavaScript 時列出全部術語」（E2E 驗收，合併前 gate）

#### Scenario: 由錨點開啟與搜尋

- **WHEN** 以 320 與 1280 寬開啟 `/glossary#erne` 與 `/en/glossary#erne`，再搜尋一個詞
- **THEN** 該詞完整出現在導覽列下方且沒有水平捲動；搜尋欄高度至少 44px，輸入後只剩符合的詞
- **驗收**：`nextjs-pickball/tests/e2e/i18n/glossary.spec.ts`，test 名稱「由錨點開啟術語並搜尋」（E2E 驗收，合併前 gate）

### Requirement: 術語表頁的入口

首頁「擊球術語」段落 SHALL 提供一個前往 `/glossary` 的連結，點擊範圍高度至少 44px，列印時 SHALL NOT 出現。

#### Scenario: 擊球術語段落的入口

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染擊球術語段落
- **THEN** 恰有一個 `href` 為 `/glossary` 的連結（單元測試替身不補語系前綴），名稱為該語系的 `glossary.entryLink`，並位於 `data-print="hide"` 的元素內
- **驗收**：`nextjs-pickball/app/[locale]/glossary/page.test.tsx`，it 名稱「首頁擊球術語段落有前往術語表的連結，列印時不顯示」

#### Scenario: 入口的點擊範圍

- **WHEN** 開啟 `/` 與 `/en`，點擊該入口
- **THEN** 連結高度至少 44px，點擊後到達該語系的術語表
- **驗收**：`nextjs-pickball/tests/e2e/i18n/glossary.spec.ts`，test 名稱「首頁入口夠大且能到達術語表」（E2E 驗收，合併前 gate）
