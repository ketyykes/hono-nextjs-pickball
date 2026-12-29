# award-maker Specification

## Purpose

定義獎狀產生器頁的獎項、可填欄位、列印方向與一頁的要求、資料不離開裝置，以及比賽賽程表與工具總覽頁的入口。

## Requirements

### Requirement: 獎狀的內容

`/award` 與 `/en/award` SHALL 提供 12 種獎項與「自己寫」，並即時顯示獎狀：獎項名稱、得獎人、賀詞，以及有填時才出現的活動名稱與日期。得獎人留空時 SHALL 保留可手寫的底線。自己寫的獎項 SHALL 用輸入的名稱，不顯示賀詞，名稱留空時同樣保留底線。不是真實日期時 SHALL NOT 顯示日期。日期 SHALL 依語系的格式顯示。輸入的內容 SHALL NOT 儲存或送出，頁面 SHALL 寫明這一點。獎項與賀詞 SHALL NOT 取笑得獎人。英文頁 SHALL NOT 出現中文。

#### Scenario: 選擇獎項

- **WHEN** 開啟頁面，再改選撿球王
- **THEN** 選項為全部獎項加「自己寫」；獎狀先為冠軍，改選後為該獎項的名稱與賀詞
- **驗收**：`nextjs-pickball/components/award/AwardMaker.test.tsx`，it 名稱「可選全部獎項，獎狀顯示該獎項的名稱與賀詞」

#### Scenario: 填寫內容

- **WHEN** 先不填，再填前後有空白的得獎人、活動與日期
- **THEN** 不填時得獎人為空白底線、沒有活動區；填寫後依序顯示，得獎人去掉前後空白
- **驗收**：`nextjs-pickball/components/award/AwardMaker.test.tsx`，it 名稱「填得獎人、活動與日期後顯示在獎狀上，留空時不佔位」

#### Scenario: 不是真實日期

- **WHEN** 日期欄的年份有五位數
- **THEN** 不顯示日期，其他內容照常
- **驗收**：`nextjs-pickball/components/award/AwardMaker.test.tsx`，it 名稱「日期不完整或年份多打一位時不顯示日期」；`nextjs-pickball/tests/e2e/i18n/award.spec.ts`，test 名稱「年份多打一位時頁面照常，不顯示日期」（E2E 驗收，合併前 gate）

#### Scenario: 自己寫獎項

- **WHEN** 選「自己寫」，先留空再輸入名稱
- **THEN** 留空時是底線、沒有標題元素；輸入後用輸入的名稱，沒有賀詞；三個文字欄的上限皆為 40 字
- **驗收**：`nextjs-pickball/components/award/AwardMaker.test.tsx`，it 名稱「自己寫獎項時用輸入的名稱，沒有賀詞」

#### Scenario: 英文版

- **WHEN** 以 `en` 渲染並填日期
- **THEN** 日期為英文格式，畫面不含中日韓字元
- **驗收**：`nextjs-pickball/components/award/AwardMaker.test.tsx`，it 名稱「英文語系沒有中文，日期依語系顯示」

#### Scenario: 頁面說明

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 有標題、名字不會傳出去的說明與獎狀預覽
- **驗收**：`nextjs-pickball/app/[locale]/award/page.test.tsx`，it 名稱「說明名字不會傳出去並顯示獎狀預覽」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/award`
- **驗收**：`nextjs-pickball/app/[locale]/award/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」

### Requirement: 獎狀的列印

列印時 SHALL 只印出獎狀，不印導覽列、標題、選項與按鈕。支援具名頁面的瀏覽器 SHALL 自動採用橫式，且 SHALL NOT 影響其他頁面的列印方向。三個文字欄都填滿時，中英文在 A4 與 Letter 以 1 公分邊界印橫式與直式，MUST 都是一頁。

#### Scenario: 列印的範圍

- **WHEN** 渲染頁面
- **THEN** 選項與列印按鈕位於 `data-print="hide"` 的元素內，獎狀不在其內
- **驗收**：`nextjs-pickball/components/award/AwardMaker.test.tsx`，it 名稱「列印時只留下獎狀」

#### Scenario: 印成一頁

- **WHEN** 由兩語系的賽程表頁進入，把三個文字欄填滿 40 個寬字元並填日期，以 A4 與 Letter 輸出橫式與直式
- **THEN** 都是一頁，橫式的紙張寬大於高；列印時只看得到獎狀；320 寬的螢幕沒有水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/i18n/award.spec.ts`，test 名稱「由賽程表頁進入，內容最多時橫式與直式都印成一頁」（E2E 驗收，合併前 gate）

#### Scenario: 其他頁面的方向

- **WHEN** 輸出臨打告示頁
- **THEN** 維持直式的一頁
- **驗收**：`nextjs-pickball/tests/e2e/i18n/award.spec.ts`，test 名稱「其他頁面的列印方向不受影響」（E2E 驗收，合併前 gate）

### Requirement: 獎狀產生器頁的入口

賽程表頁 SHALL 在頁尾提供一個前往 `/award` 的連結，點擊範圍高度至少 44px，列印時 SHALL NOT 出現。工具總覽頁 SHALL 在「辦比賽」分類最後列出本頁。

#### Scenario: 賽程表頁與工具總覽頁的入口

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染兩頁
- **THEN** 前者恰有一個前往 `/award` 的連結，位於 `data-print="hide"` 的元素內；後者列出本頁
- **驗收**：`nextjs-pickball/app/[locale]/award/page.test.tsx`，it 名稱「賽程表頁有前往這一頁的連結，列印時不顯示」；`nextjs-pickball/app/[locale]/tools/page.test.tsx`，it 名稱「依分類列出每一項工具的名稱、說明與連結」
