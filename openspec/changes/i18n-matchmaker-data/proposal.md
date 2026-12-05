# Proposal: i18n-matchmaker-data

## Why

對戰分配的歷史、統計、資料三頁與對戰頁的匯出圖／列印版仍寫死中文，`/en` 進到這些頁面會看到整片中文；
匯入匯出錯誤雖已在 L3 配好 `transfer.*` 錯誤碼，資料頁卻仍直接顯示核心的中文 `message`。
本棒（runbook L6）把這一區翻成雙語，並依 D4 讓 CSV 匯出跟著語系、匯入同時接受中英兩套標題；完成後允許清單不再有待本棒移除的項目。

## What Changes

- 新增翻譯 namespace `matchmakerHistory`、`matchmakerStats`、`matchmakerData`、`matchmakerExport`，追加進 `CLIENT_NAMESPACES.matchmaker`（保留 `sync`、`errors` 與 L5 的 namespace，沿用 L2 的巢狀 provider，不另建 provider）；
  對戰方式、雙打組成、隊名、平手沿用 L5 建立的 `matchmakerLabels`，本棒只追加 `notOnRoster`、`court`
- 歷史頁、統計頁、資料頁（含兩個 server page 的標題）、`EmptyHistory`、`HistoryRangeFilter`、`HistoryRecordCard`、`PlayerStatsTable`、各 `*Section`、`ClearLocalData*`、`LocalImportNotice`、`ExportActions`、`PrintSheet` 改以 `useTranslations`／`getTranslations` 取字；
  `labels.ts` 的五個前端消費者（`HistoryRecordCard`、`PlayerStatsTable`、`PrintSheet`、`history-csv.ts`、`export-scene.ts`）不再匯入中文標籤
- 歷史紀錄卡的對戰時間改以 `Intl.DateTimeFormat(locale, …)` 格式化（`zh-TW` 輸出與現行 `YYYY/MM/DD HH:mm` 逐字相同）；不使用 `useFormatter`，因此**不設定** next-intl 的 `timeZone`；日期格式化只在 client hydration 後執行（SSR 不輸出依時區的字串，以單元與 E2E 守住）
- **CSV（D4）**：新增 CSV 詞彙資料模組 `lib/matchmaker/csv-vocabulary{,.zh-TW,.en}.ts`；
  `historyToCsv` 與 `buildRemoteHistoryCsv` 改為**必帶語系**，標題列、「對戰方式／雙打組成／勝方」等儲存格文字與比分分隔符依匯出當下的語系（英文比分用 en dash `–`（U+2013），中文維持全形「：」）；
  `parseRosterCsv` 的標題比對同時接受中英兩套名稱（忽略大小寫、可混用），逐列錯誤的原因改為翻譯 key，缺少必填標題欄時另帶 `errorCode` 與語言中立的 `missingFields`
- **匯入匯出錯誤接線**：`parseBackup`、`writeBackup`、`writeRosterPlayers` 的失敗結果新增 `errorCode`（必要時 `errorParams`），`JsonBackupSection`、`RosterCsvImportSection` 改經 `describeError` 顯示；
  缺少標題欄的 `headers` 參數改由前端以目前語系的欄名組成（英文介面不再夾中日韓標點）
- **非 React 模組改回傳翻譯 key**：`remote-transfer.ts`、`print-guard.ts`、`local-import-view.ts`、`roster-csv.ts` 的使用者文案改為 `MessageDescriptor`（`{ key, params }`），由元件翻譯；英文單複數以 ICU `plural`
- `export-scene.ts` 的標題、場地標示、比分狀態與「已離開名單」改由呼叫端注入的文字物件提供（新增 `components/matchmaker/export-scene-text.ts`），`ExportCourt` 新增 `label`，`scene-canvas.ts` 直接畫 `label`；對戰頁 `page.tsx` 傳入文字物件（約 3 行）
- 既有測試的中文比對值改由 `tests/zh-text/{roster-csv,history-csv,csv-vocabulary,remote-transfer,print-guard,export-scene,local-import-view}.ts` 提供（L2 範式），既有測試只改 import 與 design 列出的少數期望值
- `hardcodedHan` 允許清單：`removeIn: "i18n-matchmaker-data"` 的項目全部移除（L5 已把兩個目錄收窄成逐檔項目，即為那些逐檔項目與兩個頁面項目；L5 的三個永久項目不動），只新增一個逐檔永久項目 `lib/matchmaker/csv-vocabulary.zh-TW.ts`（檔案格式詞彙，理由見 design）
- 核心：`transfer-types.ts` 的 `TRANSFER_MESSAGES.missingRosterCsvHeaders` 改為重用 `missingRosterCsvHeadersParams`，消除重複的 `join("、")`（純 refactor，訊息逐字不變）
- 新增 i18n E2E spec `tests/e2e/i18n/matchmaker-data.spec.ts`（只寫不跑，合併前 gate 執行）
- **不是 BREAKING**：中文介面文案、中文 CSV 內容、JSON 備份格式、API 皆不變

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `data-transfer`：ADDED「英文語系的資料工具頁」「匯入匯出結果以翻譯 key 回傳」「歷史 CSV 依匯出當下的語系輸出」「名單 CSV 匯入同時接受中英標題」
- `match-history`：ADDED「英文語系的歷史頁」
- `player-stats`：ADDED「英文語系的統計頁」
- `visual-export`：ADDED「英文語系的匯出圖、列印版與匯出入口」
- `i18n`：MODIFIED「client 元件只收到所需的 namespace」（以 L5 改完後的形狀為底，只在 Scenario「登記的範圍」的 `matchmaker` 成員追加本棒四個 namespace，並新增一個 E2E Scenario）；ADDED「對戰分配區段的允許項目只剩永久逐檔項目」

## Impact

- **執行順序**：L4（`i18n-scoreboard`）、L5（`i18n-matchmaker-play`）合併封存後才 apply（runbook 波次順序）。前提是 L4、L5 負責的 `components/matchmaker/`、`lib/matchmaker/` 檔案已無寫死漢字，或已列為 `removeIn: null` 永久逐檔項目——L5 把 `round-storage.ts`、`storage.ts`、`scoreboard-binding.ts` 列為永久項目，三者**仍含漢字**（本棒不假設 `scoreboard-binding.ts` 已無漢字）；另需 L4 的 `i18n/message-descriptor.ts` 與 L5 的 `matchmakerLabels`。§1.2 逐檔核對，不符即 BLOCKED 回報 coordinator
- **相依**：無新增、無升級（`pnpm-lock.yaml` 與各 `package.json` 不得變動）
- **核心套件**：只改 `packages/pickball-core/src/matchmaker/transfer-types.ts` 一個函式的實作（refactor），不新增錯誤碼、不新增模組
- **後端**：不改
- **前端**：見 design「盤點表」與「與 L4／L5 重疊的檔案」；沿用 L4 建立的 `i18n/message-descriptor.ts`；新增 `components/matchmaker/export-scene-text.ts`、`lib/matchmaker/csv-vocabulary{,.zh-TW,.en}.ts`、7 個 `tests/zh-text/*.ts`
- **測試**：新增 25 個前端單元測試檔（以 `git diff main --name-only --diff-filter=A` 計）與 1 個 i18n E2E spec（6 條，含 verify 第 1 輪新增的窄螢幕掃描）；既有測試檔變動 16 檔（逐檔理由見 design「既有測試檔變動清單」，斷言變動第 9、12、13、14 項經 coordinator 核可），既有 it／test 名稱全部不變
- **使用者可見**：`/` 底下畫面、文案、匯出的中文 CSV 與圖片一字不變；`/en/matchmaker/{history,stats,data}` 與 `/en/matchmaker` 的匯出入口、匯出圖、列印版為英文；英文介面匯出英文標題的 CSV，兩種語系介面都能匯入中英任一套標題的名單 CSV
- **不改**：`labels.ts` 內容、JSON 備份格式與 key、CSV 的日期時間欄格式、中文 CSV 的比分分隔符、檔名、D1 schema、API；無 migration；歷史、統計、資料三頁的頁面 metadata 不在本批
