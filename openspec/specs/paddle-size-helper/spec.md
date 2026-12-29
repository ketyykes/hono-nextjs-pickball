# paddle-size-helper Specification

## Purpose

定義握把尺寸與球拍重量換算頁的計算方式、分級、提醒時機、對照表與入口，並維持和指南規格段落相同的量法與分級。

## Requirements

### Requirement: 握把尺寸換算

`/paddle-size` 與 `/en/paddle-size` SHALL 說明量法，並依輸入的手掌長度（公分）給出不超過該長度的最大常見尺寸（4、4.25、4.5 吋），同時顯示公分。介於兩個尺寸之間時 SHALL 說明選小的；比最小的還小時 SHALL 給最小的並說明。長度不在 7 到 15 公分時 SHALL 請使用者再量一次，沒有輸入時不顯示結果；太小的數字可能只是還沒打完，SHALL 等離開欄位才提醒。結果 SHALL 以 `role="status"` 告知。量法與建議 MUST 與指南的規格段落一致。

#### Scenario: 尺寸的換算

- **WHEN** 列出常見尺寸
- **THEN** 4、4.25、4.5 吋依序為 10.2、10.8、11.4 公分
- **驗收**：`nextjs-pickball/lib/paddle-size/grip.test.ts`，it 名稱「公分數由英吋換算，取到小數一位」

#### Scenario: 由長度取尺寸

- **WHEN** 長度剛好等於、介於、超過最大與小於最小的尺寸
- **THEN** 取不超過長度的最大尺寸，並標明是剛好、介於之間或比最小的還小
- **驗收**：`nextjs-pickball/lib/paddle-size/grip.test.ts`，it 名稱「取不超過量到長度的最大尺寸，剛好相同時就是那一個」

#### Scenario: 不合理的長度

- **WHEN** 長度小於 7、大於 15 或不是數字
- **THEN** 沒有結果；7 與 15 有結果
- **驗收**：`nextjs-pickball/lib/paddle-size/grip.test.ts`，it 名稱「不像手掌長度的數字沒有結果」

#### Scenario: 畫面上的結果

- **WHEN** 依序輸入 10.8、11、9、1，離開欄位後再輸入 110 並清空
- **THEN** 依序顯示尺寸、尺寸加選小的說明、最小尺寸加說明、沒有結果、請再量一次、請再量一次、沒有結果
- **驗收**：`nextjs-pickball/components/paddle-size/PaddleSizeHelper.test.tsx`，it 名稱「輸入手掌長度後給出尺寸，介於兩者之間時說明選小的」

### Requirement: 球拍重量換算

頁面 SHALL 讓使用者填盎司或公克其中一格，另一格立即換算（盎司到小數一位、公克取整數），並說明是輕拍、中等重量或重拍。分級的界線 MUST 與指南的重量表相同。正在輸入的那一格 SHALL NOT 被換算結果改寫；重量不在 140 到 400 公克時 SHALL 請使用者確認數字，太小時同樣等離開欄位。

#### Scenario: 換算的精度

- **WHEN** 換算 8 與 7.3 盎司、227 與 238 公克
- **THEN** 依序為 227、207 公克與 8、8.4 盎司
- **驗收**：`nextjs-pickball/lib/paddle-size/weight.test.ts`，it 名稱「盎司取到小數一位，公克取整數」

#### Scenario: 分級

- **WHEN** 比對指南重量表的範圍，並判定 206、207、238、239 公克
- **THEN** 界線與指南相同；依序為輕、中等、中等、重
- **驗收**：`nextjs-pickball/lib/paddle-size/weight.test.ts`，it 名稱「分級與指南的重量表相同」

#### Scenario: 不合理的重量

- **WHEN** 重量小於 140、大於 400 或不是數字
- **THEN** 沒有分級
- **驗收**：`nextjs-pickball/lib/paddle-size/weight.test.ts`，it 名稱「不像球拍重量的數字沒有分級」

#### Scenario: 兩格互換

- **WHEN** 先填盎司，再改填公克，填不合理的公克並離開欄位，最後清空
- **THEN** 另一格跟著換算，正在輸入的那一格保留原樣；不合理時請使用者確認；清空後兩格與說明都是空的
- **驗收**：`nextjs-pickball/components/paddle-size/PaddleSizeHelper.test.tsx`，it 名稱「填盎司或公克其中一格，另一格跟著換算並說明輕重」

### Requirement: 握把與重量換算頁的內容與入口

頁面 SHALL 有尺寸、手掌長度與身高的對照表，並寫明身高只是參考；頁尾 SHALL 連到指南的規格段落。頁面 SHALL 由伺服器渲染並可被搜尋引擎索引，英文頁 SHALL NOT 出現中文。首頁規格段落 SHALL 在握把的說明之後提供入口，點擊範圍高度至少 44px，列印時 SHALL NOT 出現；工具總覽頁 SHALL 列出本頁。

#### Scenario: 對照表與連結

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 有量法、三列對照表與前往 `/#specs` 的連結；英文頁不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/paddle-size/page.test.tsx`，it 名稱「有量法、對照表與前往指南規格段落的連結」

#### Scenario: 英文版的結果

- **WHEN** 以 `en` 渲染並輸入 11.4 公分與 7 盎司
- **THEN** 結果與說明為英文，不含中日韓字元
- **驗收**：`nextjs-pickball/components/paddle-size/PaddleSizeHelper.test.tsx`，it 名稱「英文語系沒有中文」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/paddle-size`
- **驗收**：`nextjs-pickball/app/[locale]/paddle-size/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」

#### Scenario: 首頁與工具總覽頁的入口

- **WHEN** 渲染首頁規格段落與工具總覽頁
- **THEN** 前者恰有一個前往 `/paddle-size` 的連結，位於 `data-print="hide"` 的元素內；後者列出本頁
- **驗收**：`nextjs-pickball/app/[locale]/paddle-size/page.test.tsx`，it 名稱「首頁規格段落有前往這一頁的連結，列印時不顯示」；`nextjs-pickball/app/[locale]/tools/page.test.tsx`，it 名稱「依分類列出每一項工具的名稱、說明與連結」

#### Scenario: 在手機上使用

- **WHEN** 以 320 寬由兩語系的首頁點入口進入，逐字輸入 10.8 公分，改為 11 公分，再輸入 8.5 盎司
- **THEN** 依序顯示 4.25 吋、加上選小的說明、241 公克與重拍；結果出現時下方的表格不移動，表格的字不超出格子，沒有水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/i18n/paddle-size.spec.ts`，test 名稱「由首頁規格段落進入，換算握把與重量時版面不移動」（E2E 驗收，合併前 gate）
