# team-name-ideas Specification

## Purpose

定義匹克球隊名靈感頁的內容、隨機抽選、複製與入口。

## Requirements

### Requirement: 隊名靈感頁的內容

`/team-names` 與 `/en/team-names` SHALL 依好笑、霸氣、可愛、兩個人四種風格，各列出 12 個隊名，同一語系內不重複，由伺服器渲染並可被搜尋引擎索引。中英文隊名各自取名，不必互相對應。隊名 SHALL NOT 使用職業或知名球隊、品牌、商標與影視名稱，也 SHALL NOT 取笑特定的人。頁尾 SHALL 提供前往隊伍抽籤的連結。英文頁 SHALL NOT 出現中文。

#### Scenario: 四種風格的清單

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 四段依序出現，各有 12 個隊名，合計 48 個不重複；頁首四個連結依序指向它們；抽到的隊名在清單內；頁尾有前往 `/tournament/draw` 的連結；英文頁不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/team-names/page.test.tsx`，it 名稱「依四種風格列出 48 個不重複的隊名，抽到的也在清單內」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/team-names`
- **驗收**：`nextjs-pickball/app/[locale]/team-names/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」

### Requirement: 隨機抽隊名

按下按鈕 SHALL 由清單隨機顯示一個隊名並以 `role="status"` 告知，連續兩次 SHALL NOT 相同。抽出後 SHALL 能複製該隊名，並告知成功或失敗；再抽時 SHALL 清掉先前的複製訊息，尚未完成的複製 SHALL NOT 再顯示結果。

#### Scenario: 連續抽

- **WHEN** 連續抽三次，亂數固定取第一個候選
- **THEN** 每次都與前一次不同；抽之前沒有複製按鈕
- **驗收**：`nextjs-pickball/components/team-names/TeamNamePicker.test.tsx`，it 名稱「抽出清單中的隊名，再抽時不會連續兩次相同」

#### Scenario: 亂數的上界

- **WHEN** 亂數接近 1
- **THEN** 取最後一個隊名
- **驗收**：`nextjs-pickball/components/team-names/TeamNamePicker.test.tsx`，it 名稱「亂數接近 1 時取最後一個」

#### Scenario: 複製

- **WHEN** 抽出後按複製，再抽一次，之後在沒有剪貼簿的環境再按複製
- **THEN** 依序寫入該隊名並告知成功、清掉訊息、告知失敗
- **驗收**：`nextjs-pickball/components/team-names/TeamNamePicker.test.tsx`，it 名稱「複製抽到的隊名並告知結果，再抽時清掉訊息」

#### Scenario: 複製途中再抽

- **WHEN** 按複製後、寫入完成前再抽一個
- **THEN** 顯示新的隊名，不出現前一個的複製結果
- **驗收**：`nextjs-pickball/components/team-names/TeamNamePicker.test.tsx`，it 名稱「複製還沒完成就再抽一個，不會把舊結果顯示在新隊名下」

### Requirement: 隊名靈感頁的入口

隊伍抽籤頁 SHALL 在說明之後提供一個前往 `/team-names` 的連結，點擊範圍高度至少 44px。工具總覽頁 SHALL 在「辦比賽」分類最後列出本頁。

#### Scenario: 隊伍抽籤頁與工具總覽頁的入口

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染兩頁
- **THEN** 隊伍抽籤頁恰有一個前往 `/team-names` 的連結，工具總覽頁列出本頁
- **驗收**：`nextjs-pickball/app/[locale]/team-names/page.test.tsx`，it 名稱「隊伍抽籤頁有前往這一頁的連結」；`nextjs-pickball/app/[locale]/tools/page.test.tsx`，it 名稱「依分類列出每一項工具的名稱、說明與連結」

#### Scenario: 由隊伍抽籤頁進入

- **WHEN** 以 320 寬開啟兩語系的隊伍抽籤頁，點入口後抽一個並複製
- **THEN** 到達該語系的頁面，寫入剪貼簿的內容與畫面相同；連結與按鈕高度至少 44px，沒有水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/i18n/team-names.spec.ts`，test 名稱「由隊伍抽籤頁進入，抽隊名並複製」（E2E 驗收，合併前 gate）
