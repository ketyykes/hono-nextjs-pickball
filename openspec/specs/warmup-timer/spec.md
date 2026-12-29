# warmup-timer Specification

## Purpose

定義暖身頁的動作內容、倒數行為與入口。

## Requirements

### Requirement: 暖身頁的內容

`/warmup` 與 `/en/warmup` SHALL 列出全部 10 個動作的名稱與做法、注意事項，以及動作來源的連結，並由伺服器渲染；關閉 JavaScript 時仍可照清單做。頁面 MUST 寫明每個動作的秒數是本站的安排，並提醒覺得痛、頭暈或胸悶就停。頁面 SHALL 可被搜尋引擎索引，英文頁 SHALL NOT 出現中文。

#### Scenario: 動作清單與注意事項

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染頁面
- **THEN** 依序列出 10 個動作的名稱與做法，並有注意事項與來源連結；英文頁不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/warmup/page.test.tsx`，it 名稱「列出每個動作的名稱與做法、注意事項與來源」

#### Scenario: 頁面的標題與主要網址

- **WHEN** 分別以 `zh-TW` 與 `en` 產生 metadata
- **THEN** 標題與描述為該語系的文案，主要網址為該語系的 `/warmup`
- **驗收**：`nextjs-pickball/app/[locale]/warmup/page.test.tsx`，it 名稱「頁面有自己的標題、描述與主要網址」

### Requirement: 暖身的倒數

按下開始後，頁面 SHALL 以大字顯示目前動作的名稱、做法、剩餘秒數、第幾個與下一個動作，每 30 秒自動換下一個。使用者 SHALL 能暫停、繼續、跳過目前的動作，全部做完後能再做一次。剩餘時間 MUST 由時間點計算，分頁在背景停留後回到前景仍正確。換動作與完成時 SHALL 以 `role="status"` 告知名稱與做法，SHALL NOT 逐秒告知。計時中 SHALL 保持螢幕常亮，暫停、完成或離開時放開；不支援時 SHALL NOT 顯示錯誤。

#### Scenario: 時間的計算

- **WHEN** 由開始、暫停、繼續與跳過的時間點計算目前位置
- **THEN** 滿 30 秒才換下一個；暫停期間不計時；跳過時由指定動作的開頭算起並保留計時或暫停的狀態；系統時間調到開始之前時不會算出負的時間；超過總長度時為已完成
- **驗收**：`nextjs-pickball/lib/warmup/clock.test.ts`，it 名稱「開始前停在第一個動作的完整秒數」「時間到自動換下一個動作」「暫停期間不計時，繼續後接著算」「跳過時從指定動作的開頭算起，並保留計時或暫停的狀態」「系統時間調到開始之前時，不會算出負的時間」「全部做完後沒有目前的動作」

#### Scenario: 開始後自動換動作

- **WHEN** 按下開始並經過 30 秒
- **THEN** 顯示第二個動作與完整秒數，狀態訊息為它的名稱與做法；期間秒數改變時狀態訊息不變
- **驗收**：`nextjs-pickball/components/warmup/WarmupTimer.test.tsx`，it 名稱「開始後倒數，時間到換下一個動作並念出名稱與做法」

#### Scenario: 暫停與繼續

- **WHEN** 計時 5 秒後暫停，過 60 秒再繼續
- **THEN** 暫停時秒數不變，繼續後接著倒數
- **驗收**：`nextjs-pickball/components/warmup/WarmupTimer.test.tsx`，it 名稱「暫停時停住，繼續後接著倒數」

#### Scenario: 跳過最後一個與再做一次

- **WHEN** 一路跳過到最後一個動作並再按一次跳過
- **THEN** 顯示完成，焦點在「再做一次」；按下後由第一個動作的完整秒數開始
- **驗收**：`nextjs-pickball/components/warmup/WarmupTimer.test.tsx`，it 名稱「跳過最後一個動作就完成，焦點移到再做一次，按了從頭開始」

#### Scenario: 焦點在跳過鈕時自然做完

- **WHEN** 焦點在「跳過這個」並等到全部做完
- **THEN** 焦點在「再做一次」
- **驗收**：`nextjs-pickball/components/warmup/WarmupTimer.test.tsx`，it 名稱「焦點在跳過鈕時自然做完，焦點移到再做一次」

#### Scenario: 換動作的瞬間按跳過

- **WHEN** 時間已到第二個動作但畫面仍是第一個時按跳過
- **THEN** 顯示第二個動作的完整秒數，不會跳到第三個
- **驗收**：`nextjs-pickball/components/warmup/WarmupTimer.test.tsx`，it 名稱「跳過的是畫面上的動作，畫面還沒更新時不會多跳一個」

#### Scenario: 開始時帶到畫面內

- **WHEN** 按下開始或再做一次，以及暫停與繼續
- **THEN** 前兩者把計時區捲到畫面內，後兩者不捲動
- **驗收**：`nextjs-pickball/components/warmup/WarmupTimer.test.tsx`，it 名稱「由頭開始時把計時區捲到畫面內，暫停與繼續不捲動」

#### Scenario: 螢幕常亮的期間

- **WHEN** 開始、暫停、繼續到完成，再做一次後離開頁面
- **THEN** 只有計時中持有螢幕常亮，其餘時候都已放開
- **驗收**：`nextjs-pickball/components/warmup/WarmupTimer.test.tsx`，it 名稱「只有計時中保持螢幕常亮」

#### Scenario: 在手機上做完全部動作

- **WHEN** 以 320 與 375 寬開啟兩語系的頁面，按開始並經過全部動作的時間
- **THEN** 計時區被帶到導覽列下方，依序顯示每個動作後顯示完成；換動作與剩一秒時主要按鈕的位置都不變，沒有水平捲動
- **驗收**：`nextjs-pickball/tests/e2e/i18n/warmup.spec.ts`，test 名稱「跟著倒數做完全部動作，換動作時按鈕不移動」（E2E 驗收，合併前 gate）

### Requirement: 暖身頁的入口

練習菜單頁 SHALL 在說明之後提供一個前往 `/warmup` 的連結，點擊範圍高度至少 44px。工具總覽頁 SHALL 列出本頁。

#### Scenario: 練習菜單頁的入口

- **WHEN** 分別以 `zh-TW` 與 `en` 渲染練習菜單頁
- **THEN** 恰有一個 `href` 為 `/warmup` 的連結，名稱為該語系的 `warmup.entryLink`
- **驗收**：`nextjs-pickball/app/[locale]/warmup/page.test.tsx`，it 名稱「練習菜單頁有前往這一頁的連結」

#### Scenario: 工具總覽頁列出本頁

- **WHEN** 渲染工具總覽頁
- **THEN** 「學習與練習」分類在練習菜單之前列出本頁
- **驗收**：`nextjs-pickball/app/[locale]/tools/page.test.tsx`，it 名稱「依分類列出每一項工具的名稱、說明與連結」

#### Scenario: 由練習菜單頁到達

- **WHEN** 開啟 `/drills` 與 `/en/drills`，點擊該入口
- **THEN** 連結高度至少 44px，點擊後到達該語系的頁面
- **驗收**：`nextjs-pickball/tests/e2e/i18n/warmup.spec.ts`，test 名稱「練習菜單頁的入口夠大且能到達」（E2E 驗收，合併前 gate）
