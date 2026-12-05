# Specification: player-roster

## ADDED Requirements

### Requirement: 參賽者頁依語系呈現

參賽者頁（`nextjs-pickball/app/[locale]/matchmaker/players/page.tsx`）的下列文字 SHALL 取自翻譯檔（`players`、`matchmakerLabels`）：
- 頁面標題、參賽者人數、新增按鈕、資料損毀提示。
- 新增與編輯 Dialog 的標題與說明。
- `EmptyRoster`、`PlayerList`、`PlayerCard`、`ResetRosterDialog` 的文字與可及名稱。

`/en` 顯示英文，`/` 與變更前逐字相同。英文的參賽者人數與損毀筆數 MUST 以 ICU plural 處理單複數。刪除確認以 `{name}` 參數帶入姓名，SHALL NOT 以字串相加拼句。

#### Scenario: 英文語系下參賽者卡片

- **GIVEN** 測試語系為 `en`；一位暫停出場、性別為 `female`、強度 3.25 的參賽者
- **WHEN** 渲染 `PlayerCard`
- **THEN** 性別為 `matchmakerLabels.gender.female` 的英文值，強度字樣為英文且數字為 `3.25`；暫停出場標示、恢復出場、編輯、刪除按鈕皆為 `en.json` 的值；卡片文字除姓名外不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerCard.en.test.tsx`，it 名稱「英文語系下參賽者卡片的性別、強度與操作按鈕為英文」

#### Scenario: 英文語系下刪除確認對話框

- **GIVEN** 測試語系為 `en`；名單有一位名為 `Alex` 的參賽者
- **WHEN** 渲染 `PlayerList` 並點擊該參賽者的刪除按鈕
- **THEN** 對話框標題、以 `{ name: "Alex" }` 渲染的確認說明、取消與確定刪除按鈕皆為 `en.json` 的值，不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerList.en.test.tsx`，it 名稱「英文語系下刪除確認對話框為英文並帶入參賽者姓名」

#### Scenario: 英文參賽者頁

- **GIVEN** 前後端 dev server 皆已啟動；訪客的本機名單有 1 位英文姓名的參賽者
- **WHEN** 開啟 `/en/matchmaker/players`，再依序開啟新增參賽者 Dialog 與重置名單確認對話框
- **THEN** 頁面標題、以 `count` 為 1 渲染的人數（單數形）、新增按鈕、Dialog 標題與說明、重置對話框皆為 `en.json` 的值；頁面 `main` 與兩個對話框的文字不含中日韓字元
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-play.spec.ts`，test 名稱「英文參賽者頁的標題、人數、新增與重置對話框為英文」（E2E 驗收，合併前 gate）

#### Scenario: 英文空名單

- **GIVEN** 前後端 dev server 皆已啟動；訪客的本機名單為空
- **WHEN** 開啟 `/en/matchmaker/players`
- **THEN** 空白狀態的標題、說明與新增第一位參賽者按鈕為 `en.json` 的值，以 `count` 為 0 渲染的人數為英文
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-play.spec.ts`，test 名稱「英文參賽者頁的空名單狀態為英文」（E2E 驗收，合併前 gate）

#### Scenario: 英文參賽者頁在窄螢幕不溢出

- **GIVEN** 前後端 dev server 皆已啟動；訪客的本機名單有 2 位英文姓名的參賽者
- **WHEN** 以 320px 與 375px 寬開啟 `/en/matchmaker/players`，並開啟新增參賽者 Dialog
- **THEN** 兩種寬度下頁面都沒有水平捲動，也就是 `document.documentElement.scrollWidth` 不大於 `clientWidth`；參賽者卡片的按鈕與三顆快速帶入按鈕都沒有文字溢出
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-play.spec.ts`，test 名稱「英文參賽者頁在 320 與 375 寬度下不產生水平捲動且按鈕文字不溢出」（E2E 驗收，合併前 gate）

### Requirement: 參賽者表單依語系呈現

`PlayerForm` 的欄位標籤、placeholder、性別選項、驗證錯誤訊息、取消與送出按鈕，以及新增模式的分級表提示 SHALL 取自翻譯檔。分級表提示 MUST 以 `t.rich` 把連結與視覺隱藏的「另開分頁」嵌在同一則訊息內，SHALL NOT 拆成多段字串拼接。連結的 `href`、`target`、`rel` 與 `/en` 前綴行為不變。英文提示同樣 SHALL NOT 宣稱強度分數等同實力分級或任何外部等級制度。

#### Scenario: 英文語系下表單欄位與按鈕

- **GIVEN** 測試語系為 `en`
- **WHEN** 以新增模式渲染 `PlayerForm`，並展開性別選單
- **THEN** 姓名、性別、兩個漸層色、強度分數的標籤與可及名稱，姓名 placeholder，三個性別選項，取消與送出按鈕，皆為 `en.json` 的值；以編輯模式渲染時送出按鈕為「儲存變更」的英文值
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.en.test.tsx`，it 名稱「英文語系下表單欄位、性別選項與送出按鈕為英文」

#### Scenario: 英文語系下驗證錯誤訊息

- **GIVEN** 測試語系為 `en`
- **WHEN** 姓名留空送出；再填姓名、把強度改為 `9` 送出；再把強度改為非數字送出
- **THEN** 依序顯示 `players.form` 中姓名、強度範圍、強度非數字三則錯誤的英文值，不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.en.test.tsx`，it 名稱「英文語系下驗證錯誤訊息為英文」

#### Scenario: 英文語系下分級表提示與連結

- **GIVEN** 測試語系為 `en`
- **WHEN** 以新增模式渲染 `PlayerForm`
- **THEN** 提示段落的文字不含中日韓字元；其中有一個連結，可及名稱以 `en.json` 的分級表連結文字開頭並含「另開分頁」的英文值，`href` 為 `/#levels`、`target` 為 `_blank`、`rel` 含 `noopener`
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.en.test.tsx`，it 名稱「英文語系下新增模式的分級表提示與連結為英文且另開分頁」

#### Scenario: 中文表單與提示逐字不變

- **GIVEN** 測試語系為 `zh-TW`
- **WHEN** 執行既有的表單測試
- **THEN** 提示文案、連結可及名稱「實力分級表（另開分頁）」與快速帶入按鈕文字與變更前逐字相同
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「新增模式在強度分數下方提示參考實力分級表並另開分頁」「編輯模式不顯示實力分級表提示」「表單提供新手 1.00、初中階 3.00、半職業 5.00 三顆快速帶入按鈕」

#### Scenario: 英文參賽者頁的分級表連結帶語系前綴

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/en/matchmaker/players`，以 `en.json` 的值找到新增參賽者按鈕與 Dialog
- **THEN** Dialog 內可及名稱含分級表連結英文值的連結，`href` 符合 `^/en/?#levels$`，`target` 為 `_blank`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「英文語系的實力分級表連結帶 /en 前綴」（E2E 驗收，合併前 gate）

### Requirement: 英文快速帶入名稱與英文實力分級表一致

英文語系下，三顆快速帶入按鈕 SHALL 顯示「<英文級別名稱> <兩位小數分數>」，分數仍為 1.00、3.00、5.00。英文級別名稱 MUST 等於 `nextjs-pickball/data/guide/skillLevels.en.ts` 中同分數（`level` 為 `1.0`、`3.0`、`5.0`）那筆的 `name`。理由同「快速帶入強度分數」：主持人對照英文分級表時，同一分數不得有兩個名字。中文按鈕文字與變更前逐字相同，仍與 `skillLevels.ts` 綁定。

#### Scenario: 英文快速帶入名稱與英文分級表同分數的名稱一致

- **GIVEN** 測試語系為 `en`
- **WHEN** 渲染 `PlayerForm`，以 `/^(.*) (\d\.\d{2})$/` 拆解三顆快速帶入按鈕的文字
- **THEN** 三顆的分數依序為 `1.00`、`3.00`、`5.00`；每顆的名稱等於 `skillLevelsEn` 中 `level` 為該分數一位小數者的 `name`；文字不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.en.test.tsx`，it 名稱「英文語系下快速帶入的級別名稱與英文實力分級表同分數的分類名稱一致」

#### Scenario: 中文快速帶入名稱仍與中文分級表一致

- **GIVEN** 測試語系為 `zh-TW`
- **WHEN** 執行既有的快速帶入對照測試
- **THEN** 三顆按鈕的名稱與 `skillLevels` 同分數的 `name` 相同
- **驗收**：`nextjs-pickball/components/matchmaker/PlayerForm.test.tsx`，it 名稱「快速帶入的級別名稱與實力分級表同分數的分類名稱一致」
