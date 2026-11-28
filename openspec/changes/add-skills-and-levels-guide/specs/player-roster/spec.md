# Specification: player-roster

## MODIFIED Requirements

### Requirement: 快速帶入強度分數

新增與編輯參賽者的表單 SHALL 提供三顆快速帶入按鈕，級別與分數如下表。分數沿用 `prd.md` 4.1.3；級別名稱 SHALL 與首頁「實力分級參考（自評用）」（`pickleball-guide-page`「Part 03 技術與實力進階內容」）同分數的分類名稱一致——主持人點「實力分級表」連結（見「新增參賽者時提示參考實力分級表」）對照時，同一個分數不得在兩處叫不同名字。`prd.md` 為已歸檔的歷史紀錄，其 4.1.3 的舊名稱「中階／高階」不再適用，以本 Requirement 為準：

| 級別 | 分數 |
|---|---:|
| 新手 | 1.00 |
| 初中階 | 3.00 |
| 半職業 | 5.00 |

按鈕的可及名稱 MUST 同時包含級別名稱與該級別的分數（例如「初中階 3.00」），SHALL NOT 只顯示級別名稱 —— 主持人替一位不熟的球友估分時，需要看到級別實際換算成幾分才能判斷要不要改；只寫「初中階」等於要求使用者記住 `prd.md` 的對照表。

點擊任一按鈕後，系統 SHALL 將該級別分數以**小數點後兩位**的格式填入強度分數欄位（`3` MUST 顯示為 `3.00`）—— 該欄位的內容是使用者接下來要繼續編輯的文字，格式必須與「參賽者資料模型」對 `rating` 的兩位小數定義一致，否則使用者會誤以為快速分數與手填分數是兩種不同的東西。連續點擊不同級別時，後點者 MUST 覆蓋前一次填入的值。

快速帶入 MUST 只是輸入捷徑，SHALL NOT 取代或限縮手動輸入：填入後使用者 SHALL 仍可將欄位改為 1.00～8.00 範圍內、小數點後兩位的任意值，該值 MUST 沿用「參賽者資料模型」既有的 `rating` 驗證規則（超出範圍時驗證失敗，SHALL NOT 靜默夾值）。三個級別 SHALL NOT 構成可選分數的封閉清單。

快速帶入按鈕 MUST 宣告為 `type="button"`，SHALL NOT 觸發表單送出 —— HTML 表單內的按鈕預設型別是 `submit`，一旦漏標，使用者點下「初中階 3.00」會直接送出一張尚未填妥姓名的表單並看到驗證錯誤，快速帶入反而成為障礙。

三組級別與分數 MUST 定義為**單一常數**並由其渲染出全部按鈕（實作為 `PlayerForm.tsx` 的 `RATING_PRESETS`），SHALL NOT 在 JSX 內逐顆寫死 —— 逐顆寫死會讓「調整某級別的分數」變成三處各改一次，且按鈕標籤與實際填入值可能各自漂移（標籤寫「初中階 3.00」卻填入 `3.5` 不會有任何機制擋下）。

實作位於 `nextjs-pickball/components/matchmaker/PlayerForm.tsx`。

#### Scenario: 三個級別的快速帶入按鈕齊備

- **WHEN** 開啟新增參賽者表單
- **THEN** 強度分數欄位旁出現三顆按鈕，可及名稱分別為「新手 1.00」、「初中階 3.00」、「半職業 5.00」
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「表單提供新手 1.00、初中階 3.00、半職業 5.00 三顆快速帶入按鈕」

#### Scenario: 點擊快速帶入按鈕填入該級別分數

- **WHEN** 點擊「初中階 3.00」
- **THEN** 強度分數欄位的值為 `"3.00"`
- **AND** 接著點擊「半職業 5.00」後為 `"5.00"`、點擊「新手 1.00」後為 `"1.00"`，後點擊者覆蓋前一次的值
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「點擊快速帶入按鈕後強度分數欄位填入該級別的兩位小數分數」

#### Scenario: 快速帶入後仍可手動輸入任意合法分數

- **GIVEN** 已點擊「新手 1.00」使欄位為 `"1.00"`
- **WHEN** 將欄位改為 `4.25` 並送出表單
- **THEN** 送出的 `rating` 為 `4.25`，SHALL NOT 被改回 `1.00`，也 SHALL NOT 被限制為三個級別之一
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「快速帶入後仍可手動改為 1.00～8.00 範圍內的兩位小數分數並送出」

#### Scenario: 快速帶入按鈕不觸發表單送出

- **GIVEN** 姓名欄位仍為空白
- **WHEN** 點擊「半職業 5.00」
- **THEN** 表單未被送出（送出處理常式未被呼叫）
- **AND** 畫面 SHALL NOT 出現任何驗證錯誤訊息
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「快速帶入按鈕不會觸發表單送出」

#### Scenario: 快速帶入後手動改為超出範圍的分數時驗證失敗

- **GIVEN** 已填入姓名，並點擊「半職業 5.00」使欄位為 `"5.00"`
- **WHEN** 將欄位改為 `8.01` 並送出表單
- **THEN** 表單未被送出（送出處理常式未被呼叫），且畫面出現錯誤提示區塊
- **AND** 強度分數欄位的值仍為 `"8.01"`，SHALL NOT 被夾回 `8.00`，也 SHALL NOT 被改回 `5.00`
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「快速帶入後手動改為超出範圍的分數時驗證失敗且不夾值」

#### Scenario: 編輯模式同樣提供快速帶入按鈕

- **WHEN** 以強度為 `4.37` 的既有參賽者開啟編輯參賽者表單
- **THEN** 強度分數欄位預填為 `"4.37"`，旁邊同樣出現可及名稱為「新手 1.00」、「初中階 3.00」、「半職業 5.00」的三顆按鈕
- **AND** 點擊「初中階 3.00」後欄位的值為 `"3.00"`，覆蓋原本的 `"4.37"`
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「編輯模式同樣提供三顆快速帶入按鈕並可覆蓋既有分數」

#### Scenario: 於名單頁以快速分數新增參賽者

- **GIVEN** 於 `/matchmaker/players` 開啟新增參賽者 Dialog 並填入姓名
- **WHEN** 點擊「初中階 3.00」後送出
- **THEN** 名單卡片顯示該參賽者的強度為 `3.00`
- **驗收**：`nextjs-pickball/tests/e2e/specs/player-roster.spec.ts`，test 名稱「以快速分數新增的參賽者，卡片顯示對應強度」

#### Scenario: 快速帶入的級別名稱與實力分級表一致

- **WHEN** 開啟新增參賽者表單，讀取三顆快速帶入按鈕的可及名稱
- **THEN** 每顆按鈕的級別名稱，等於 `nextjs-pickball/data/guide/skillLevels.ts` 中級別與該按鈕分數相同（`1.00` 對 `1.0`、`3.00` 對 `3.0`、`5.00` 對 `5.0`）那一級的分類名稱
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「快速帶入的級別名稱與實力分級表同分數的分類名稱一致」

## ADDED Requirements

### Requirement: 新增參賽者時提示參考實力分級表

新增參賽者表單（`PlayerForm` 的 `mode` 為 `"add"`）SHALL 在強度分數欄的快速帶入按鈕下方顯示一行提示，文案固定為：

「第一次不知道填多少？可參考實力分級表估個起點，之後會依比賽勝負自動調整」

其中「實力分級表」SHALL 為連到 `/#levels`（首頁 `pickleball-guide-page` 的實力分級段落）的連結，並 SHALL 以新分頁開啟（`target="_blank"`，`rel` 含 `noopener`）—— 表單位於 Dialog 內，在原分頁跳轉會使填到一半的姓名、顏色與分數全部遺失。連結的可及名稱 SHALL 包含「實力分級表」，並 SHALL 以視覺隱藏文字告知會另開分頁。

編輯參賽者表單（`mode` 為 `"edit"`）SHALL NOT 顯示此提示 —— 既有參賽者的分數已由比賽結果校正，再引導主持人對照分級表重填，會覆蓋掉系統累積的相對排序。

提示文案 SHALL NOT 宣稱強度分數等同實力分級表的級別或任何外部等級制度（如 DUPR）：`match-rating` 規定強度分數只保證群體內的相對排序與差距、上層 UI SHALL NOT 將其標示為對外通用的技術等級，因此本提示只能把分級表定位為「估初始值的參考」。

實作位於 `nextjs-pickball/components/matchmaker/PlayerForm.tsx`。

#### Scenario: 新增模式顯示提示與另開分頁的分級表連結

- **WHEN** 開啟新增參賽者表單
- **THEN** 畫面顯示文案「第一次不知道填多少？可參考實力分級表估個起點，之後會依比賽勝負自動調整」
- **AND** 存在可及名稱包含「實力分級表」的連結，其 `href` 為 `/#levels`、`target` 為 `_blank`、`rel` 含 `noopener`
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「新增模式在強度分數下方提示參考實力分級表並另開分頁」

#### Scenario: 編輯模式不顯示分級表提示

- **WHEN** 以既有參賽者開啟編輯參賽者表單
- **THEN** 畫面不含「實力分級表」連結，也不含「第一次不知道填多少？」文案
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「編輯模式不顯示實力分級表提示」

#### Scenario: 由名單頁點連結於新分頁抵達首頁實力分級段落

- **GIVEN** 於 `/matchmaker/players` 開啟新增參賽者 Dialog 並已填入姓名
- **WHEN** 點擊「實力分級表」連結
- **THEN** 開啟新分頁，網址路徑為 `/`、hash 為 `#levels`，且新分頁中可見標題「實力分級參考（自評用）」
- **AND** 原分頁的 Dialog 仍開啟，姓名欄位保留原輸入值
- **驗收**：`nextjs-pickball/tests/e2e/specs/player-roster.spec.ts`，test 名稱「新增參賽者時點實力分級表連結，於新分頁開啟首頁分級段落且表單保留」
