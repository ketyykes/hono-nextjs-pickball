# Design: i18n-matchmaker-data

## Context

- 本棒為雙語系批次的 L6（`i18n-runbook-l1-l9.md`「L6 i18n-matchmaker-data」），範圍是對戰分配的歷史、統計、資料三頁，以及對戰頁的匯出圖（canvas）與列印版。
- 已就緒的基礎建設（L1～L3）：next-intl 4.16.3、`CLIENT_NAMESPACES` 與 `pickMessages`、matchmaker layout 的巢狀 provider（`["sync", "errors"]`）、`tests/zh-text/` 範式、`describeError(t, error)`、`TRANSFER_ERROR_CODE` 與 `errors.transfer.*` 兩語系翻譯、`hardcodedHan` 守門與允許清單。
- 依 runbook 波次，L4（計分板）與 L5（對戰頁、參賽者頁）在本棒之前合併，本棒依賴兩者的產物：L4 建立 `i18n/message-descriptor.ts`；L5 建立 `matchmakerLabels`、把 `components/matchmaker/`、`lib/matchmaker/` 兩個**目錄**允許項目收窄為逐檔項目，並把 `round-storage.ts`、`storage.ts`、`scoreboard-binding.ts` 列為 `removeIn: null` 永久逐檔項目（三者**仍含漢字**，`scoreboard-binding.ts` 為 `round-lifecycle` 規定的中文鎖定原因）。apply §1.2 必須先確認 L4／L5 其餘檔案已無寫死漢字、上述三檔為永久項目。
- 盤點基準：`main@56dcc98`（L3 封存與 runbook 交接之後）。盤點以與 `hardcodedHan.test.ts` 相同的 AST 規則（字串、樣板字串、JSX 文字與屬性中的 `\p{Script=Han}`，註解不計）逐檔計算行數。
- 相關硬規則：中文文案逐字不變；非 React 模組不得匯入 next-intl、改回傳 key＋參數；英文單複數用 ICU `plural`；日期數字格式化帶 locale；允許清單只減不增（以涵蓋範圍判定）；實作期間不執行 E2E。

## Goals

- `/en/matchmaker/{history,stats,data}` 與對戰頁的匯出入口、匯出圖、列印版全部為英文；`/` 底下的畫面、文案與匯出的中文 CSV、圖片逐字不變。
- D4：CSV 匯出跟著目前語系；名單 CSV 匯入同時接受中英兩套標題（可混用），結果與介面語系無關。
- `transfer.*` 錯誤在資料頁經 `describeError` 顯示；缺少標題欄的 `headers` 參數不再把中文欄名與「、」塞進英文介面。
- `removeIn: "i18n-matchmaker-data"` 的項目（`app/[locale]/matchmaker/{history,data}/page.tsx` 與 L5 收窄出的逐檔項目）全部移除；對戰分配區段只剩有理由的逐檔永久項目——L5 的三項（仍含漢字）與本棒新增的一項。
- 既有測試的 it 名稱與斷言不動（例外逐項列在「既有測試檔變動清單」）。

## Non-Goals

- 對戰頁、參賽者頁本身的文案與 hooks（L5）；計分板（L4）；`scoreboard-binding.ts`（L4 移出佔位常數、L5 列為永久逐檔項目且仍含漢字，本棒不動、不假設其已無漢字）。
- 歷史、統計、資料三頁的 `generateMetadata`：目前三頁都沿用站名，未有頁面 metadata；coordinator 裁定**不在本批**（列 runbook 後續候選），本棒不新增 `PageNamespace`。
- JSON 備份格式、CSV 的日期時間欄格式、檔名、中文 CSV 的比分分隔符「：」、API、D1：不變（英文 CSV 的比分分隔符改 en dash `–`，見 Decision 2）。
- 新增核心錯誤碼：不新增（`CORE_ERROR_CODES` 仍 28 個）。
- 設定 next-intl 的 `timeZone`：本棒不使用 `useFormatter`（見 Decision 8；coordinator 裁定不設），留給第一個使用它的棒。
- 語系切換鈕、`/en` 全站無中日韓字元的總檢（L9）。

## 盤點表

### 本棒負責的檔案（`main@56dcc98`）

| 檔案 | 含漢字行數 | 去向（namespace） |
|---|---:|---|
| `app/[locale]/matchmaker/history/page.tsx` | 2 | `matchmakerHistory`（`getTranslations`） |
| `app/[locale]/matchmaker/data/page.tsx` | 2 | `matchmakerData`（`getTranslations`） |
| `components/matchmaker/EmptyHistory.tsx` | 7 | `matchmakerHistory` |
| `components/matchmaker/HistoryRangeFilter.tsx` | 6 | `matchmakerHistory` |
| `components/matchmaker/HistoryRecordCard.tsx` | 3 | `matchmakerHistory`＋`matchmakerLabels`（另移除 `labels.ts` 匯入） |
| `components/matchmaker/HistoryView.tsx` | 1 | `matchmakerHistory`（損毀提示，`plural`） |
| `components/matchmaker/RemoteHistoryView.tsx` | 1 | `matchmakerHistory`（同上） |
| `components/matchmaker/PlayerStatsTable.tsx` | 11 | `matchmakerStats`＋`matchmakerLabels`（另移除 `labels.ts` 匯入） |
| `components/matchmaker/LocalStatsContent.tsx` | 2 | `matchmakerStats` |
| `components/matchmaker/RemoteStatsContent.tsx` | 2 | `matchmakerStats` |
| `components/matchmaker/JsonBackupSection.tsx` | 5 | `matchmakerData`＋`errors`（`describeError`） |
| `components/matchmaker/HistoryCsvSection.tsx` | 3 | `matchmakerData` |
| `components/matchmaker/RosterCsvImportSection.tsx` | 7 | `matchmakerData`＋`errors`（`describeError`） |
| `components/matchmaker/LocalDataImportSection.tsx` | 3 | `matchmakerData` |
| `components/matchmaker/LocalImportNotice.tsx` | 2 | `matchmakerData`（掛在參賽者頁） |
| `components/matchmaker/ClearLocalDataSection.tsx` | 2 | `matchmakerData` |
| `components/matchmaker/ClearLocalDataDialog.tsx` | 6 | `matchmakerData` |
| `components/matchmaker/local-import-view.ts` | 30 | 回傳 `MessageDescriptor`，key 屬 `matchmakerData`（`LocalImportResultMessage` 改為翻譯 descriptor） |
| `components/matchmaker/ExportActions.tsx` | 3 | `matchmakerExport` |
| `components/matchmaker/PrintSheet.tsx` | 1 | `matchmakerExport`＋`matchmakerLabels`（另移除 `labels.ts` 匯入） |
| `lib/matchmaker/export-scene.ts` | 6 | 文字改由注入物件提供（`components/matchmaker/export-scene-text.ts`，`matchmakerExport`＋`matchmakerLabels`） |
| `lib/matchmaker/scene-canvas.ts` | 3 | 畫 `court.label`；兩則只給開發者看的 `throw new Error` 改為英文 |
| `lib/matchmaker/print-guard.ts` | 1 | 回傳 `MessageDescriptor`（`matchmakerExport`） |
| `lib/matchmaker/remote-transfer.ts` | 8 | 回傳 `MessageDescriptor`（`matchmakerData`） |
| `lib/matchmaker/roster-csv.ts` | 12 | 標題與性別寫法移至 CSV 詞彙；逐列原因回傳 `MessageDescriptor`（`matchmakerData`）；`applyRosterImport` 的開發者錯誤改為英文 |
| `lib/matchmaker/history-csv.ts` | 11 | 標題與儲存格標籤移至 CSV 詞彙（另移除 `labels.ts` 匯入） |
| 新增 `lib/matchmaker/csv-vocabulary.zh-TW.ts` | 約 25 | **逐檔永久允許項目**（Decision 9） |

不含漢字、但因介面或 props 改變而需修改：`HistoryModeSwitch.tsx`（不改）、`LocalImportResultMessage.tsx`（翻譯 descriptor）、`FileTextPicker.tsx`（不改，label 由父層傳入譯文）、`app/[locale]/matchmaker/stats/page.tsx`（不改）、`lib/matchmaker/backup.ts`、`transfer-storage.ts`（失敗結果加 `errorCode`）、`app/[locale]/matchmaker/page.tsx`（L5 檔案，傳入匯出文字物件，約 3 行）。

### 兩個目錄項目涵蓋、但屬其他棒的檔案（移除目錄項目的前提）

| 檔案 | 含漢字行數 | 負責棒 |
|---|---:|---|
| `components/matchmaker/{CourtCard 8, EmptyMatches 3, EmptyRoster 3, EmptyStage 6, MatchStage 1, MatchmakerTabs 1, PlayerCard 8, PlayerForm 27, PlayerList 4, PlayerTile 6, ResetRosterDialog 5, RestingPanel 3, RoundControls 15, RoundTimerBanner 1, ScoreEntry 3}.tsx` | 94 | L5 |
| `lib/matchmaker/{round-storage 4, storage 4, section-nav 5}.ts` | 13 | L5 |
| `lib/matchmaker/scoreboard-binding.ts` | 2 | L4 移出佔位常數後剩 1 行（`TARGET_SCORE_LOCKED_REASON`）；L5 列為 `removeIn: null` 永久逐檔項目，**仍含漢字** |
| `app/[locale]/matchmaker/{page 2, players/page 8}.tsx` | 10 | L5（各自為逐檔項目，L5 移除） |

`EmptyHistory` 雖符合 runbook L5 範圍的 `Empty*`，但只用於歷史頁與統計頁，歸本棒；`LocalImportNotice`、`local-import-view.ts` 屬資料匯入，歸本棒（coordinator 已裁定，Open Questions 1）。

## Decisions

### Decision 1：四個新 namespace 追加進 `CLIENT_NAMESPACES.matchmaker`、沿用 L5 的 `matchmakerLabels`，不另建 provider

**Choice**：

| namespace | 內容 | 使用者 |
|---|---|---|
| `matchmakerLabels`（L5 建立，本棒追加） | L5 已有：`format.*`、`team.*`、`doublesComposition.*`、`draw`、`gender.*`、`playerSummary`（`i18n-matchmaker-play` design）。本棒追加：`notOnRoster`（已不在名單）、`court`（`第 {number} 場地`／`Court {number}`；L5 的 `matchStage.court.title` 屬對戰頁，不借用） | 歷史卡、排行榜、列印版、匯出文字物件 |
| `matchmakerHistory` | 歷史頁標題與說明、五個區間與群組名稱、五個區間空狀態與無紀錄說明、紀錄卡、損毀提示 | 歷史頁、統計頁（共用區間篩選與空狀態） |
| `matchmakerStats` | 統計頁標題與說明、九個欄位、表格名稱、尚無紀錄 | 統計頁 |
| `matchmakerData` | 資料頁標題與說明、五個區塊、清除對話框、參賽者頁匯入提示、本機匯入結果、雲端失敗訊息、名單 CSV 預覽與逐列原因、欄名分隔符 | 資料頁、參賽者頁 |
| `matchmakerExport` | 匯出按鈕與停用說明、列印被阻擋提示、App 名稱、匯出圖標題／場地標示／比分狀態／替代姓名、列印版場地標題 | 對戰頁 |

`CLIENT_NAMESPACES.matchmaker` 由 L5 封存後的值（L5 propose 草案：`sync`、`errors`、`matchmakerNav`、`matchmakerLabels`、`matchStage`、`roundStore`、`players`）**追加** `matchmakerHistory`、`matchmakerStats`、`matchmakerData`、`matchmakerExport` 四項；`matchmakerLabels` 由 L5 建立，本棒沿用其 key、不建第二份（§1.2 核對；L5 封存後沒有該 namespace 即 BLOCKED 回報）。沿用 L2 在 matchmaker layout 建立的巢狀 provider，不新增 provider。

**Rationale**：matchmaker layout 的 provider 已包住五個分頁；在資料頁再包一層會讓「巢狀 provider 整包取代、必須重列 `sync`／`errors`」的風險再出現一次（runbook L2 交接：漏列只有 E2E 抓得到）。代價是資料頁約 2 KB（gzip 前約 5 KB）的中文翻譯也會送到另外四個分頁；以 L1 量得 `/matchmaker` HTML gzip 約 4.2 KB 計算可接受。coordinator 已裁定採單一範圍；tasks 10.3 實測 gzip 差異並記錄，任一頁差異 > 3 KB 回報 coordinator。

**Alternatives considered**：
- 新增 `CLIENT_NAMESPACES.matchmakerData` 範圍、資料頁另包巢狀 provider：每頁少送約 2 KB，但多一層 provider、要再列 `sync`／`errors`／`matchmakerLabels`，且 `client-namespaces.test.ts` 的「其他範圍不含 errors」也要改；收益不抵複雜度。coordinator 已裁定不採（Open Questions 3）。
- 一個大 `matchmakerData` 包全部：key 層數會超過 `messages.test.ts` 的 3 層限制。

### Decision 2：CSV 詞彙放在資料模組，匯出必帶語系、匯入同時接受兩語系（D4）

**Choice**：新增 `lib/matchmaker/csv-vocabulary.ts`（型別 `CsvVocabulary` 與 `CSV_VOCABULARY: Record<Locale, CsvVocabulary>`）、`csv-vocabulary.zh-TW.ts`、`csv-vocabulary.en.ts`。詞彙內容：名單 5 欄標題、性別寫法（→ `Gender`）、歷史 11 欄標題、對戰方式／雙打組成／隊名／平手的儲存格文字、多值分隔符、比分分隔符。

- `zh-TW` 的儲存格文字直接取自 `labels.ts`（不另寫一份中文）；多值分隔符「、」、比分分隔符全形「：」；與現行輸出逐字相同。
- `en`：標題見 data-transfer delta；儲存格文字與 `messages/en.json` 的 `matchmakerLabels` 相同（`csv-vocabulary.test.ts` 鎖住）；多值分隔符「; 」；**比分分隔符 en dash「–」（U+2013，例：`11–7`）**（coordinator 裁定：全形「：」屬中日韓字元，英文檔不得含；半形 `11:7` 會被試算表轉成時間 `11:07` 且不可逆、`11-7` 會被轉成日期，en dash 兩者皆不觸發）。`en` 詞彙的所有字串不得含中日韓字元（`csv-vocabulary.test.ts` 鎖住）。
- 日期（`YYYY-MM-DD`）、時間（`HH:mm:ss`）與 BOM 兩語系相同。
- 目前沒有讀取歷史 CSV 的匯入功能（主 spec 明定 CSV 匯出歷史、匯入名單；名單 CSV 沒有比分欄），本棒不為比分分隔符定任何匯入行為。
- `historyToCsv(entries, { locale, timeZone? })`：`locale` **必填**；`buildRemoteHistoryCsv(userId, locale)` 同。元件以 `useLocale()` 傳入。
- `parseRosterCsv(text)` 不接語系參數：每個欄位以 trim＋小寫後比對**所有**語系的欄名，取第一個符合的欄；兩套可混用。性別寫法為兩語系聯集（等於現行的 `GENDER_LOOKUP`）。
- 詞彙模組只含資料、不匯入 next-intl，E2E（Playwright 以 CJS 載入）可安全匯入。

**Rationale**：匯入必須在任何介面語系辨識兩套標題，因此 lib 需要同時拿到兩語系的詞彙；L2 範式禁止以值匯入翻譯檔，所以放在資料模組。`locale` 設為必填，避免新呼叫端漏傳而在英文介面默默匯出中文檔。

**Alternatives considered**：
- 標題放在 `messages/*.json`、由元件傳入：匯入端仍要兩語系，等於把整份另一語系翻譯傳進 lib，違反 L2 範式。
- `locale` 選填、預設 `zh-TW`：既有測試零修改，但漏傳時沒有任何信號；改以 `tests/zh-text/history-csv.ts` 綁定 `zh-TW`，既有測試只改 import。
- 英文也用「、」：英文使用者看到中日韓標點，與 runbook L3 交接指出的問題相同。
- 英文比分維持全形「：」（propose 初稿）：全形「：」屬中日韓字元，coordinator 裁定英文檔不得含，不採。
- 英文比分用半形 `:`（第一次裁定，審查後撤回）：`history-csv.ts` 檔頭註解所述——`11:7` 符合 Excel／Google Sheets 的 `h:mm` 樣式，開檔時會被轉成時間值且不可逆。
- 英文比分用連字號 `-`：`11-7` 會被試算表轉成日期（同一段註解已排除 `-` 與 `/`）。

### Decision 3：名單 CSV 的錯誤形狀與 `headers` 參數改由前端組成

**Choice**：
- `RosterCsvRowError` 維持 `{ row, column, reason }` 三個欄位：`column` 改為**檔案中實際的標題文字**（使用者資料；中文標題檔仍為「性別」），`reason` 型別改為 `MessageDescriptor`（key：`rosterCsv.reasonName`、`reasonGender`、`reasonRatingNumber`、`reasonRatingRange`（`params: { min: "1.00", max: "8.00" }`）、`reasonColorFrom`、`reasonColorTo`）。
- 缺少必填欄的失敗：`{ ok: false, message, errorCode: "transfer.missingRosterCsvHeaders", missingFields }`；`message` 以 `zh-TW` 詞彙欄名組成，與現行逐字相同；`missingFields` 為 `("name" | "gender" | "rating")[]`。
- `RosterCsvImportSection` 以目前語系詞彙的欄名、以翻譯檔 `matchmakerData.rosterCsv.headerSeparator`（`zh-TW`「、」、`en`「, 」）連接成 `headers`，再呼叫 `describeError`。`zh-TW` 結果與核心 `message` 逐字相同（`RosterCsvImportSection.en.test.tsx` 鎖住）。
- 核心 `transfer-types.ts`：`TRANSFER_MESSAGES.missingRosterCsvHeaders` 改為重用 `missingRosterCsvHeadersParams(missing).headers`，消除重複的 `join("、")`（runbook L3 交接）。純 refactor，既有 `transfer-error-codes.test.ts` 與 `core-error-messages.test.ts` 為守門，不新增測試。
- `applyRosterImport` 的開發者錯誤（id 數量不符）改為英文訊息；它不顯示給使用者，不配碼。

**Rationale**：`column` 用檔案裡的文字，使用者在試算表找得到；欄位集合不變使既有 `toEqual` 斷言不受影響。`headers` 由前端組成，是因為只有前端知道目前語系。

**Alternatives considered**：
- `column` 改為語言中立的欄位 id 再由元件翻譯：中文介面匯入英文標題檔時會顯示「性別」而非檔案中的「Gender」，使用者對不上試算表；且既有測試的 `column: ROSTER_CSV_HEADERS.gender` 仍成立，兩者都可行，取較貼近使用者資料者。
- 在核心加參數表示語系：核心不得依語系輸出（`packages/pickball-core/CLAUDE.md`）。

### Decision 4：`transfer.*` 接線——失敗結果加可列舉的 `errorCode`

**Choice**：`parseBackup` 三種失敗、`writeBackup`／`writeRosterPlayers` 兩種失敗在既有 `{ ok: false, message }` 加 `errorCode: TRANSFER_ERROR_CODE.<鍵>`（一般可列舉屬性）；`JsonBackupSection` 與 `RosterCsvImportSection` 以 `describeError(useTranslations("errors"), result)` 顯示。`errors` 已在 matchmaker 範圍，`CLIENT_NAMESPACES` 不需為此調整。

**Rationale**：與 L3 `round.ts` 的作法一致（可列舉、`message` 不動）。代價是既有測試 8 處鍵集合／`toEqual` 期望值要加 `errorCode`（變動清單第 12、13 項），屬 L3 已核可過的同類變動；coordinator 已核可（Open Questions 2）。

**Alternatives considered**：
- 以 `Object.defineProperty` 加不可列舉的 `errorCode`（`remote-transfer.ts` 的 `unauthorized` 前例）：既有測試零修改，但資料形狀與 L3 不一致、log／序列化看不到錯誤碼。coordinator 已核可第 12、13 項，不採此案。

### Decision 5：非 React 模組回傳 `MessageDescriptor`

**Choice**：
- `i18n/message-descriptor.ts`：由 L4 建立（runbook 裁定），本棒沿用、不改形狀——`MessageDescriptor<K extends string = string>`（`readonly key: K`、`readonly params?: Readonly<Record<string, string | number>>`）；§1.2 確認存在與形狀，不存在或不同即 BLOCKED 回報。各模組的 `K` 以 `import type zhTW` 推導 `matchmakerData`／`matchmakerExport` 底下的路徑。
- `remote-transfer.ts`：`REMOTE_TRANSFER_DESCRIPTORS`（8 項，`importTooLarge` 帶 `params: { max: MAX_PLAYERS_PER_IMPORT }`），`RemoteTransferFailure.message` 型別改為 `MessageDescriptor`；`unauthorized` 維持不可列舉。原常數名 `REMOTE_TRANSFER_MESSAGES` 改由 `tests/zh-text/remote-transfer.ts` 提供中文字串。
- `local-import-view.ts`：常數與 `describe*` 回傳 descriptor；`ImportResultView.text`／`note` 型別改為 `MessageDescriptor`；`describeAppendOutcome` 的補充說明依略過的種類取 `appendSkippedPlayers`／`appendSkippedHistory`／`appendSkippedBoth` 三個 key 之一（取代以「、」拼接）。`APPEND_RULES` 改為 4 個 key 的陣列。`LOCAL_IMPORT_ANCHOR_ID`、`LOCAL_IMPORT_HREF` 不變。
- `print-guard.ts`：失敗為 `{ ok: false, message: { key: "printBlocked" } }`（`matchmakerExport`）。
- `zh-TW` 翻譯值以 ICU 簡單參數 `{players}` 組成，渲染後與現行字串逐字相同（實測 next-intl `createTranslator` 的簡單參數不加千分位，`#` 才會）；`en` 以 `plural` 處理單複數。

**Rationale**：L2 範式（`sync-status.ts`）與 runbook 硬規則。

**Alternatives considered**：只回傳 key 字串、筆數另傳：多個參數的訊息要另立結構，最後仍等於 descriptor。

### Decision 6：`tests/zh-text/` 提供同名匯出，既有測試只改 import

| 檔案 | 匯出 | 作法 |
|---|---|---|
| `csv-vocabulary.ts` | `ROSTER_CSV_HEADERS`、`HISTORY_CSV_HEADERS` | 取自 `CSV_VOCABULARY["zh-TW"]`；**不匯入 next-intl**（E2E 會匯入） |
| `roster-csv.ts` | `parseRosterCsv`、`applyRosterImport`、`ROSTER_CSV_HEADERS` | 包裝正式實作，把 `reason` 以 zh-TW 翻譯成字串；`applyRosterImport` 以 `WeakMap` 取回原始解析結果再呼叫正式實作 |
| `history-csv.ts` | `historyToCsv` | 呼叫正式實作並固定 `locale: "zh-TW"` |
| `remote-transfer.ts` | `REMOTE_TRANSFER_MESSAGES`、`importRemoteRoster`、`buildRemoteBackupSnapshot`、`buildRemoteHistoryCsv` | 中文字串常數；三個函式包裝正式實作、把 `message` 翻成中文、保留不可列舉的 `unauthorized`，`buildRemoteHistoryCsv` 固定 `zh-TW` |
| `print-guard.ts` | `requestPrint`、`PRINT_BLOCKED_MESSAGE` | 同上 |
| `export-scene.ts` | `buildExportScene`、`EXPORT_APP_NAME` | 以 `createTranslator`（zh-TW、真實翻譯檔）與正式的 `createExportSceneText` 建立文字物件後呼叫正式實作 |
| `local-import-view.ts` | `LOCAL_IMPORT_MESSAGES`、`APPEND_*`、`describe*` | 中文字串常數與包裝函式（回傳 `{ tone, text: string, note?: string }`） |

翻譯一律經 next-intl 的 `createTranslator` 讀 `messages/zh-TW.json`，不在 zh-text 內另寫中文；`csv-vocabulary.ts` 例外（值來自詞彙資料模組）。`tests/i18n-mock.ts` 不變。

### Decision 7：匯出圖文字由呼叫端注入，畫布畫 `court.label`

**Choice**：
- `ExportSceneText`（定義於 `lib/matchmaker/export-scene.ts`）：`appName`、`title(roundNumber, format)`、`courtLabel(courtNumber)`、`status(scores, winner)`、`incompleteStatus`、`missingPlayerName`。`buildExportScene(round, players, text)`；`ExportCourt` 新增 `label`。
- `components/matchmaker/export-scene-text.ts` 的 `createExportSceneText(t)` 以 `matchmakerExport` 的 ICU 訊息實作（format／winner 以 `select`）。`zh-TW`：標題「匹克球對戰分配機　第 3 輪　雙打」、狀態「11 : 7　第一隊獲勝」「9 : 9　平手」「未完成」、場地「場地 1」、替代姓名「已離開名單」，全與現行相同。`en` 以「 · 」取代全形空白（`en.json` 不得含 U+3000）。
- `scene-canvas.ts` 把 `` `場地 ${court.courtNumber}` `` 改為 `court.label`，其餘繪製邏輯不動（TDD 例外層，以 E2E 驗收）。
- 對戰頁（L5 檔案）以 `useTranslations("matchmakerExport")` 建立文字物件並放入 `useMemo` 依賴；`PrintSheet` 的「第 N 場地」與隊名以自己的 `t` 取字（與畫布的「場地 N」是兩則不同的現行文案，維持各自一則）。
- 寬度：英文標題最長情境「Pickleball Matchmaker · Round 99 · Doubles」以 32px 粗體約 650px，小於 800px 畫布；E2E 以畫布字型 `measureText` 確認不超出（visual-export delta 最後一個 Scenario）。

**Rationale**：`lib` 不得依語系取字；把「組成文字」留在元件層、把「排版與幾何」留在 lib，JPG 與列印仍共用同一份 `ExportScene`。

**Alternatives considered**：
- `ExportScene` 只放結構化資料（回合編號、format、winner），由畫布與列印各自組字：主 spec「匯出內容的組成」要求兩條路徑共用同一份內容，各自組字會漂移。
- 讓 `scene-canvas.ts` 接收 `t`：lib 會間接依賴翻譯函式型別，且畫布模組是 TDD 例外層，邏輯越少越好。

### Decision 8：日期以帶 locale 的 `Intl.DateTimeFormat` 格式化、只在 client hydration 後執行，不用 `useFormatter`、不設 `timeZone`

**Choice**：`HistoryRecordCard` 以 `new Intl.DateTimeFormat(useLocale(), { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })` 格式化（裝置時區）。Node 22 實測 `zh-TW` 為「2026/12/05 14:05」（與現行手寫格式逐字相同），`en` 為「12/05/2026, 14:05」。勝率維持 `Math.round(rate * 100)` 加「%」、強度維持 `toFixed(2)`。

**Rationale**：
- 歷史卡的時間與 CSV 都以**裝置時區**呈現（主 spec 與 `historyToCsv` 的 `timeZone` 預設）；Context7 查證 next-intl：在 `i18n/request.ts` 設全域 `timeZone` 會被 client provider 繼承並覆蓋執行環境的預設，不設則 `useFormatter` 會發 `ENVIRONMENT_FALLBACK` 警告。為了用 `useFormatter` 而設固定時區，會讓卡片時間與 CSV 的裝置時區不一致；不設又有警告。原生 `Intl` 帶 locale 已滿足「日期格式化帶 locale」硬規則。
- 勝率改用 `Intl.NumberFormat(locale, { style: "percent" })` 會改變捨入：窮舉 0～60 場的勝率，`23/40` 時 `Intl` 得 58%、現行得 57%（浮點誤差）。兩語系的「57%」字形相同，沒有改的必要。
- E2E 同步點 `matchmaker-data-transfer.spec.ts` 以歷史卡 `<time>` 文字比對 CSV 日期欄，在中文語系執行，輸出不變。

**日期格式化 MUST 只在 client hydration 後執行**（coordinator 裁定，是「不設 `timeZone`」的前提）：靜態產出與 SSR 沒有使用者的裝置時區，若在伺服器格式化日期，會以建置機時區產出字串，hydration 時與裝置時區不符。`main@56dcc98` 查證結果：
- 歷史頁：`HistoryModeSwitch` 在 session 未定時（SSR 與 hydration 當下皆是）只輸出等待中提示；`HistoryView` 在 `useEffect` 內才讀紀錄、取 `now`；`RemoteHistoryView` 要 session `ready` 才取資料。`HistoryRecordCard` 只在資料就緒後渲染，SSR 不會輸出 `<time>`。
- 統計頁：`LocalStatsContent` 在 render 期間取 `new Date()` 做區間篩選，但 SSR 與 hydration 當下 `syncStatus` 為 pending、走等待中提示（檔內註解已說明）；`RemoteStatsContent` 同。統計頁不顯示日期。
- 資料頁：歷史 CSV 檔名 `historyCsvFileName(exportedAt)` 與 JSON 備份檔名只在按鈕事件內以 `new Date().toISOString()`（UTC）產生；CSV 日期欄只在匯出時以裝置時區格式化。三者都不在 render 路徑。

本棒 MUST 維持此性質：`Intl.DateTimeFormat` 只寫在 client 元件 `HistoryRecordCard` 內，SHALL NOT 移到 server component、`generateMetadata` 或任何 SSR 會執行的路徑。守門：`HistoryView.en.test.tsx` 以 `renderToString` 驗證本機有紀錄時伺服器輸出不含 `<time`（regression guard，現況即成立）；E2E 停用 JavaScript 開 `/en/matchmaker/history`、`/en/matchmaker/stats`，斷言 `main` 內沒有 `time` 元素且含 `data-sync-status="pending"`。

**Alternatives considered**：`useFormatter().dateTime` 並在 `request.ts` 設 `timeZone`：見上；runbook「第一個用 `useFormatter` 的棒設 `timeZone`」的承諾因此**不由本棒履行**（coordinator 已裁定，Open Questions 5）。

### Decision 9：移除全部待本棒移除的允許項目、新增一個逐檔永久項目

**Choice**：移除全部 `removeIn: "i18n-matchmaker-data"` 的項目。現況為四項（`history/page.tsx`、`data/page.tsx`、`components/matchmaker/`、`lib/matchmaker/`）；L5 草案會先把兩個目錄收窄為逐檔項目（`components/matchmaker/` 18 項、`lib/matchmaker/` 6 項沿用本棒的 `removeIn`，另把 `round-storage.ts`、`storage.ts`、`scoreboard-binding.ts` 列為 `removeIn: null`），屆時為 2＋24＝26 項，以 1.2 實際讀到的清單為準。L5 的三個永久項目不動（三檔仍含漢字，屬預期；本棒不假設 `scoreboard-binding.ts` 已無漢字）；新增 `nextjs-pickball/lib/matchmaker/csv-vocabulary.zh-TW.ts`（`removeIn: null`，理由：「中文 CSV 的檔案格式詞彙；匯入在任何介面語系都必須辨識中文標題與性別寫法，屬資料而非介面文案，與 labels.ts 同屬中文參考值」）。新增 `i18n/hardcoded-han-matchmaker-data.test.ts` 固定收窄結果（比照 L3 的 `hardcoded-han-core.test.ts`；檔名避開 L5 草案的 `hardcoded-han-matchmaker.test.ts`，該檔本棒不改，其斷言在本棒後仍成立）。斷言不列舉 L5 的永久項目，只要求三個前綴內的項目全為 `removeIn: null` 的逐檔項目且含本棒新項目，L5 的永久項目增減不影響本棒測試。

**Rationale**：主 spec「寫死漢字的允許清單只減不增」允許把目錄項目收窄為逐檔永久項目並在 design 寫明理由；涵蓋範圍從兩個目錄縮到少數有理由的逐檔永久項目。

**Alternatives considered**：把中文詞彙放進核心 `labels.ts`：核心 CLAUDE.md 明訂「不再新增標籤」。

### Decision 10：長本文的主 Requirement 以 ADDED 補述，不用 MODIFIED

**Choice**：data-transfer、match-history、player-stats、visual-export 一律 ADDED；需要調整既有主 Requirement 意義之處（「歷史賽果的 CSV 匯出」的中文標題、「統計頁的路由與呈現」的 `labels.ts` 具名常數、「匯出內容的組成」的 App 名稱具名常數）在 ADDED 本文明寫「主 spec 所稱 X 即 `zh-TW` 的值」或「自本 change 起改由翻譯檔提供」。

**落實（verify 第 1 輪補齊）**：
- data-transfer「英文語系的資料工具頁」：主 spec 所稱 `REMOTE_TRANSFER_MESSAGES.*`、`LOCAL_IMPORT_MESSAGES.*` 即對應 key 的 `zh-TW` 值（常數見 `tests/zh-text/`）。原擬放在「匯入匯出結果以翻譯 key 回傳」，但該 Requirement 本文已 483 字、加句即超過 500 字上限，改放在描述「元件顯示什麼」的這條（主 spec 對兩組常數的引用多為「元件顯示 X」）；為騰出字數，同條本文把「`messages/en.json` 的 `matchmakerData` namespace」縮為「`matchmakerData` namespace」（語意不變，各 Scenario 仍逐條寫明 `messages/en.json`）。
- data-transfer「名單 CSV 匯入同時接受中英標題」：主 spec 中 `parseRosterCsv` 所稱「繁體中文原因」指 `reason` 以 `zh-TW` 渲染的結果。
- visual-export「英文語系的匯出圖、列印版與匯出入口」：主 spec「匯出內容的組成」所稱以具名常數提供的 App 名稱與介面文字，自本 change 起由注入的文字物件（`createExportSceneText`）提供，`buildExportScene` 的輸入為回合、名單與該文字物件。
- 「歷史賽果的 CSV 匯出」的中文標題：已在 data-transfer「歷史 CSV 依匯出當下的語系輸出」寫明為 `zh-TW` 的值（apply 前即有）。
- 四條本文字數（validator 算法：去空行、逐行 trim 後以換行連接）依序為 495、425、500、484，`openspec validate --strict` 通過。

**Rationale**：這些主 Requirement 本文為 455～1460 字，MODIFIED 必須貼全文，`openspec validate --strict` 對本文超過 500 字報錯（propose 時以暫存 delta 實測：`Requirement text is very long (>500 characters)`，exit 1）。主 spec 的句子在中文語系下仍為真，ADDED 只補英文語系與來源變更。

**Alternatives considered**：MODIFIED 並拆短主 Requirement：等於改寫他棒與歷史 change 定下的規格，範圍失控。

### Decision 11：測試位置與 TDD 紅燈來源

- 真紅燈：① `*.en.test.tsx`（`setTestLocale("en")`，斷言英文文案；實作前顯示中文即紅）；② `history-csv.locale.test.ts`、`roster-csv.locale.test.ts`、`csv-vocabulary.test.ts`、`export-scene-text.test.ts`、`local-import-view.descriptors.test.ts`、`backup-error-codes.test.ts`（新 API／新欄位，實作前紅）；③ 允許清單（§8）：先新增 `hardcoded-han-matchmaker-data.test.ts`（紅：待本棒移除的項目仍在），再移除這些項目、新增永久項目（綠；既有 `hardcodedHan.test.ts` 兩個 it 同時證明沒有未涵蓋的漢字、新項目確實涵蓋含漢字的檔案）。runbook 的「先移除（紅）再搬字串（綠）」在本棒改為各組結束時以掃描指令確認該組檔案已無寫死漢字：這些項目同時涵蓋 B～F 五組的檔案，提早移除會讓全套測試在整個實作期間持續紅、各組的全套驗收失去意義；④ `messages.test.ts`（新增 key 時 zh／en 不一致即紅，屬既有守門）。
- `zh-TW` 逐字不變的證明：既有測試改從 `tests/zh-text/` 匯入後全綠（regression guard，加入即綠，不宣稱紅燈）。
- `client-namespaces.test.ts`：先改期望值（紅：`CLIENT_NAMESPACES` 尚未追加），再改登記表（綠）；屬 TDD。it 名稱已由 L5 改為不寫數量，本棒**不改名**。
- 日期只在 hydration 後格式化（Decision 8）：`HistoryView.en.test.tsx` 的「伺服器輸出不含依時區格式化的對戰時間」現況即綠，標 regression guard。
- E2E `tests/e2e/i18n/matchmaker-data.spec.ts`：只寫、只做 tsc 與 `--list`，標「E2E 驗收（合併前 gate）」。
- 新增的 `*.en.test.tsx` 若需要 session／store，替身比照同目錄既有測試（`vi.mock("@/hooks/useSession")` 等）；server page 以 `await Page({ params: Promise.resolve({ locale: "en" }) })` 渲染（`tests/i18n-server-mock` 已由 setup 掛上）。

### Decision 12：E2E 的寫法

- 停用 JavaScript：`test.use({ javaScriptEnabled: false })` 獨立成 describe（範例 `tests/e2e/i18n/sync.spec.ts`），開 `/en/matchmaker/history` 與 `/en/matchmaker/data`。
- 本機資料以 `addInitScript` 寫入 `localStorage`（key 取自 `@/lib/matchmaker/storage-keys`），球員用英文姓名，讓「`main` 不含中日韓字元」可以整段斷言。
- 手機寬度：`page.setViewportSize({ width: 375, height: 800 })` 後斷言 `document.documentElement.scrollWidth <= document.documentElement.clientWidth`（verify 第 1 輪由 `window.innerWidth` 改為不含捲軸的 `clientWidth`），並以 `findOverflowingControls` 掃 `button, a, [role=combobox]` 的兩種溢出（見 Open Questions 18）。
- 畫布：`addInitScript` 包裝 `CanvasRenderingContext2D.prototype.fillText`，把 `(text, x, textAlign, measureText(text).width, maxWidth, canvas.width ÷ 目前縮放)` 記到 `window`（verify 第 1 輪 S4 起記錄錨點與對齊，以推算左右緣）；按「Export JPG」等待下載後讀回。
- 期望文字一律取自 `@/messages/en.json`；SHALL NOT 使用 `waitForTimeout`。

## 英文文案

主要文案（其餘句子由 Implementer 依術語表翻譯，Stage 1 逐條審；`en.json` 為準）：

| 中文 | 英文 |
|---|---|
| 對戰歷史／檢視已完成的對戰紀錄與分數變化。 | Match history／Review completed matches and rating changes. |
| 今日／本週／本月／上月／更早；歷史區間 | Today／This week／This month／Last month／Earlier；History period |
| 第 {n} 場地（歷史卡、列印版）；場地 {n}（畫布） | Court {n} |
| 第一隊／第二隊；勝；平手；對戰 ID： | Team 1／Team 2；Win；Draw；Match ID: |
| 單打／雙打 | Singles／Doubles |
| 混雙／男雙／女雙／一般雙打 | Mixed doubles／Men's doubles／Women's doubles／Open doubles |
| 已不在名單（排行榜）；已離開名單（匯出圖） | No longer on roster；Left the roster |
| 球員統計 | Player stats |
| 名次／球員／目前強度／出場數／勝負和／勝率／強度淨變化／最常搭檔／最常對手 | Rank／Player／Current rating／Played／W-L-D／Win rate／Rating change／Top partner／Top opponent |
| 球員排行榜；尚無紀錄 | Player leaderboard；No record |
| 資料匯入匯出 | Data import & export |
| JSON 完整備份；匯出 JSON；選擇備份檔…；選擇備份檔匯入雲端… | Full JSON backup；Export JSON；Choose a backup file…；Choose a backup file to import to the cloud… |
| 歷史賽果 CSV 匯出；匯出 CSV | Match history CSV export；Export CSV |
| 參賽者名單 CSV 匯入；選擇 CSV 檔…；確認匯入；可新增 {n} 人；第 {row} 列．{column}：{reason} | Player roster CSV import；Choose a CSV file…；Confirm import；{count, plural, one {# player can be added} other {# players can be added}}；Row {row} · {column}: {reason} |
| 匯入本機資料到雲端 | Import data on this device to the cloud |
| 清除本機資料；取消；確定清除 | Clear data on this device；Cancel；Clear |
| 附加到雲端 | Append to cloud |
| 匯出 JPG；列印 PDF；需先產生本輪對戰才能匯出。 | Export JPG；Print PDF；Generate the round before exporting. |
| 匹克球對戰分配機 | Pickleball Matchmaker |
| 未完成；{隊}獲勝 | Not finished；{team} wins |
| {n} 位參賽者；{n} 筆歷史（摘要、附加確認、匯入結果） | {count, plural, one {# player} other {# players}}；{count, plural, one {# match record} other {# match records}} |
| 有 {n} 筆損毀的歷史紀錄已略過，其餘歷史紀錄不受影響。 | {count, plural, one {# damaged history record was skipped.} other {# damaged history records were skipped.}} Other records are not affected. |
| 名單 CSV 標題：名稱／性別／強度分數／顏色起點／顏色終點 | Name／Gender／Rating／Color start／Color end |
| 歷史 CSV 標題（11 欄） | Date／Time／Format／Doubles type／Court／Team 1 players／Team 2 players／Score／Winner／Rating before／Rating after |
| 歷史 CSV 比分欄 `11：7`（全形冒號） | `11–7`（en dash U+2013；coordinator 裁定） |

資料頁的名單 CSV 說明在英文版寫明「Chinese column names are also accepted」（中文版不加，維持逐字）。

### 術語表對照（coordinator 已於 runbook「術語表 Wave 3 追加」收錄並裁定）

| 中文 | 英文 | 備註 |
|---|---|---|
| 對戰分配機（App 名稱） | Pickleball Matchmaker | navbar 已用 Matchmaker |
| 第一隊／第二隊 | Team 1／Team 2 | |
| 混雙／男雙／女雙／一般雙打 | Mixed doubles／Men's doubles／Women's doubles／Open doubles | 「一般雙打」＝不限性別組成；不用 general doubles（已裁定） |
| 雙打組成 | doubles type | CSV 欄名 |
| 已不在名單／已離開名單 | no longer on roster／left the roster | 兩處現行中文不同，英文也分開 |
| 勝負和 | W-L-D | 表頭縮寫 |
| 出場數 | Played | 統計表頭；避免與分頁名 Matches 撞字（已裁定） |
| 排行榜 | leaderboard | |
| 強度淨變化 | rating change | |
| 最常搭檔／最常對手 | top partner／top opponent | |
| 今日／本週／本月／上月／更早 | today／this week／this month／last month／earlier | |
| 附加（匯入方式） | append | |
| 列印 PDF | Print PDF | |
| 顏色起點／顏色終點 | Color start／Color end | CSV 欄名，與表單標籤（L5 Gradient start color／Gradient end color）不同屬刻意（已裁定） |

## 既有測試檔變動清單

原則：it／test 名稱不改、斷言不改；以下為唯一授權的變動。

| # | 檔案 | 變動 | 理由 |
|---:|---|---|---|
| 1 | `lib/matchmaker/roster-csv.test.ts` | import 改為 `@/tests/zh-text/roster-csv`；第 651、667 行 `applyRosterImport` 開發者錯誤的中文正規式改為英文訊息的對應片段，仍同時鎖住兩個數字（1 與 2、3 與 1），it 名稱不動（coordinator 裁定，見 Open Questions 15） | `reason` 改為 descriptor、`ROSTER_CSV_HEADERS` 移出 lib |
| 2 | `lib/matchmaker/history-csv.test.ts` | `historyToCsv` 改由 `@/tests/zh-text/history-csv` 匯入（`historyCsvFileName` 不變） | `locale` 改為必填 |
| 3 | `lib/matchmaker/export-scene.test.ts` | `buildExportScene`、`EXPORT_APP_NAME` 改由 `@/tests/zh-text/export-scene` 匯入 | 文字改為注入 |
| 4 | `lib/matchmaker/print-guard.test.ts` | import 改為 `@/tests/zh-text/print-guard` | 訊息改為 descriptor |
| 5 | `lib/matchmaker/remote-transfer.test.ts` | `REMOTE_TRANSFER_MESSAGES` 與三個函式改由 `@/tests/zh-text/remote-transfer`、`historyToCsv` 改由 `@/tests/zh-text/history-csv` 匯入；第 294 行手寫 fixture 的 `reason: "不可為空"` 改為 `{ key: "rosterCsv.reasonName" }`，it 名稱與其他斷言不動（coordinator 裁定，見 Open Questions 14） | 同上；`locale` 必填 |
| 6 | `components/matchmaker/local-import-view.test.ts` | import 改為 `@/tests/zh-text/local-import-view` 與 `@/tests/zh-text/remote-transfer` | 回傳改為 descriptor |
| 7 | `components/matchmaker/JsonBackupSection.test.tsx` | 同上兩個 import | 中文常數移出 |
| 8 | `components/matchmaker/LocalDataImportSection.test.tsx` | `REMOTE_TRANSFER_MESSAGES` 改由 zh-text 匯入 | 同上 |
| 9 | `components/matchmaker/HistoryCsvSection.test.tsx` | ① `REMOTE_TRANSFER_MESSAGES` 改由 zh-text 匯入，另從 lib 匯入 `REMOTE_TRANSFER_DESCRIPTORS`；② 兩處 `mockResolvedValue` 的 `message` 改為 descriptor（約第 47、91 行，替身回傳值，非斷言）；③ 第 118 行 `toHaveBeenCalledWith("user-b")` → `("user-b", "zh-TW")` | 該檔以 `vi.mock` 替換 `buildRemoteHistoryCsv`，替身值必須符合新型別；③ 是**斷言變動**：`locale` 成為必填參數（coordinator 已核可） |
| 10 | `components/matchmaker/ExportActions.test.tsx` | `PRINT_BLOCKED_MESSAGE` 改由 zh-text 匯入；`buildScene` fixture 的場地物件加 `label: "場地 1"` | `ExportCourt` 新增必填欄位（不加則 tsc 失敗） |
| 11 | `components/matchmaker/PrintSheet.test.tsx` | `buildCourt` fixture helper 加 `label` 預設值 | 同上 |
| 12 | `lib/matchmaker/backup.test.ts` | 第 342、358、380 行鍵集合期望值 `["message", "ok"]` → `["errorCode", "message", "ok"]`（上方「恰為兩個欄位」註解同步） | Decision 4；**斷言變動**（coordinator 已核可） |
| 13 | `lib/matchmaker/transfer-storage.test.ts` | 第 217、229、344、366、378 行附近 5 個 `{ ok: false, message }` 期望值加 `errorCode: TRANSFER_ERROR_CODE.<鍵>` | Decision 4；**斷言變動**（coordinator 已核可） |
| 14 | `i18n/client-namespaces.test.ts` | 只在 `matchmaker` 期望陣列尾端追加本棒四項（`matchmakerHistory`、`matchmakerStats`、`matchmakerData`、`matchmakerExport`）；**it 名稱不改**——L5 已改為不寫數量的「matchmaker 範圍含 sync、errors 與對戰分配各頁的 namespace，其他範圍不含 errors」 | i18n MODIFIED（Scenario「登記的範圍」追加本棒成員）；**斷言期望值變動**（coordinator 裁定，Open Questions 4） |
| 15 | `tests/e2e/specs/matchmaker-data-transfer.spec.ts` | `HISTORY_CSV_HEADERS`、`ROSTER_CSV_HEADERS` 改由 `@/tests/zh-text/csv-vocabulary` 匯入 | 兩常數移出 lib；E2E 在中文語系執行，值不變 |
| 16 | `tests/e2e/user-data/roster-sync.spec.ts` | `ROSTER_CSV_HEADERS` 同上 | 同上 |

**確認不需修改**（逐檔看過）：`PlayerStatsTable.test.tsx`（匯入 `labels.ts` 的中文參考值，翻譯後中文相同）、`HistoryView.test.tsx`、`HistoryModeSwitch.test.tsx`、`RemoteHistoryView.test.tsx`、`RemoteStatsContent.test.tsx`、`RosterCsvImportSection.test.tsx`、`app/[locale]/matchmaker/stats/page.test.tsx`（皆以中文文案或 testId 查詢，預設語系 `zh-TW` 下不變）、`app/[locale]/matchmaker/page.test.tsx` 與 `page.errors.test.tsx`（後者 `setTestLocale("en")` 渲染整頁含 `ExportActions`，但只以 `role="alert"` 與 testId 查詢；本棒的英文 key 必須存在，否則替身 `onError` 會拋錯——英文 key 由 `messages.test.ts` 鎖住）、`i18n/core-error-messages.test.ts`、`hardcodedHan.test.ts`（不改檔，只會因允許清單變動先紅後綠）、`hardcoded-han-core.test.ts`、`messages/messages.test.ts`、核心 `transfer-error-codes.test.ts`（核心 refactor 不改行為）、`tests/e2e/specs/visual-export.spec.ts`（中文語系，未匯入被改動的常數）。
`setTestLocale("en")` 的既有測試中只有 `page.errors.test.tsx` 會渲染本棒元件，已如上確認。
`toEqual`／`toStrictEqual`／`Object.keys(...).sort()` 逐檔 grep：受影響者只有第 12、13 項；`remote-transfer.test.ts` 的失敗結果比對經 zh-text 包裝後欄位不變，`export-scene.test.ts` 沒有整個 `ExportCourt` 的 `toEqual`。

## 與 L4／L5 重疊的檔案

| 檔案 | 重疊內容 | 處理 |
|---|---|---|
| `i18n/client-namespaces.ts`、`client-namespaces.test.ts`、主 spec i18n「client 元件只收到所需的 namespace」 | L4 把本文改為只寫原則、範圍清單移到 Scenario「登記的範圍」（L7 結構）；L5 追加五個 namespace（含 `matchmakerLabels`）並把 it 改為不寫數量的名稱 | 本棒 delta 以「L5 改完後的形狀」撰寫；§1.2 以 L5 封存後的主 spec 原文重寫本棒 MODIFIED，只在「登記的範圍」的 `matchmaker` 成員追加本棒四項並保留本棒新增的 Scenario；it 名稱不改 |
| `messages/{zh-TW,en}.json` | L4、L5 新增 namespace；L5 建立 `matchmakerLabels` | 新增本棒四個 namespace；`matchmakerLabels` 只追加 `notOnRoster`、`court` 兩個 key，不改 L5 的 key |
| `i18n/message-descriptor.ts` | L4 建立（runbook 裁定） | 沿用，不改形狀；§1.2 確認存在，不存在即 BLOCKED |
| `i18n/hardcoded-han-allowlist.ts`、`i18n/hardcoded-han-matchmaker.test.ts`（L5） | L5 草案把兩個目錄收窄為 24 個本棒逐檔項目＋3 個永久項目，並新增 L5 守門測試 | 本棒刪除全部 `removeIn: "i18n-matchmaker-data"` 的項目、新增一項；L5 的永久項目與守門測試不動；本棒守門測試另取檔名 |
| `app/[locale]/matchmaker/page.tsx` | L5 翻譯該頁 | 本棒只改 `buildExportScene` 呼叫處（約 3 行） |
| `components/matchmaker/` 內 L5 的元件、`lib/matchmaker/{round-storage,storage,section-nav,scoreboard-binding}.ts` | 本棒項目移除的前提 | §1.2 以掃描確認 L5 的元件與 `section-nav.ts` 無寫死漢字；`round-storage.ts`、`storage.ts`、`scoreboard-binding.ts` MUST 是 `removeIn: null` 的永久逐檔項目（三檔仍含漢字屬預期，`scoreboard-binding.ts` 的 `TARGET_SCORE_LOCKED_REASON` 由 round-lifecycle 主 spec 要求保留）。不符則 BLOCKED |
| `PlayerForm` 的顏色欄譯名（L5） | 表單為 Gradient start color／Gradient end color，CSV 欄名為 Color start／Color end | 兩者並存（術語整合裁定：中文本就不同），不需核對、不同步 |
| `nextjs-pickball/CLAUDE.md` 多語系段 | 各棒追加慣例 | 本棒只追加 CSV 詞彙與 `MessageDescriptor` 用法、更新 E2E 同步點描述 |

## Risks / Trade-offs

- [Risk] L5 尚未清乾淨 `components/matchmaker/` 或 `lib/matchmaker/` 的檔案，移除目錄項目後守門紅燈無法轉綠 → Mitigation：§1.2 先跑掃描，有殘留即 BLOCKED 回報 coordinator，不替 L5 翻譯。
- [Risk] 英文標題或按鈕在手機寬度溢出 → Mitigation：E2E 375px 無水平捲動斷言；匯出圖以 `measureText` 檢查。
- [Risk] `tests/zh-text` 包裝與正式實作漂移，造成既有測試「假綠」 → Mitigation：包裝只呼叫正式實作與 `createTranslator`，不另寫中文；`messages.test.ts` 與 `core-error-messages.test.ts` 鎖住翻譯值；Stage 2 對包裝做 mutation（例如把 zh 值多一個字，既有測試應轉紅）。
- [Risk] `matchmaker` 範圍的 payload 變大 → Mitigation：§10.3 實測 `/matchmaker` 與 `/en/matchmaker` HTML gzip 前後差異並記錄；任一頁超過 3 KB 時回報 coordinator（coordinator 裁定的門檻）。
- [Risk] 英文 CSV 混入中文使用者資料（球員姓名） → 屬預期：姓名是使用者資料。
- [Risk] 試算表把比分轉型（半形 `11:7` 轉成時間 `11:07`、`11-7` 轉成日期，且不可逆）→ 已避開：英文用 en dash `11–7`（coordinator 裁定），不是任何 locale 的時間或日期分隔符；中文 CSV 不受影響。後人若以為 en dash 是筆誤而改回半形 → Mitigation：`history-csv.ts` 的檔頭註解改寫為「中文全形冒號、英文 en dash」與上述理由，`csv-vocabulary.test.ts` 鎖住 `"–"`。
- [Risk] 日期在 SSR 以建置機時區格式化，hydration 後不符 → Mitigation：Decision 8 的「只在 hydration 後格式化」與其單元／E2E 守門。
- [Risk] 英文標題的分隔點 U+00B7（「 · 」）在 Noto Sans TC 下為全形寬（32px 標題中約 32px），英文畫面與匯出圖的間距偏大、畫布標題比以拉丁字型估算多約 46px → 已量測未超出 800px 畫布（Open Questions 19）；屬全站字型層級的外觀問題，本棒不改，列後續候選（verify 第 1 輪 S1 記錄）。
- [Risk] E2E 同步點 `JSON_CLOUD_IMPORT_HINT_TEXT` 在 `tests/e2e/user-data/{history-sync,local-import,roster-sync}.spec.ts` 寫死中文字面量 → Mitigation：`jsonCloudImportHint` 的中文值逐字不變（搬移即可），三個 E2E 不改；`nextjs-pickball/CLAUDE.md` 的同步點說明改為「`messages/zh-TW.json` 的 `matchmakerData.jsonCloudImportHint`」。

## Migration Plan

無資料遷移。部署順序不變（hono-pickball 無改動）。回滾＝revert 合併 commit。

## Open Questions

> 1～8 已由 coordinator 於 2026-12-05 依 runbook「Wave 3 交叉檢查與裁定」結案，以下記錄裁定結果；artifact 已全部依裁定改寫。

1. **檔案歸屬**（已裁定）：`EmptyHistory`、`LocalImportNotice`、`local-import-view.ts` 歸本棒。
2. **既有測試的斷言變動**（已核可）：第 9 項③（`toHaveBeenCalledWith` 加 `"zh-TW"`）、第 12 項（3 處鍵集合）、第 13 項（5 處 `toEqual`）；`errorCode` 為可列舉屬性，與 L3 一致（Decision 4 不採不可列舉方案）。
3. **payload**（已裁定）：採單一 `matchmaker` 範圍；tasks 10.3 量 gzip，任一頁差異 > 3 KB 回報 coordinator。
4. **`client-namespaces.test.ts` 的 it 名稱**（已裁定）：L5 已改為不寫數量的「matchmaker 範圍含 sync、errors 與對戰分配各頁的 namespace，其他範圍不含 errors」，本棒**不改名**，只追加期望值（第 14 項）。
5. **`timeZone`**（已裁定）：不設；日期格式化 MUST 只在 client hydration 後執行（Decision 8 的查證與守門）。
6. **歷史、統計、資料三頁的頁面 metadata**（已裁定）：不在本批，列 runbook 後續候選。
7. **英文 CSV 的比分分隔符**（已裁定，審查後改定）：英文用 en dash `–`（U+2013，`11–7`；全形「：」屬中日韓字元，半形 `:` 與 `-` 會被試算表轉型），中文維持「：」（Decision 2）。目前沒有歷史 CSV 匯入功能，不為匯入定規格。
8. **「一般雙打」譯名**（已裁定）：Open doubles（大寫 O）。
9. **apply 對齊結果**（tasks 1.2，2026-12-05，leader；分支起點 `main@a2408ea`）
   - L4 合併 `3446e89`、封存 `eb7990d`；L5 合併 `0473c9f`、封存 `9779fa0`，皆在 `main` 上，前提成立。
   - ① **前提掃描**：design「兩個目錄項目涵蓋、但屬其他棒的檔案」全表（L5 的 15 個元件、`section-nav.ts`、`app/[locale]/matchmaker/{page,players/page}.tsx`）以逐組掃描的 grep 指令掃描，殘留行全為 `{/* … */}` 區塊註解的續行（`CourtCard`、`PlayerCard`、`RestingPanel`、`RoundControls`、`page.tsx`），無寫死漢字。`round-storage.ts`、`storage.ts`、`scoreboard-binding.ts` 為 `removeIn: null` 逐檔永久項目（三檔仍含漢字，屬預期）。允許清單在三個前綴內**沒有任何目錄項目**；`removeIn: "i18n-matchmaker-data"` 恰為 26 項（2 個頁面＋`components/matchmaker/` 18 檔＋`lib/matchmaker/` 6 檔：`export-scene`、`history-csv`、`print-guard`、`remote-transfer`、`roster-csv`、`scene-canvas`），與 Decision 9 的推估相同。
   - ② **i18n MODIFIED**：以 python（`difflib`）逐行比對 L5 封存後主 spec「client 元件只收到所需的 namespace」與本 delta：差異只有 Scenario「登記的範圍」`matchmaker` 成員尾端追加本棒四項，以及末尾新增 Scenario「歷史、統計與資料頁的翻譯只進入對戰分配區段的頁面」；本文與其他 9 個 Scenario 逐字相同。delta 已是 L5 封存後的形狀，**不需重寫**。本文 415 字（≤ 500）。
   - ③ **重疊檔核對**：`CLIENT_NAMESPACES.matchmaker` 為 `["sync","errors","matchmakerNav","matchmakerLabels","matchStage","roundStore","players"]`；`client-namespaces.test.ts` 的 it 已是「matchmaker 範圍含 sync、errors 與對戰分配各頁的 namespace，其他範圍不含 errors」；`matchmakerLabels` 已有 `format.{singles,doubles}`、`team.{teamA,teamB}`、`doublesComposition.{mixed,mens,womens,general}`、`draw`、`gender.*`、`playerSummary`（**一般雙打的 key 是 `general`**，CSV 詞彙與 select 分支沿用此列舉值）；`i18n/message-descriptor.ts` 形狀與 Decision 5 相同；`i18n/request.ts` 未設 `timeZone`；`app/[locale]/matchmaker/page.tsx` 的 `buildExportScene(round, players)` 唯一呼叫點在第 207～208 行的 `useMemo`；`nextjs-pickball/CLAUDE.md` 多語系段「對戰分配共用標籤」「核心錯誤訊息」兩條各留有 L6 待辦註記（9.1 一併更新）。皆與 design 相符。
   - ④ **盤點行數**：以 AST（字串、樣板、JSX 文字與屬性）重算本棒 26 個產品檔，行數與盤點表**完全相同**，無漂移。
   - 補充：runbook L4 交接提到 `player-stats.ts`、`LocalStatsContent`、`PlayerStatsTable` 寫死「已離開名單」——實測三檔只在註解出現，唯一的程式碼字面量是 `export-scene.ts` 的區域常數，由 Decision 7 的 `missingPlayerName` 取代。
10. **Context7 查證結論**（tasks 1.3，2026-12-05，leader；`/amannn/next-intl`，Context7 無 4.16.3 專屬索引、提供現行文件，另以本機安裝的 4.16.3 實測）
   - ① 本機 `createTranslator` 實測：`zh-TW` 簡單參數 `歷史 {n} 筆` 以 12345 渲染為「歷史 12345 筆」（不加千分位）；`plural` 的 `#` 依語系格式化（`12,345 筆`、`12,345 records`、`1 record`）。文件（`icu-minify` 的 `formatPlural`）同：`#` 走 `getNumberFormat(locale)`，先比對 `=value` 再依 `Intl.PluralRules`。與 Decision 5 相同。
   - ② 文件：client 元件以 `useLocale()` 取語系；async server component 以 `getTranslations(namespace)`，layout／page 以 `setRequestLocale(locale)` 啟用靜態產出。與 design 相同（本棒兩個 server page 照 L5 的 `getTranslations` 寫法）。
   - ③ 暫存 `.tsx`（已刪、未 commit）：以 `import type zhTW` 遞迴推導 `matchStage` 的「點分路徑」葉節點聯集作為 `MessageDescriptor<K>` 的 `K`，`t(d.key, d.params)`（`t = useTranslations("matchStage")`）`tsc --noEmit` exit 0，且不存在的 key 被擋（`@ts-expect-error` 成立）。巢狀 key 可直接傳給 `t`。
   - ④ 文件：`NextIntlClientProvider` 由 server component 渲染時繼承 `locale`、`messages`、`now`、`timeZone`、`formats`；`timeZone` 預設為伺服器執行環境的時區，在 `request.ts` 設定後 client 端沿用它（覆蓋瀏覽器時區）；未設時 `createFormatter` 的日期格式化發出 `ENVIRONMENT_FALLBACK`。Decision 8 的前提成立。另實測 Node 22：`Intl.DateTimeFormat("zh-TW", {…, hourCycle: "h23"})` 對 2026-03-04 05:06 輸出「2026/03/04 05:06」、00:06 輸出「2026/03/04 00:06」，`en` 為「03/04/2026, 05:06」。
   - 結論：四項皆與 design 相同，不需改設計。
11. **新譯名待補術語表**（A 組，2026-12-05；Stage 1 判定可接受，請 coordinator 收錄或裁定）：場次計分板＝match scoreboard、歷史筆數「N 筆歷史」＝N match record(s)、重複配對簽章＝repeat-pairing signatures、逐球計分（進度）＝point-by-point scoring、同名或已在雲端＝with the same name or already in the cloud。另 Stage 2 指出兩處跨棒不一致（不阻擋）：「損毀」L5 `players.page.droppedNotice` 用 corrupted、本棒 `matchmakerHistory.droppedNotice` 用 damaged（design 文案表指定）；區段頁 h1 L5「Player Roster」為 Title Case、本棒「Match history／Player stats」為 sentence case（術語表指定）。
12. **【leader 裁定，B 組 apply 期】`buildRemoteHistoryCsv` 簽章改變的連帶修改提前到 B 組**：B 組 3.4 把 `buildRemoteHistoryCsv(userId)` 改為必帶 `locale`，既有 `remote-transfer.test.ts` 六處呼叫因此 TS2554。既有測試檔變動清單第 5 項本就授權該檔「三個函式改由 `@/tests/zh-text/remote-transfer` 匯入」（Decision 6：包裝固定 `zh-TW`），只是原排在 D 組；leader 裁定由 B 組提前建立 `tests/zh-text/remote-transfer.ts`（暫只含 `buildRemoteHistoryCsv` 包裝，直接回傳原物件以保留不可列舉的 `unauthorized`）並只改該 import（`d071b11`），D 組再擴充其餘匯出。未超出第 5 項授權。
13. **【leader 裁定】B～F 組期間 `hardcodedHan.test.ts` 兩個 it 會紅，到 G 組轉綠**：B 組新增含漢字的 `csv-vocabulary.zh-TW.ts`（永久項目由 G 組 8.2 新增），且已清空漢字的檔案其 `removeIn: "i18n-matchmaker-data"` 項目會被過期檢查判紅。Decision 11 ③ 只考慮了「提前移除項目」的紅燈，漏了過期檢查與新檔兩種；依現行設計維持到 G 組一次處理（8.1 的真紅燈不受影響），各組驗收以單檔測試與兩段型別檢查為準（tasks 各組本就未要求全套綠燈），全套 `pnpm test` 只在 §10 驗收。Stop hook 只跑 tsc，不受影響。
14. **【結案：coordinator 裁定授權，已併入變動清單第 5 項；第 7～8 行直接匯入 `./roster-csv` 屬現況、不改】`remote-transfer.test.ts` 第 294 行的手寫解析結果與 Decision 3 衝突**：C 組 4.3 把 `ParseRosterCsvResult` 逐列錯誤的 `reason` 改為 `MessageDescriptor` 後，該檔「預覽含錯誤列時不送出任何請求並回傳錯誤」以型別 `OkPreview` 手寫 `errors: [{ row: 2, column: "名稱", reason: "不可為空" }]`，`pnpm -r exec tsc --noEmit` 報 TS2322（執行期仍綠，`importRemoteRoster` 只看 `errors.length`）。變動清單第 5 項只授權該檔的 import，且本檔「`toEqual` 逐檔 grep」一段斷言「欄位不變」，漏看了此手寫 fixture；另該檔第 7～8 行仍直接匯入 `./roster-csv` 的 `applyRosterImport`、`parseRosterCsv` 與型別，也不在第 5 項的列舉內（目前執行期與型別皆無礙，僅記錄）。建議：授權第 5 項追加「第 294 行 `reason` 改為 `{ key: "rosterCsv.reasonName" }`」（it 名稱與斷言不動）。主 worktree 目前因此 tsc 紅（唯一一筆），Stop hook 會擋。
15. **【結案：coordinator 裁定採 (a)，已併入變動清單第 1 項；先改測試期望值看紅再改實作，見 tasks 4.3 附註】`applyRosterImport` 開發者錯誤改英文與變動清單第 1 項衝突**：tasks 4.3 與 Decision 3 要求該錯誤改英文，但既有 `roster-csv.test.ts` 第 651、667 行以中文正規式 `/id 數量（1）.*可新增列數量（2）/`、`/id 數量（3）.*可新增列數量（1）/` 斷言錯誤訊息；第 1 項只授權改 import。C 組 Implementer 因此保留中文（`roster-csv.ts:320`，既有測試全綠），4.7 逐組掃描仍列出該行，G 組 8.1 移除 `roster-csv.ts` 的 `removeIn` 項目後 `hardcodedHan.test.ts` 會紅。兩條路：(a) 授權第 1 項追加「第 651、667 行正規式改為英文訊息的對應片段」，C 組再改英文；(b) 開發者錯誤維持中文，G 組改把 `roster-csv.ts` 登記為逐檔永久項目（`removeIn: null`，理由：不顯示給使用者的開發者錯誤），並同步修正 Decision 3 與 tasks 4.3／8.2。leader 傾向 (a)（Decision 3 原意、允許清單只減不增）。
16. **【leader 停點紀錄，已依 14、15 裁定恢復】**：C 組 4.1～4.6 已 commit（`5e697a7`、`8d6d9ee`、`ea6b987`、`3c6d9dd`、`3948b5f`、`252ded5`），尚未經 Stage 1／Stage 2 審查、tasks.md 未勾選；因 14、15 屬「既有測試超出變動清單授權」的停止條件，leader 停在 C 組審查前，待裁定後續跑：依裁定補 C 組修正 commit → Stage 1（sonnet）→ Stage 2（opus）→ 勾選 4.1～4.7 → D～G 組 → §9、§10.1～10.5。
17. **【leader 記錄，E 組 apply 期】Decision 8 的實測前提有誤：zh-TW 日期與時間之間是細空白**：本機 Node 22.22.2（ICU 78.2）`new Intl.DateTimeFormat("zh-TW", {…, hourCycle: "h23"})` 輸出 `2026/03/04\u200905:06`（U+2009），不是 Decision 8 記載的半形空白；`en` 為 `03/04/2026, 05:06`（半形空白）。`HistoryRecordCard` 因此以 `.replace(/[\u2009\u202f\u00a0]/g, " ")` 把 ICU 的窄空白統一換回半形空白，zh-TW 輸出與既有手寫格式 `YYYY/MM/DD HH:mm` 逐字相同（spec「中文語系的對戰時間格式不變」）；CSV 日期欄為 `YYYY-MM-DD`、時間另一欄，E2E 同步點 `matchmaker-data-transfer.spec.ts` 只取 `<time>` 前 10 字並把 `/` 換成 `-`，不受此空白影響（E 組 Stage 2 更正）；拿掉正規化時中文 regression guard「中文語系的對戰時間仍為 YYYY/MM/DD HH:mm」轉紅。瀏覽器內建 ICU 版本不同，正規化讓輸出不依 ICU 版本漂移。
18. **【leader 記錄】統計表格的水平捲動屬既有設計**：`components/ui/table.tsx` 的 `relative w-full overflow-x-auto` 容器在 main 即存在，英文欄名較長時只在表格容器內捲動、不撐開頁面；教訓 ⑥「不用 `overflow-x-auto`」指不得新增此類容器遮蔽溢出，本棒未新增。**E2E 的窄螢幕掃描（verify 第 1 輪更正，原文「320px 掃描」與當時實作不符——當時只有 375px，且只查右緣）**：helper `findOverflowingControls(scope)`（原名 `findControlsBeyondViewport`，只收 `page`）掃 `"button, a, [role=combobox]"`，寬度為 0 的元素略過，同時回報「右緣超出 `document.documentElement.clientWidth`」與「`scrollWidth > clientWidth`（文字撐出框外）」兩種；歷史頁、統計頁（既有 test「英文語系的歷史頁與統計頁顯示英文且不溢出手機寬度」）在 375px 掃 `header`、區段導覽（`[data-section-nav]`，在 `main` 之外）與 `main`——改用此 helper 後該 test 多檢查文字溢出、可視寬度改為不含捲軸；範圍自「全頁」收窄是為排除 Next 開發工具（verify 第 2 輪 S1：其按鈕位於 open shadow root，`scrollWidth 40 > clientWidth 32` 屬開發工具本身），產品控制項仍全數在範圍內；新 test「英文語系的資料頁與對戰頁匯出按鈕列在 320 與 375 寬度下不溢出」在 320、375 各掃資料頁 `main` 與對戰頁產生本輪後的匯出按鈕列（「Export JPG」「Print PDF」的共同父層），寫法比照 L5 `matchmaker-play.spec.ts` 的 `findOverflowingControls`。掃描對象不含表格（`PlayerStatsTable` 內沒有按鈕或連結）。
19. **【leader 記錄，F 組 apply 期】畫布英文字寬（教訓 ⑧）與 Decision 7 估值更正**：以 Noto Sans TC 可變字型（wght 700／400）逐字查 hmtx 字寬計算，畫布寬 800px：英文最長標題「Pickleball Matchmaker · Round 99 · Doubles」32px 粗體約 **731px**（Decision 7 估 650px 偏低；「· Singles」約 717px；Round 999 再多約 18px），現行中文標題約 481px；「Court 99」20px 粗體約 84px、「99 : 99 · Team 2 wins」16px 約 163px（場地列左右合計約 247px，可用 768px）；「Not finished」16px 約 91px；替代姓名 22px 粗體約 155px（球員格可用 352px，既有 `maxWidth` 壓縮）。**策略**：標題 `fillText` 維持無 `maxWidth`、不截斷不換行（餘裕約 69px），由合併前 E2E（visual-export 最後一個 Scenario 以畫布字型 `measureText` 確認不超出）守門；球員名沿用既有 `maxWidth` 壓縮。若日後標題加長或字型回退成更寬字型，再於標題 `fillText` 加 `maxWidth = 畫布寬 − 2 × 水平留白`（屬 `scene-canvas.ts` 例外層新邏輯，需另立 change）。
20. **【leader 記錄，G 組 apply 期】Decision 9 的永久項目 `reason` 改以英文書寫**：Decision 9 列出的中文 `reason` 逐字寫入 `i18n/hardcoded-han-allowlist.ts` 後，`hardcodedHan.test.ts`「原始碼中寫死的漢字都在允許清單內」轉紅——掃描範圍含 `i18n/` 目錄、允許清單檔本身不在清單內（`nextjs-pickball/CLAUDE.md`「寫死漢字守門」已明訂 `reason` 用英文）。實作改為語意等價的英文：「File-format vocabulary of the zh-TW CSV; import must recognize Chinese headers and gender spellings under any UI locale, so it is data rather than UI copy, like labels.ts as a zh-TW reference」。8.1 的斷言只要求 `reason.trim()` 非空，不受影響；不為此豁免允許清單檔、不改既有測試。
21. **【leader 記錄，G 組 apply 期】test-plan「next-intl 邊界」指令的輸出**：指令並非無輸出——`nextjs-pickball/hooks/useRecordingSession.ts` 真實匯入 `useTranslations`（main 既有，commit `6960c634`；主 spec scoreboard-recording 明定由該 React hook 以 `recording.caption` 翻譯，屬 React hook 而非 `nextjs-pickball/CLAUDE.md` 所限的「純函式」），其餘命中皆為註解或守門測試中的字樣。本棒新增的 `lib/matchmaker/csv-vocabulary*.ts` 與 `tests/zh-text/csv-vocabulary.ts` 均無匯入。該列預期值寫成「無輸出」過嚴，屬 test-plan 措辭問題，不屬本棒範圍。

## Verify 處置紀錄

### 第 1 輪（0／2／7）

- **W1（spec 與主 spec 舊名對應）** `930fb853`：data-transfer「英文語系的資料工具頁」加「主 spec 所稱 `REMOTE_TRANSFER_MESSAGES.*`、`LOCAL_IMPORT_MESSAGES.*` 即對應 key 的 `zh-TW` 值（常數見 `tests/zh-text/`）」；「名單 CSV 匯入同時接受中英標題」加 `parseRosterCsv`「繁體中文原因」的對應；visual-export ADDED 加「匯出內容的組成」具名常數改由注入文字物件提供、`buildExportScene` 輸入為回合、名單與文字物件。主 spec 已查證兩個舊名皆存在（`LOCAL_IMPORT_MESSAGES` 在 data-transfer 主 spec 出現多次；user-data-sync 主 spec 只有 `REMOTE_TRANSFER_MESSAGES`）。原擬放的「匯入匯出結果以翻譯 key 回傳」本文已 483 字，加句必超過 500，改放「英文語系的資料工具頁」並把該條「`messages/en.json` 的 `matchmakerData` namespace」縮為「`matchmakerData` namespace」騰字數；Decision 10 補「落實」段。四條本文 495／425／500／484 字，`openspec validate --strict` 通過。
- **W2（E2E 窄螢幕）** `1726e9b0`：新增 test「英文語系的資料頁與對戰頁匯出按鈕列在 320 與 375 寬度下不溢出」；helper 改名並擴充為 `findOverflowingControls(scope)`（右緣超出 `document.documentElement.clientWidth`＋`scrollWidth > clientWidth`），既有歷史／統計 test 隨之變嚴（Open Questions 18 已更正並註明）；test-plan 補列（`39b5a850`）。
- **S1（U+00B7 字寬）**：只記錄，見 Risks 新增條目（`39b5a850`）。
- **S2（英文 CSV 比分）** `1726e9b0`：CSV test 依標題取 Score 欄，斷言為 `11–7`、`11–9`（en dash）且不符合 `/\d+:\d+/`（只看比分欄，時間欄本為 `HH:mm:ss`）。
- **S3（水平捲動基準）** `1726e9b0`：`expectNoHorizontalScroll` 改以 `document.documentElement.clientWidth` 比較；Decision 12 同步（`39b5a850`）。
- **S4（畫布左右緣）** `1726e9b0`：`fillText` 包裝另記 `x`、`textAlign`、`maxWidth`，依對齊推算左右緣皆在 `[0, 畫布寬]`，場地表頭左對齊標示（x = 16）右緣 < 右對齊狀態（x = 784）左緣，至少檢查一組。
- **S5（文件數字與標註）** `39b5a850`：proposal 新增單元測試檔數改為 25（`git diff main --name-only --diff-filter=A` 實數）、E2E 條數改為 6；test-plan「英文語系的雲端附加確認依筆數使用單複數且按鈕為英文」改標 regression guard（與 tasks D 組紀錄一致）；test-plan 指令驗收與 tasks 10.6 的條數改為 6。
- **S6（過時註解）** `a2af1a3d`：`lib/matchmaker/roster-csv.ts` 標題 trim 註解改為 `findHeaderIndex`（`findIndex` 以小寫比對所有語系的欄名）；`tests/e2e/specs/matchmaker-data-transfer.spec.ts` 5～6 行依授權限制不改。
- **S7（雲端 JSON 匯出失敗英文）** `c710650d`：`JsonBackupSection.en.test.tsx` 新增 it「regression guard：英文語系的雲端 JSON 匯出在後端失敗時顯示英文訊息」（加入即綠；mutation：元件改顯示 `historyCsvFetchFailed` 即紅，已還原）；加在既有英文測試檔，新增單元測試檔數不變；test-plan 補列（`39b5a850`）。
- E2E 一律未執行（只做 tsc 與 `--list`：`matchmaker-data.spec.ts` 6 條 `[i18n]`），新斷言的純邏輯（左右緣推算、比分欄擷取）另以 /tmp 的 node 腳本做 mutation 確認會轉紅；全瀏覽器執行留待合併前 gate（tasks 10.6）。

### 第 2 輪（0／1／4）

coordinator 直接修正（同一 commit）。第 1 輪七項處置經第 2 輪逐條確認皆已落地且正確。

- **W-1（資料頁量測時機）**：清除區塊不看儲存模式、伺服器輸出就有，以它可見當作「區塊都渲染完成」會在 JSON／歷史 CSV／名單 CSV 三區塊仍為 `pending`（只顯示同步狀態提示）時就量，部分空轉。改為逐一等「Export JSON」「Choose a backup file…」「Export CSV」「Choose a CSV file…」「Clear data on this device」五顆按鈕可見；test-plan 同步。
- **S1（掃描範圍含 Next 開發工具）**：歷史頁、統計頁的 `findOverflowingControls(page)` 改為 `page.locator("header, main")`。合併前 gate 首跑時 `i18n` 正因此失敗：開發工具按鈕「Open Next.js Dev Tools」位於 open shadow root，Playwright 的 CSS 選擇器會穿透，其 `scrollWidth 40 > clientWidth 32`（以 node playwright 對 gate 的 dev server 實測確認）；不是產品元件溢出。
- **S2（design 畫布記錄描述）**：「測試策略」的 `fillText` 記錄欄位改為與實作相同（`text, x, textAlign, width, maxWidth, canvas.width`）。
- **S3（「主 spec 所稱」的範圍）**：data-transfer delta 那句的語意也適用於 user-data-sync 主 spec 對 `REMOTE_TRANSFER_MESSAGES.unauthorized` 的引用（該 capability 無 delta，不另改 spec）；產品程式碼 `components/matchmaker/local-import-view.ts` 的 `LOCAL_IMPORT_MESSAGES` 是 descriptor 表，與 `tests/zh-text/` 同名的中文字串常數意義不同。
- **S4（驗收標註）**：data-transfer delta Scenario「英文語系的雲端附加確認依筆數使用單複數」的驗收行補「（regression guard）」，與 test-plan 一致。

### 第 3 輪（0／1／1）

coordinator 直接修正（同一 commit）。第 2 輪五項處置經第 3 輪逐條確認皆已落地。

- **W-1（區段導覽被排除）**：第 2 輪 S1 把歷史頁、統計頁的掃描範圍改為 `header, main` 時，連帶排除了位於 `main` 之外的對戰分配區段導覽（`MatchmakerTabs` 的 `nav[data-section-nav]`）。改為 `page.locator("header, [data-section-nav], main")`（屬性不隨語系變）；test-plan 與 Open Questions 18 的「全頁」改為實際範圍並註明排除開發工具的理由。
- **S-1（畫布記錄的寬度）**：design「測試策略」的 `canvas.width` 改為「`canvas.width ÷ 目前縮放`」（邏輯寬度），與實作 `this.canvas.width / this.getTransform().a` 一致。

### 第 4 輪（0／0／0）

第 3 輪兩項處置經確認正確（`[data-section-nav]` 在歷史、統計頁各一個且位於 `main` 之外；`header, [data-section-nav], main` 不重疊、不重複計數、不含 Next 開發工具）；delta 驗收錨點 45 項逐字存在。無待修項目。

verify 各輪：0／2／7 → 0／1／4 → 0／1／1 → 0／0／0。
