# Test Plan: i18n-matchmaker-data

> RED 階段的承諾文件：只寫「測什麼、預期結果、為何先寫」，不寫實作。
> 測試名稱欄為 vitest／Playwright 的 it／test 名稱（繁體中文，與 delta spec 的「驗收」一致）。
> **E2E 只寫、只做 `playwright test --list` 載入檢查，不執行**；執行集中在合併前由 coordinator 跑的全瀏覽器 gate，標「E2E 驗收（合併前 gate）」，不得宣稱看過紅燈。
> 真紅燈只來自單元測試。若某列在實作前執行就綠燈，誠實改標 regression guard，不得改斷言偽造紅燈。
> 英文期望值一律取自 `messages/en.json`（以 JSON 匯入）或 delta spec 寫明的字面量；`*.en.test.tsx` 以 `setTestLocale("en")` 切語系，替身 `onError` 會讓缺 key 或缺 ICU 參數直接拋錯。

單檔指令（`--run` 前不可加 `--`）：
- 前端：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <路徑>`
- 核心：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/packages/pickball-core test --run test/<路徑>`

## data-transfer

### Requirement: 英文語系的資料工具頁

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系的資料頁標題、說明與各區塊標題為英文 | 英文語系的資料頁標題與各區塊標題 | `en`、訪客 ready（`useSession` 替身）→ `await MatchmakerDataPage({ params: Promise.resolve({ locale: "en" }) })` 渲染後 `h1` 為「Data import & export」；`h2` 依序為「Full JSON backup」「Match history CSV export」「Player roster CSV import」「Clear data on this device」；`main` 的 `textContent` 不符合 `CJK_PATTERN` → 實作前為中文即紅 | golden path：資料頁整頁的英文入口 | unit |
| 英文語系還原不合法的 JSON 備份時依錯誤碼顯示英文錯誤 | 英文語系還原不合法的 JSON 備份 | `en`、訪客 → 在 `json-backup-import-input` 上傳內容 `{` 的檔案 → `role="alert"` 文字等於 `en.errors.transfer.invalidJson` → 實作前顯示核心中文 `message` 即紅 | golden path：`transfer.*` 前端接線（runbook L3 交接） | unit |
| 英文語系的雲端附加確認依筆數使用單複數且按鈕為英文 | 英文語系的雲端附加確認依筆數使用單複數 | `en`、已登入、雲端非空；fetch 替身照既有 `JsonBackupSection.test.tsx` 的寫法 → 上傳 1 位參賽者＋2 筆歷史的備份 → `json-backup-append-confirm` 含以 `createTranslator({ locale: "en", messages: en, namespace: "matchmakerData" })` 渲染 `appendPreview`（`players: 1, history: 2`）的結果（含 `1 player`、`2 match records`），按鈕名稱「Append to cloud」「Cancel」，確認區塊不含中日韓字元 → **regression guard**（RED 當下即綠：tasks 5.2 先讓 `JsonBackupSection` 翻譯 descriptor，附加確認全由 descriptor 驅動，「實作前紅」因 tasks 排序不可能成立；見 tasks D 組紀錄） | edge case：單複數與 ICU 參數 | unit |
| regression guard：英文語系的雲端 JSON 匯出在後端失敗時顯示英文訊息 | 英文語系的資料工具頁（雲端 JSON 匯出失敗） | `en`、已登入 `user-a`，fetch 替身一律回 500 → 按「Export JSON」→ `role="alert"` 等於 `en.matchmakerData.transfer.backupFetchFailed`、不含中日韓字元，`refresh` 未被呼叫 → 行為已實作，加入即綠：**regression guard**（verify 第 1 輪補；mutation：元件改顯示 `historyCsvFetchFailed` 即紅） | regression guard：雲端匯出失敗原本只有中文守門 | unit |
| 英文語系的本機資料匯入區塊為英文 | 英文語系的本機資料匯入區塊、參賽者頁提示與清除確認 | `en`、已登入、本機有資料 → `LocalDataImportSection` 的 `h2`、說明、摘要（`plural`）、按鈕文字等於 `en.matchmakerData` 對應值且不含中日韓字元 → 實作前紅 | golden path | unit |
| 英文語系的參賽者頁匯入提示為英文 | 同上 | `en`、雲端名單為空且本機有資料（替身同既有測試）→ `LocalImportNotice` 的說明與連結文字為英文；連結 `href` 仍指向 `LOCAL_IMPORT_HREF` → 實作前紅 | golden path：提示在參賽者頁 | unit |
| 英文語系的清除本機資料區塊與確認對話框為英文 | 同上 | `en` → 渲染 `ClearLocalDataSection`，按「Clear data on this device」→ 對話框標題、說明、按鈕「Cancel」「Clear」為英文且不含中日韓字元 → 實作前紅 | golden path | unit |
| 英文語系的歷史頁、統計頁與資料頁在 JavaScript 載入前即為英文且不含對戰時間 | 英文語系在 JavaScript 載入前的資料頁 | 停用 JS 開 `/en/matchmaker/data` → `h1` 為 `en.matchmakerData.title`，可見 `en.matchmakerData` 的 JSON 區塊標題，`main` 的 `innerText` 不含中日韓字元；同 test 另開 `/en/matchmaker/history`、`/en/matchmaker/stats`（見 match-history、player-stats） | E2E 驗收（合併前 gate）：SSR 是否已送出新 namespace 只有 E2E 驗得到 | e2e |

### Requirement: 匯入匯出結果以翻譯 key 回傳

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 匯入結果與雲端失敗回傳 matchmakerData 的翻譯 key 與筆數參數 | 雲端與本機匯入結果回傳翻譯 key | `describeImportOutcome({ kind: "imported", imported: { players: 3, history: 5, round: true, slots: 0, scoreboardCurrent: "none" } })` 的 `text` 為物件、`key` 為 `zhTW.matchmakerData` 底下存在的路徑、`params` 含 `players: 3`、`history: 5`；`unauthorized`、`too-large` 的 `text.key` 各為對應 key；`importRemoteRoster` 在 fetch 回 401 時 `message.key` 為雲端未授權的 key；以 `createTranslator`（en）渲染 imported 時含「5 match records」→ 實作前回傳字串即紅 | golden path：L2 範式套到資料頁 | unit |
| （既有）`local-import-view.test.ts`、`remote-transfer.test.ts`、`JsonBackupSection.test.tsx`、`LocalDataImportSection.test.tsx`、`HistoryCsvSection.test.tsx` 全部 it | 中文語系渲染結果與搬移前逐字相同 | 只改 design「既有測試檔變動清單」第 5～9 項後全綠；比對值來自 `tests/zh-text/`（以 `createTranslator` 讀 zh-TW.json）→ 搬移後仍綠：**regression guard** | regression guard：中文逐字不變 | unit |
| 備份解析與寫入的失敗結果帶對應的 transfer 錯誤碼且訊息不變 | 備份與寫入失敗帶 transfer 錯誤碼 | `parseBackup("{")` → `errorCode` 為 `transfer.invalidJson`、`message` 等於 `TRANSFER_MESSAGES.invalidJson`；版本 2 → `transfer.unsupportedVersion`；players 含不合法項 → `transfer.invalidStructure`；`setItem` 拋 `QuotaExceededError` 時 `writeBackup` → `transfer.quotaExceeded`；`localStorage` getter 拋錯時 `writeRosterPlayers` → `transfer.localStorageUnavailable` → 實作前 `errorCode` 為 `undefined` 即紅 | golden path：`describeError` 的前提 | unit |
| （既有）`backup.test.ts` 第 342、358、380 行、`transfer-storage.test.ts` 5 處期望值 | 同上 | 依變動清單第 12、13 項加 `errorCode` 後，在實作前執行為紅、實作後綠（與上一列同一個 GREEN） | 既有斷言隨 Decision 4 調整（coordinator 已核可） | unit |

### Requirement: 歷史 CSV 依匯出當下的語系輸出

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系匯出的標題列與對戰方式、雙打組成、勝方欄為英文 | 英文語系的標題列與儲存格 | `historyToCsv([混雙雙打第一隊勝, 平局], { locale: "en", timeZone: "Asia/Taipei" })` 以 `parseCsv` 讀回：第一列逐字為 11 個英文標題；第一筆的 Format／Doubles type／Winner 為「Doubles」「Mixed doubles」「Team 1」，Team 1 players 為「A; B」；平局 Winner 為「Draw」；Score 為「11–7」（en dash U+2013）；整份輸出除球員姓名外不符合 `CJK_PATTERN`；日期時間欄與 `zh-TW` 輸出相同 → 實作前 `locale` 選項不存在、輸出中文即紅 | golden path：D4 匯出 | unit |
| （既有）`history-csv.test.ts` 全部 it | 同上（`zh-TW`） | `historyToCsv` 改由 `tests/zh-text/history-csv` 匯入後全綠 → **regression guard** | 中文輸出逐字不變 | unit |
| 英文語系的歷史 CSV 匯出以目前語系產生標題列 | 元件以目前語系匯出 | `en`、訪客、本機一筆歷史 → 按「Export CSV」→ `downloadTextFile` 替身收到的 CSV 第一列為英文標題；改為已登入 `user-a` → `buildRemoteHistoryCsv` 以 `("user-a", "en")` 呼叫 → 實作前紅 | golden path：元件傳語系 | unit |
| 英文語系匯出英文標題的歷史 CSV，且可匯入中文標題的名單 CSV | 英文語系下載的 CSV | 訪客、`addInitScript` 寫入一筆歷史 → `/en/matchmaker/data` 按「Export CSV」→ 下載檔去 BOM 後第一列等於 delta 的英文標題字面量，比分欄依 fixture 為 `11–7`、`11–9`（en dash）且不符合 `/\d+:\d+/`，整份檔案（球員用英文姓名）不含中日韓字元；接著上傳中文標題（`@/tests/zh-text/csv-vocabulary`）的 2 列名單 CSV → 預覽可新增 2 位、按「Confirm import」後 `/en/matchmaker/players` 可見兩位 | E2E 驗收（合併前 gate） | e2e |

> 「日後若讀取歷史 CSV，比分欄 MUST 同時接受「：」與「:」」：目前沒有任何讀取歷史 CSV 的程式碼，無可測行為；以 `csv-vocabulary.ts` 檔頭註解記錄（tasks 3.2），新增匯入功能的 change 須為此補測試。

### Requirement: 名單 CSV 匯入同時接受中英標題

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文標題與中英混用的標題皆可解析且忽略大小寫與前後空白 | 英文與混用標題皆可解析 | 正式 `parseRosterCsv`：`Name,Gender,Rating\nAmy,F,4.5` → `ok`、`rows` 為 `[{ name: "Amy", gender: "female", rating: 4.5 }]`、`errors` 空；` name ,性別,RATING,Color start,顏色終點\nBob,男,3,#112233,#445566` → 1 列且顏色帶入 → 實作前英文標題被判為缺欄即紅 | golden path：D4 匯入 | unit |
| 逐列錯誤原因為翻譯 key，缺少必填欄時帶錯誤碼與語言中立的欄位清單 | 錯誤原因為翻譯 key 且缺欄位帶錯誤碼 | `Name,Gender,Rating\nAmy,cat,4` → `errors` `toEqual` `[{ row: 2, column: "Gender", reason: { key: "rosterCsv.reasonGender" } }]`；`Name,Gender\nAmy,F` → `ok: false`、`errorCode: "transfer.missingRosterCsvHeaders"`、`missingFields: ["rating"]`、`message` 等於 `TRANSFER_MESSAGES.missingRosterCsvHeaders(["強度分數"])`；強度 9 → `reason` 為 `{ key: "rosterCsv.reasonRatingRange", params: { min: "1.00", max: "8.00" } }` → 實作前紅 | edge case：descriptor 形狀與錯誤碼 | unit |
| （既有）`roster-csv.test.ts` 全部 it | 同上（`zh-TW`） | import 改為 `tests/zh-text/roster-csv` 後全綠 → **regression guard** | 中文原因逐字不變 | unit |
| 英文語系可匯入中文標題的名單 CSV 並以英文顯示預覽與錯誤 | 英文介面匯入中文標題的名單並顯示英文錯誤 | `en`、訪客 → 上傳中文標題、第 2、3 列合法、第 4 列性別 `貓` → 預覽含 `en.matchmakerData` 以 `count: 2` 渲染的可新增文字（複數）與以 `Row 4 · 性別: ` 開頭、後接 `en` 性別原因的列；再上傳缺「強度分數」欄的檔 → `role="alert"` 等於 `createTranslator(en, "errors")("transfer.missingRosterCsvHeaders", { headers: "Rating" })` → 實作前紅 | golden path：英文介面＋中文檔＋錯誤碼接線 | unit |
| 中文語系缺少標題欄時的訊息與核心訊息逐字相同 | 中文介面缺少標題欄的訊息與核心訊息相同 | `zh-TW`、訪客 → 上傳缺「性別」「強度分數」兩欄的檔 → `role="alert"` 等於 `TRANSFER_MESSAGES.missingRosterCsvHeaders(["性別", "強度分數"])` → 現行即顯示核心 `message`，實作前即綠：**regression guard**（防止前端組 `headers` 時順序或分隔符與核心不同） | regression guard | unit |
| （核心既有）`transfer-error-codes.test.ts`、前端 `core-error-messages.test.ts` | （核心 refactor） | `TRANSFER_MESSAGES.missingRosterCsvHeaders` 改用參數函式後仍綠 → **regression guard**（REFACTOR 步驟的守門） | refactor 守門 | unit |

## match-history

### Requirement: 英文語系的歷史頁

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系的歷史紀錄卡顯示英文場地、對戰方式、隊名、勝方與日期 | 英文語系的歷史紀錄卡 | `en` → 渲染第 2 場地混雙第一隊勝的紀錄：可見「Court 2」「Doubles」「Mixed doubles」「Team 1」「Team 2」「Win」與以「Match ID: 」開頭的文字；平局紀錄兩隊各有「Draw」；`<time>` 文字等於 `new Intl.DateTimeFormat("en", 同選項).format(new Date(playedAt))`；卡片文字去除球員姓名後不含中日韓字元 → 實作前紅 | golden path | unit |
| 中文語系的對戰時間仍為 YYYY/MM/DD HH:mm | 中文語系的對戰時間格式不變 | `zh-TW` → 以裝置時區 `2026-03-04T05:06` 建立的 `playedAt` → `<time>` 文字逐字為「2026/03/04 05:06」、場地為「第 1 場地」→ 實作前即綠：**regression guard**（防止換成 `Intl` 後格式漂移） | regression guard：E2E 同步點依賴此格式 | unit |
| 英文語系的區間篩選、空狀態與損毀提示為英文 | 英文語系的區間篩選、空狀態與損毀提示 | `en`、`localStorage` 歷史含 1 筆損毀且今日無紀錄 → 渲染 `HistoryView` 並等 hydration：radio 文字依序為「Today」「This week」「This month」「Last month」「Earlier」，`radiogroup` 名稱為「History period」；空狀態等於 `en.matchmakerHistory` 今日文案；`role="alert"` 等於以 `count: 1` 渲染的英文（單數）→ 實作前紅 | golden path＋單複數 | unit |
| 英文語系的歷史頁標題與說明為英文 | 英文語系的歷史頁標題 | `en` → `await MatchmakerHistoryPage({ params: Promise.resolve({ locale: "en" }) })`（`HistoryModeSwitch` 以替身取代）→ `h1` 為「Match history」，說明段落不含中日韓字元 → 實作前紅 | golden path：server page | unit |
| 英文語系的歷史頁與統計頁顯示英文且不溢出手機寬度 | 英文語系的歷史頁在瀏覽器中為英文且不溢出手機寬度 | 375×800、訪客、`addInitScript` 寫入英文姓名的名單與兩筆今日歷史 → `/en/matchmaker/history` 可見 `Court 1` 與五個英文區間、`main` 不含中日韓字元、`scrollWidth <= document.documentElement.clientWidth`，且 `header`、區段導覽（`[data-section-nav]`）與 `main` 內的 `button, a, [role=combobox]`（不含 Next 開發工具） 無右緣超出可視寬度或 `scrollWidth > clientWidth`；`/en/matchmaker/stats` 同（見 player-stats） | E2E 驗收（合併前 gate）：溢出只能在瀏覽器量 | e2e |
| 英文語系的資料頁與對戰頁匯出按鈕列在 320 與 375 寬度下不溢出 | 英文語系的資料工具頁、英文語系的匯出入口（窄螢幕） | 訪客、英文姓名名單；320、375 各一次：`/en/matchmaker/data` 等「Export JSON」「Choose a backup file…」「Export CSV」「Choose a CSV file…」「Clear data on this device」五顆按鈕都出現後（JSON、歷史 CSV、名單 CSV 三區塊在 hydration 前只顯示同步狀態提示），頁面無水平捲動、`main` 內 `button, a, [role=combobox]` 無右緣超出 `document.documentElement.clientWidth` 且無 `scrollWidth > clientWidth`；`/en/matchmaker` 產生本輪一次後，兩個寬度各量頁面無水平捲動與匯出按鈕列（「Export JPG」「Print PDF」的共同父層）同兩種溢出 | E2E 驗收（合併前 gate）：verify 第 1 輪補（L5 教訓：英文按鈕在窄螢幕溢出只能在瀏覽器量） | e2e |
| 英文語系的歷史頁、統計頁與資料頁在 JavaScript 載入前即為英文且不含對戰時間 | 同上（停用 JS） | 停用 JS 開 `/en/matchmaker/history` → `h1` 為「Match history」，`main` 內 `time` 元素數為 0 且含 `[data-sync-status="pending"]` | E2E 驗收（合併前 gate）：SSR 不輸出依時區字串（design Decision 8） | e2e |
| 伺服器輸出不含依時區格式化的對戰時間 | 對戰時間只在 hydration 後格式化 | `en`、`localStorage` 寫入一筆今日紀錄（球員名「Amy」）→ `renderToString(<HistoryView />)` 含 `data-sync-status="pending"`、不含 `<time` 與「Amy」→ 現況 `HistoryView` 在 `useEffect` 才讀紀錄，加入即綠：**regression guard**（防止日期格式化被移到 SSR 路徑） | regression guard：不設 `timeZone` 的前提（coordinator 裁定） | unit |

## player-stats

### Requirement: 英文語系的統計頁

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系的排行榜欄位、可存取名稱與標示為英文 | 英文語系的排行榜表格 | `en` → 兩筆統計（一位 `isOnRoster: false`、`topPartner: null`）→ `columnheader` 依序為 delta 的 9 個英文名稱（第 4 欄為「Played」）；`table` 名稱「Player leaderboard」；已不在名單者旁「No longer on roster」；`null` 欄「No record」→ 實作前紅 | golden path | unit |
| （既有）球員色塊沿用既有漸層且已不在名單者有文字標示 | 中文語系的已不在名單標示與核心參考值相同 | 既有 `PlayerStatsTable.test.tsx` 零修改全綠 → **regression guard** | 中文值等於 `labels.ts` | unit |
| 英文語系的統計頁標題、說明與區間篩選為英文 | 英文語系的統計頁標題 | `en`、`useRosterStore`／`useRoundStore` 替身回傳已載入（`syncStatus: "local"`）→ 渲染 `LocalStatsContent` → `h1`「Player stats」，說明與區間按鈕不含中日韓字元 → 實作前紅 | golden path | unit |
| 英文語系的歷史頁與統計頁顯示英文且不溢出手機寬度 | 英文語系的統計頁在瀏覽器中為英文 | 見 match-history 同名列：`/en/matchmaker/stats` 可見「Player stats」與 9 個英文欄名、`main` 不含中日韓字元、無水平捲動 | E2E 驗收（合併前 gate） | e2e |
| 英文語系的歷史頁、統計頁與資料頁在 JavaScript 載入前即為英文且不含對戰時間 | 同上（停用 JS） | 停用 JS 開 `/en/matchmaker/stats` → `main` 含 `[data-sync-status="pending"]`、`time` 元素數為 0、不含中日韓字元 | E2E 驗收（合併前 gate） | e2e |

## visual-export

### Requirement: 英文語系的匯出圖、列印版與匯出入口

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 英文語系的匯出標題、場地標示、比分狀態與替代姓名為英文 | 英文語系的匯出內容文字 | `createExportSceneText(createTranslator({ locale: "en", messages: en, namespace: "matchmakerExport" }))` 傳入 `buildExportScene`（第 3 輪雙打；第 2 場地 11:7 teamA；第 3 場地 9:9 draw；第 4 場地未完成且含不在名單的 id）→ `title`、三個 `label`、三個 `statusText` 與替代姓名逐字等於 delta 的字面量 → 實作前 `createExportSceneText` 不存在即紅 | golden path | unit |
| 中文語系的場地標示與畫布原本繪製的文字相同 | 中文語系的匯出內容與搬移前相同 | 以 zh-TW 翻譯建立文字物件 → 第 1 場地 `label` 為「場地 1」、未完成為「未完成」、平局狀態為「9 : 9　平手」→ 實作前紅（`label` 不存在） | 鎖住畫布中文不變 | unit |
| （既有）`export-scene.test.ts` 全部 it | 同上 | import 改為 `tests/zh-text/export-scene` 後全綠 → **regression guard** | 中文標題、狀態逐字不變 | unit |
| （既有）`print-guard.test.ts` 全部 it | （列印被阻擋的中文提示） | import 改為 `tests/zh-text/print-guard` 後全綠 → **regression guard** | 中文提示逐字不變 | unit |
| 英文語系的匯出按鈕、停用說明與列印被阻擋提示為英文 | 英文語系的匯出入口與列印被阻擋提示 | `en` → `scene={null}`：按鈕名稱「Export JPG」「Print PDF」皆 disabled，停用說明等於 `en.matchmakerExport` 值；有 scene 與拋錯的 `printer` → 按「Print PDF」後 `role="alert"` 等於 `en.matchmakerExport` 的列印被阻擋提示，含 `pop-up` 與 `Ctrl/Cmd + P` → 實作前紅 | golden path | unit |
| 英文語系的列印版場地與隊伍標題為英文 | 英文語系的列印版 | `en` → `scene` 含第 1、2 場地 → `h2` 依序「Court 1」「Court 2」，`h3` 含「Team 1」「Team 2」→ 實作前紅 | golden path | unit |
| 英文語系的匯出圖與列印版文字為英文且標題不超出畫布 | 英文語系的匯出圖與列印版在瀏覽器中 | 訪客、英文姓名名單、`addInitScript` 包裝 `fillText` 記錄 `(text, width, canvasWidth)` → `/en/matchmaker` 產生本輪、按「Export JPG」等下載 → 記錄含以 `Pickleball Matchmaker` 開頭的標題與 `Court 1`，所有記錄不含中日韓字元且 `width <= canvasWidth`；另記錄 `x`、`textAlign`、`maxWidth`，依對齊方式推算左右緣皆在 `[0, canvasWidth]` 內，場地表頭的左對齊標示（x = 16）右緣小於緊接著的右對齊狀態（x = 784）左緣；`emulateMedia({ media: "print" })` 後 `[data-print="sheet"]` 可見「Court 1」「Team 1」 | E2E 驗收（合併前 gate）：`scene-canvas.ts` 為 TDD 例外層 | e2e |

## i18n

### Requirement: 對戰分配區段的允許項目只剩永久逐檔項目

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 對戰分配區段沒有待本棒移除的允許項目且 CSV 中文詞彙為永久逐檔項目 | 對戰分配區段的允許項目收窄 | 全清單 `removeIn === "i18n-matchmaker-data"` 的項目為空；路徑以三個前綴開頭、或為其上層目錄的項目皆不以 `/` 結尾且 `removeIn` 為 `null`；其中含 `nextjs-pickball/lib/matchmaker/csv-vocabulary.zh-TW.ts` 且 `reason.trim()` 非空 → 實作前（本棒的待移除項目仍在、新項目不存在）即紅 | golden path：固定收窄結果 | unit |
| （既有）原始碼中寫死的漢字都在允許清單內 | 移除本棒的允許項目後原始碼沒有未涵蓋的漢字 | §8 移除全部待本棒移除的項目、新增永久項目後仍綠（B～F 組已搬完字串，各組以掃描指令確認）→ **regression guard**；若轉紅，列出的行即漏搬處 | 守門本身：移除後沒有任何未涵蓋的漢字（逐組掃描取代逐組紅燈，理由見 design Decision 11 ③） | unit |
| （既有）允許清單的每一項都還涵蓋含漢字的原始碼 | 同上 | 新增的 `csv-vocabulary.zh-TW.ts` 項目確實涵蓋含漢字的檔案 → 綠 | 防止多列空項目 | unit |
| 兩個語系的 CSV 詞彙欄位齊全且英文標籤與翻譯檔一致 | CSV 詞彙兩語系一致 | `Object.keys(CSV_VOCABULARY).sort()` 等於 `[...routing.locales].sort()`；兩語系名單標題 5 鍵、歷史標題 11 項、儲存格標籤鍵集合相同；`en` 的 singles／doubles、四種組成、隊名、平手等於 `en.matchmakerLabels` 對應值，比分分隔符為 `"–"`（U+2013），走訪 `en` 詞彙的所有字串皆不符合 `CJK_PATTERN`；`zh-TW` 的儲存格標籤等於 `labels.ts` 的 `FORMAT_LABEL`、`DOUBLES_COMPOSITION_LABEL`、`TEAM_LABELS`、`DRAW_LABEL`，比分分隔符為 `"："` → 實作前模組不存在即紅 | 防止英文標籤兩處漂移 | unit |

### Requirement: client 元件只收到所需的 namespace（MODIFIED）

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| matchmaker 範圍含 sync、errors 與對戰分配各頁的 namespace，其他範圍不含 errors（既有 it，L5 已改名；本棒只改期望值、不改名，見變動清單第 14 項） | 登記的範圍；errors 只登記在對戰分配範圍 | `CLIENT_NAMESPACES.matchmaker` `toEqual` L5 封存後的陣列（L5 為 7 項，含 `matchmakerLabels`）尾端再追加 `matchmakerHistory`、`matchmakerStats`、`matchmakerData`、`matchmakerExport`；其他範圍不含 `errors` → 先改期望值即紅、追加登記表後綠 | golden path：漏登記時單元測試唯一的守門 | unit |
| （既有）client namespace 登記表列出的 namespace 都存在於翻譯檔 | 登記表的 namespace 都存在 | `messages.test.ts` 既有 it，新增 namespace 後仍綠 → **regression guard** | 防止登記不存在的 namespace | unit |
| （既有）pick-messages、routing、namespaces、core-errors 與 L4、L5 加入的 scoreboard、matchmaker-play 相關 it 與 E2E | 其餘 Scenario（含 L4、L5 加入者） | 不改，仍綠 → **regression guard** | 範圍內原有行為不變 | unit |
| 歷史、統計與資料頁的翻譯只序列化進對戰分配區段的頁面 | 歷史、統計與資料頁的翻譯只進入對戰分配區段的頁面 | `request.get("/en")` 的 HTML 不含 `en.matchmakerData` 的 JSON 區塊標題與 `en.matchmakerHistory` 的「Last month」；`/en/matchmaker/history` 的 HTML 兩者皆含 | E2E 驗收（合併前 gate） | e2e |

## 指令驗收

| 驗收 | 指令 | 預期 |
|---|---|---|
| 翻譯一致 | `pnpm --dir …/nextjs-pickball test --run messages/messages.test.ts` | 綠（key 集合、ICU 參數、en 無中日韓字元、無 TODO、key 深度 ≤ 3） |
| 型別 | `pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball -r exec tsc --noEmit`、`pnpm --dir …/packages/pickball-core typecheck` | exit 0 |
| E2E 載入 | `pnpm --dir …/nextjs-pickball exec playwright test --list tests/e2e/i18n/matchmaker-data.spec.ts tests/e2e/specs/matchmaker-data-transfer.spec.ts tests/e2e/user-data/roster-sync.spec.ts` | 新 spec 6 條（`[i18n]`；verify 第 1 輪由 5 條增為 6 條）；兩個既有 spec 數量與基線相同 |
| next-intl 邊界 | `grep -rln "next-intl" nextjs-pickball/lib nextjs-pickball/hooks packages/pickball-core/src tests/zh-text/csv-vocabulary.ts` | 無輸出 |
| `labels.ts` 消費者 | `grep -rln "pickball/core/matchmaker/labels" nextjs-pickball/components nextjs-pickball/lib nextjs-pickball/app --include='*.ts' --include='*.tsx' \| grep -v '\.test\.'` | 只剩 `lib/matchmaker/csv-vocabulary.zh-TW.ts`（與 L5 若保留者；L5 負責的三個元件應已移除） |
| build 路由表 | 清 `.next` 後雙鎖 `pnpm build` | `/[locale]/matchmaker`（含 data／history／players／stats）兩語系仍為 ● |
| 範圍登記閱讀 | tasks 10.5 閱讀 `nextjs-pickball/i18n/client-namespaces.ts` | 範圍總數為 4，各範圍成員與傳入位置與 delta Scenario「登記的範圍」逐項相符（閱讀紀錄記於 10.5） |
| payload | build 後 `next start`（或 preview）取 `/matchmaker`、`/en/matchmaker` HTML 的 gzip 大小 | 與 1.1 基線的差異記入 tasks 10.3；超過 3 KB 回報 coordinator |

---

## Checklist

- [x] Every requirement has at least one matching test
- [x] Every Scenario (####) has at least one matching test
- [x] Every row has a Tier value (unit | integration | e2e)
- [x] Test names use imperative form（本專案以繁體中文 it 名稱描述行為，沿用 L1～L3 慣例）
