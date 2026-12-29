# open-play-bingo Specification

## Purpose

定義臨打賓果卡的抽卡、記號、保存、分享與入口。

## Requirements

### Requirement: 賓果卡

`/bingo` 與 `/en/bingo` SHALL 顯示一張四乘四的賓果卡，16 格不重複，抽自臨打常見的事。點格子 SHALL 切換記號，橫、直、斜任一線的四格都有記號時 SHALL 標示該線並以 `role="status"` 告知共幾條。有記號與連成一線的格子 MUST 有顏色以外的提示。題目 SHALL NOT 指名或嘲笑個人，也 SHALL NOT 取決於使用者自己的球技。英文頁 SHALL NOT 出現中文。

#### Scenario: 抽卡

- **WHEN** 以同一個種子抽兩次卡，再以另一個種子抽一次
- **THEN** 前兩次相同，與第三次不同；每張 16 格不重複且都來自題目清單
- **驗收**：`nextjs-pickball/lib/bingo/card.test.ts`，it 名稱「同一個種子得到同一張卡，格子不重複且都來自題目清單」

#### Scenario: 連成一線

- **WHEN** 橫、直、兩條斜線的四格有記號，或只有三格
- **THEN** 四格時算一線，三格或跨列的四格不算
- **驗收**：`nextjs-pickball/lib/bingo/card.test.ts`，it 名稱「橫、直、斜都算一線，差一格不算」

#### Scenario: 做記號與取消

- **WHEN** 依序點第一列的四格，再點其中一格
- **THEN** 第四格點下後該列標示為一線並告知一條，有記號的格子有圖示，一線的格子有讀屏文字；取消一格後回到還沒連成一線
- **驗收**：`nextjs-pickball/components/bingo/BingoCard.test.tsx`，it 名稱「點格子做記號，再點一次取消，連成一線時告知」

#### Scenario: 英文版

- **WHEN** 以 `en` 渲染全部做好記號的卡
- **THEN** 告知 10 條線，畫面不含中日韓字元
- **驗收**：`nextjs-pickball/components/bingo/BingoCard.test.tsx`，it 名稱「英文語系沒有中文」

#### Scenario: 最窄的手機

- **WHEN** 以 320 寬開啟兩語系的頁面，反覆換卡直到每一題都出現過
- **THEN** 每一題的文字都在格子內，同一張卡的格子等高，沒有水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/i18n/bingo.spec.ts`，test 名稱「最窄的手機上每一題都放得進格子」（E2E 驗收，合併前 gate）

### Requirement: 賓果卡的保存

卡片與記號 SHALL 只存在這台裝置，重新開啟時 SHALL 為同一張卡與記號。使用者 SHALL 能清除記號，或換一張新的卡並清空記號；兩者 SHALL 告知結果，並在再點格子之前可以復原。內容不正確或儲存空間不可用時 SHALL 仍可玩，SHALL NOT 顯示錯誤。

#### Scenario: 讀寫

- **WHEN** 存下後讀回，或讀到不正確的內容，或儲存空間拋出錯誤
- **THEN** 分別得到相同的卡、沒有卡、沒有卡且不拋出錯誤
- **驗收**：`nextjs-pickball/lib/bingo/storage.test.ts`，it 名稱「存下後讀回同一張卡與記號」「沒有紀錄或內容不正確時視為沒有卡」「儲存空間不可用時不拋出錯誤」

#### Scenario: 重新開啟

- **WHEN** 做一格記號後重新渲染
- **THEN** 內容與記號不變
- **驗收**：`nextjs-pickball/components/bingo/BingoCard.test.tsx`，it 名稱「重新開啟後仍是同一張卡與記號」

#### Scenario: 清除與換卡

- **WHEN** 按清除記號，再做記號後按換一張卡
- **THEN** 前者保留同一張卡並清空記號，後者換成新的卡並清空記號
- **驗收**：`nextjs-pickball/components/bingo/BingoCard.test.tsx`，it 名稱「清除記號保留同一張卡，換一張卡會換內容並清空記號」

#### Scenario: 告知與復原

- **WHEN** 清除記號或換卡後按復原；連續清除再換卡後按復原；或換卡後先點一格
- **THEN** 前兩者都回到最早更動之前的卡與記號，最後一種不能再復原；清除與換卡各有告知，沒有可復原的內容時按鈕為 `aria-disabled`
- **驗收**：`nextjs-pickball/components/bingo/BingoCard.test.tsx`，it 名稱「清除記號或換卡後會告知，並可以復原」

#### Scenario: 儲存空間不可用

- **WHEN** 讀寫 localStorage 都拋出錯誤
- **THEN** 仍能點格子做記號
- **驗收**：`nextjs-pickball/components/bingo/BingoCard.test.tsx`，it 名稱「儲存空間不可用時仍可玩」

#### Scenario: 由第一次去臨打頁進入後重新整理

- **WHEN** 由兩語系的第一次去臨打頁點入口進入，連成一線後重新整理
- **THEN** 入口高度至少 44px，重新整理後內容、四個記號的位置與連線都在
- **驗收**：`nextjs-pickball/tests/e2e/i18n/bingo.spec.ts`，test 名稱「由第一次去臨打頁進入，重新整理後記號還在」（E2E 驗收，合併前 gate）

### Requirement: 賓果頁的說明、分享與入口

頁面 SHALL 說明玩法，並提供分享按鈕，分享的內容為邀請文字與該語系的固定網址，SHALL NOT 包含這張卡的內容。頁面 SHALL 可被搜尋引擎索引。第一次去臨打頁與工具總覽頁 SHALL 有前往本頁的連結。

#### Scenario: 說明與分享

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 有標題、玩法與傳給群組的說明；按下分享時送出邀請文字與該語系的固定網址；英文頁不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/bingo/page.test.tsx`，it 名稱「說明玩法，分享的是邀請文字與固定網址」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/bingo`
- **驗收**：`nextjs-pickball/app/[locale]/bingo/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」

#### Scenario: 入口

- **WHEN** 渲染第一次去臨打頁與工具總覽頁
- **THEN** 前者恰有一個前往 `/bingo` 的連結，後者在「揪團與打球」分類最後列出本頁
- **驗收**：`nextjs-pickball/app/[locale]/bingo/page.test.tsx`，it 名稱「第一次去臨打頁有前往這一頁的連結」；`nextjs-pickball/app/[locale]/tools/page.test.tsx`，it 名稱「依分類列出每一項工具的名稱、說明與連結」
