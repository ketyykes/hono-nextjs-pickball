# Specification: data-transfer

## ADDED Requirements

### Requirement: 英文語系的資料工具頁

英文語系下，資料頁的標題與說明、`JsonBackupSection`、`HistoryCsvSection`、`RosterCsvImportSection`、`LocalDataImportSection`、`ClearLocalDataSection`、`ClearLocalDataDialog` 與參賽者頁的 `LocalImportNotice` SHALL 以 `matchmakerData` namespace 呈現英文，除使用者資料外的可見文字 SHALL NOT 含中日韓字元；中文語系文案與本 change 前逐字相同，版面、`role`、`data-testid` 不變。
備份還原、名單寫入與名單 CSV 缺少標題欄的失敗 SHALL 經 `describeError` 依錯誤碼呈現，元件 SHALL NOT 直接顯示核心 `message`。
主 spec 所稱 `REMOTE_TRANSFER_MESSAGES.*`、`LOCAL_IMPORT_MESSAGES.*` 即對應 key 的 `zh-TW` 值（常數見 `tests/zh-text/`）。

#### Scenario: 英文語系的資料頁標題與各區塊標題

- **GIVEN** 測試語系設為 `en`，訪客（本機模式）
- **WHEN** 渲染資料頁
- **THEN** `h1` 為「Data import & export」；四個區塊標題依序為「Full JSON backup」「Match history CSV export」「Player roster CSV import」「Clear data on this device」（匯入本機資料到雲端的區塊在本機模式不渲染）；`main` 內文字不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/matchmaker/data/page.en.test.tsx`，it 名稱「英文語系的資料頁標題、說明與各區塊標題為英文」

#### Scenario: 英文語系還原不合法的 JSON 備份

- **GIVEN** 測試語系設為 `en`，訪客（本機模式）
- **WHEN** 在 `JsonBackupSection` 選擇內容為 `{` 的檔案
- **THEN** `role="alert"` 的文字等於 `messages/en.json` 的 `errors.transfer.invalidJson`
- **驗收**：`nextjs-pickball/components/matchmaker/JsonBackupSection.en.test.tsx`，it 名稱「英文語系還原不合法的 JSON 備份時依錯誤碼顯示英文錯誤」

#### Scenario: 英文語系的雲端附加確認依筆數使用單複數

- **GIVEN** 測試語系設為 `en`，已登入、雲端已有資料；備份含 1 位參賽者與 2 筆歷史，其中 1 位會新增
- **WHEN** 選擇該備份檔
- **THEN** 附加確認含 `matchmakerData` 以 `{ players: 1, history: 2 }` 渲染的英文（單數 player、複數 records），附加與取消按鈕為「Append to cloud」「Cancel」，確認區塊不含中日韓字元
- **驗收**：`nextjs-pickball/components/matchmaker/JsonBackupSection.en.test.tsx`，it 名稱「英文語系的雲端附加確認依筆數使用單複數且按鈕為英文」（regression guard）

#### Scenario: 英文語系的本機資料匯入區塊、參賽者頁提示與清除確認

- **GIVEN** 測試語系設為 `en`
- **WHEN** 依序渲染已登入且本機有資料的 `LocalDataImportSection`、`LocalImportNotice`，以及打開確認對話框的 `ClearLocalDataSection`
- **THEN** 三者的可見文字等於 `messages/en.json` 對應值且不含中日韓字元；對話框按鈕為「Cancel」「Clear」
- **驗收**：`nextjs-pickball/components/matchmaker/LocalDataImportSection.en.test.tsx`、`LocalImportNotice.en.test.tsx`、`ClearLocalDataSection.en.test.tsx`，it 名稱依序為「英文語系的本機資料匯入區塊為英文」「英文語系的參賽者頁匯入提示為英文」「英文語系的清除本機資料區塊與確認對話框為英文」

#### Scenario: 英文語系在 JavaScript 載入前的資料頁

- **GIVEN** 前後端 dev server 皆已啟動，停用 JavaScript
- **WHEN** 開啟 `/en/matchmaker/data`
- **THEN** `h1` 為「Data import & export」，可見「Full JSON backup」區塊標題，`main` 的文字不含中日韓字元
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-data.spec.ts`，test 名稱「英文語系的歷史頁、統計頁與資料頁在 JavaScript 載入前即為英文且不含對戰時間」（E2E 驗收，合併前 gate）

### Requirement: 匯入匯出結果以翻譯 key 回傳

`lib/matchmaker/remote-transfer.ts`、`components/matchmaker/local-import-view.ts` 與 `lib/matchmaker/roster-csv.ts` 的使用者文案 SHALL 以 `MessageDescriptor`（`i18n/message-descriptor.ts`，`{ key, params }`，key 屬 `matchmakerData`）回傳，由元件翻譯；SHALL NOT 回傳文案字串，也 SHALL NOT 匯入 next-intl。
`parseBackup`、`writeBackup`、`writeRosterPlayers` 的失敗結果 SHALL 在既有 `ok`、`message` 之外新增 `errorCode`（`TRANSFER_ERROR_CODE`），`message` 逐字不變。
筆數 SHALL 以 ICU 參數傳遞，英文單複數由 `plural` 處理；`zh-TW` 渲染結果 MUST 與本 change 前的字串逐字相同。

#### Scenario: 雲端與本機匯入結果回傳翻譯 key

- **WHEN** 以 `imported`（3 位、5 筆、1 個回合、0 個場次計分板）、`unauthorized`、`too-large` 呼叫 `describeImportOutcome`，並以 401 呼叫 `importRemoteRoster`
- **THEN** 回傳的 `text`／`message` 皆為 key 屬 `matchmakerData` 的描述物件，`imported` 的 `params` 含 `players: 3`、`history: 5`；以英文翻譯渲染時 `history` 為複數「records」
- **驗收**：`nextjs-pickball/components/matchmaker/local-import-view.descriptors.test.ts`，it 名稱「匯入結果與雲端失敗回傳 matchmakerData 的翻譯 key 與筆數參數」

#### Scenario: 中文語系渲染結果與搬移前逐字相同

- **WHEN** 執行既有的 `local-import-view.test.ts`、`remote-transfer.test.ts`、`JsonBackupSection.test.tsx`、`LocalDataImportSection.test.tsx`、`HistoryCsvSection.test.tsx`（比對值改由 `tests/zh-text/` 提供）
- **THEN** 全部通過，it 名稱與斷言不變
- **驗收**：上列既有測試檔（regression guard）

#### Scenario: 備份與寫入失敗帶 transfer 錯誤碼

- **WHEN** 以 `{` 呼叫 `parseBackup`、以版本 2 的備份呼叫 `parseBackup`，並在 `localStorage.setItem` 拋出 quota 例外時呼叫 `writeBackup`
- **THEN** 三者的 `errorCode` 依序為 `transfer.invalidJson`、`transfer.unsupportedVersion`、`transfer.quotaExceeded`，`message` 與 `TRANSFER_MESSAGES` 對應值逐字相同
- **驗收**：`nextjs-pickball/lib/matchmaker/backup-error-codes.test.ts`，it 名稱「備份解析與寫入的失敗結果帶對應的 transfer 錯誤碼且訊息不變」

### Requirement: 歷史 CSV 依匯出當下的語系輸出

`historyToCsv(entries, { locale, timeZone? })` 與 `buildRemoteHistoryCsv(userId, locale)` 的 `locale` SHALL 為必填，元件 SHALL 傳入目前語系。標題列、「對戰方式」「雙打組成」「勝方」儲存格、多值分隔符與比分分隔符取自 `lib/matchmaker/csv-vocabulary.ts` 的該語系詞彙；`zh-TW` 的輸出與本 change 前逐字相同（主 spec「歷史賽果的 CSV 匯出」所列中文標題與「平手」即 `zh-TW` 的值）。
`en` 標題列 MUST 逐字為 `Date,Time,Format,Doubles type,Court,Team 1 players,Team 2 players,Score,Winner,Rating before,Rating after`，比分分隔符為 en dash `–`（U+2013，例：`11–7`；`zh-TW` 維持全形「：」），詞彙不含中日韓字元；日期、時間與 BOM 兩語系相同。

#### Scenario: 英文語系的標題列與儲存格

- **GIVEN** 一筆雙打（混雙）歷史，第一隊獲勝，每隊兩位球員；另一筆平局
- **WHEN** 以 `{ locale: "en", timeZone: "Asia/Taipei" }` 呼叫 `historyToCsv`
- **THEN** 第一列（去 BOM）逐字為上述英文標題；第一筆的對戰方式、雙打組成、勝方依序為「Doubles」「Mixed doubles」「Team 1」，同隊球員以「; 」連接；平局的勝方為「Draw」；比分欄為 `11–7` 形式（en dash U+2013）
- **驗收**：`nextjs-pickball/lib/matchmaker/history-csv.locale.test.ts`，it 名稱「英文語系匯出的標題列與對戰方式、雙打組成、勝方欄為英文」

#### Scenario: 元件以目前語系匯出

- **GIVEN** 測試語系設為 `en`；先以訪客、再以已登入渲染 `HistoryCsvSection`
- **WHEN** 各按一次「Export CSV」
- **THEN** 訪客下載的 CSV 第一列為英文標題；已登入時 `buildRemoteHistoryCsv` 以（目前帳號, `"en"`）呼叫
- **驗收**：`nextjs-pickball/components/matchmaker/HistoryCsvSection.en.test.tsx`，it 名稱「英文語系的歷史 CSV 匯出以目前語系產生標題列」

#### Scenario: 英文語系下載的 CSV

- **GIVEN** 前後端 dev server 皆已啟動，訪客，本機有一筆歷史
- **WHEN** 在 `/en/matchmaker/data` 按「Export CSV」
- **THEN** 下載檔第一列（去 BOM）逐字為英文標題，整份檔案除使用者資料外不含中日韓字元
- **驗收**：`nextjs-pickball/tests/e2e/i18n/matchmaker-data.spec.ts`，test 名稱「英文語系匯出英文標題的歷史 CSV，且可匯入中文標題的名單 CSV」（E2E 驗收，合併前 gate）

### Requirement: 名單 CSV 匯入同時接受中英標題

`parseRosterCsv` 比對標題時 SHALL 在 trim 並轉小寫後同時接受 `zh-TW` 與 `en` 詞彙的欄名（`en` 為 `Name`、`Gender`、`Rating`、`Color start`、`Color end`），兩套可混用，結果與介面語系無關；性別寫法沿用主 spec 的中英對照。
逐列錯誤的 `column` SHALL 為檔案中實際的標題文字，`reason` 為翻譯 key；主 spec 中 `parseRosterCsv` 所稱「繁體中文原因」指 `reason` 以 `zh-TW` 渲染的結果。缺少必填標題欄時，失敗結果 SHALL 帶 `errorCode: "transfer.missingRosterCsvHeaders"` 與語言中立的 `missingFields`，元件以目前語系的欄名組成 `headers` 參數；`zh-TW` 顯示結果與核心 `message` 逐字相同。

#### Scenario: 英文與混用標題皆可解析

- **WHEN** 分別解析標題為 `Name,Gender,Rating` 與 ` name ,性別,RATING,Color start,顏色終點` 的 CSV，各含一筆合法資料
- **THEN** 兩者皆回傳 1 筆可新增的列、0 筆錯誤，欄位值對應正確
- **驗收**：`nextjs-pickball/lib/matchmaker/roster-csv.locale.test.ts`，it 名稱「英文標題與中英混用的標題皆可解析且忽略大小寫與前後空白」

#### Scenario: 錯誤原因為翻譯 key 且缺欄位帶錯誤碼

- **WHEN** 解析英文標題、第 2 列性別為 `cat` 的 CSV；再解析缺少 `Rating` 欄的英文標題 CSV
- **THEN** 第一個的錯誤為 `{ row: 2, column: "Gender", reason: { key: "rosterCsv.reasonGender" } }`；第二個 `ok` 為 false、`errorCode` 為 `transfer.missingRosterCsvHeaders`、`missingFields` 為 `["rating"]`
- **驗收**：`nextjs-pickball/lib/matchmaker/roster-csv.locale.test.ts`，it 名稱「逐列錯誤原因為翻譯 key，缺少必填欄時帶錯誤碼與語言中立的欄位清單」

#### Scenario: 英文介面匯入中文標題的名單並顯示英文錯誤

- **GIVEN** 測試語系設為 `en`，訪客
- **WHEN** 在 `RosterCsvImportSection` 選擇中文標題、2 筆合法與 1 筆性別錯誤的 CSV；再選擇缺少「強度分數」欄的檔案
- **THEN** 預覽顯示 2 位可新增（複數）與「Row 4 · 性別: 」開頭的英文原因；第二次的 `role="alert"` 等於 `errors.transfer.missingRosterCsvHeaders` 以 `headers: "Rating"` 渲染的英文
- **驗收**：`nextjs-pickball/components/matchmaker/RosterCsvImportSection.en.test.tsx`，it 名稱「英文語系可匯入中文標題的名單 CSV 並以英文顯示預覽與錯誤」

#### Scenario: 中文介面缺少標題欄的訊息與核心訊息相同

- **GIVEN** 測試語系為 `zh-TW`，訪客
- **WHEN** 選擇缺少「性別」與「強度分數」兩欄的 CSV
- **THEN** `role="alert"` 的文字等於 `TRANSFER_MESSAGES.missingRosterCsvHeaders(["性別", "強度分數"])`
- **驗收**：`nextjs-pickball/components/matchmaker/RosterCsvImportSection.en.test.tsx`，it 名稱「中文語系缺少標題欄時的訊息與核心訊息逐字相同」
