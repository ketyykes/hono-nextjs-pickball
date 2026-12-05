# Design: core-error-codes

## Context

- 本 change 是雙語系九棒的 L3（repo root `i18n-runbook-l1-l9.md`「L3 core-error-codes」），依決策 **D5**：核心錯誤加穩定錯誤碼（必要時帶參數），既有中文 `message` 原樣保留；前端依錯誤碼取當前語系文案，查不到退回 `message`；API 語言中立。
- L1（`i18n-routing-foundation`，2026-12-05 封存）已備妥 next-intl、`messages/{zh-TW,en}.json`、`CLIENT_NAMESPACES`＋`pickMessages`、全域測試替身（`setTestLocale("en")`）、`messages.test.ts`（key 與 ICU 參數一致、en 不含中日韓字元）、`hardcodedHan` 守門與允許清單。慣例以 `nextjs-pickball/CLAUDE.md`「多語系（i18n）」為準。
- 盤點基準：`main@9b992d7`（2026-12-05）。
- **執行順序（coordinator 2026-12-05 裁定）：L2（`i18n-site-shell`）先合併封存，本棒後做**。apply 以 L2 合併後的 `main` 為底：L2 會建立 `app/[locale]/matchmaker/layout.tsx` 的巢狀 provider、定義 `CLIENT_NAMESPACES.matchmaker = ["sync"]`，並 MODIFIED 主 spec `i18n`「client 元件只收到所需的 namespace」、ADDED「非 React 模組以翻譯 key 回傳使用者文案」。本棒的 i18n delta 以 propose 當下 L2 delta 的文字為底撰寫，apply §1.2 再以 L2 封存後的主 spec 原文重寫兩條 MODIFIED。

**現況（實測）**

1. `matchmaker/round.ts` 的八個純函式**早已**回傳 `{ ok: false, code, message }`，`code` 是 kebab-case、只在各函式內唯一的判別值（`empty-roster`、`scoring-started` 等）。它不能直接當翻譯 key：
   - `scoring-started` 同時是 `setTargetScore` 與 `setTimerDuration` 的代碼，但兩則訊息不同；
   - `match-not-found` 同時屬於 `submitScore` 與 `swapMatchPlayer`；
   - `hooks/useRoundStore.ts`、`hooks/useRemoteRoundStore.ts` 會**借用核心代碼搭配自己的訊息**（例如 `code: "scoring-failed"` 配「雲端資料尚未載入完成，請稍後再試。」，`code: "empty-roster"` 配同一句），若前端依 `code` 查表，這些失敗會被翻成錯的句子，中文也會變；
   - 既有測試釘住這些值：`hooks/useRemoteRoundStore.test.tsx` 斷言 `code` 為字面值 `"empty-field"`、`"scoring-failed"`；後端 `score-repository.ts` 以 `VALIDATE_SCORE_FAILURE_CODE` 決定 400／409。
2. 後端的錯誤回應早已語言中立：body 一律 `{ error: <API_ERROR_CODES> }`，`hono-pickball/src/**` 的中文只有 3 處 `throw`／`console.error`（設定缺漏與 log），不會進回應。唯一轉送核心失敗的端點是 `POST /api/matchmaker/round/matches/:matchId/score`，但它把七種核心失敗壓成 `INVALID_BODY`／`VERSION_CONFLICT`，具體原因遺失。
3. 前端讀錯誤回應的唯一入口 `lib/sync/api-client.ts` 的 `requestJson` 不解析錯誤 body，只依狀態碼分類；雲端模式送出比分前，`useRemoteRoundStore` 先以同一個核心 `submitScore` 預測，所以使用者看到的比分錯誤一律來自前端的核心呼叫，不是後端回應。
4. 前端顯示核心錯誤的地方：
   - 回合類：只有 `app/[locale]/matchmaker/page.tsx` 的四個處理函式（`handleGenerate`、`handleReset`、`handleSubmitScore`、`handleSwapPlayer`）把 `result.message` 放進 state，再交給 `role="alert"` 區塊與 `MatchStage`→`CourtCard`／`ScoreEntry`。`setTargetScore`、`setTimerDuration`、`startTimer` 的失敗結果沒有被顯示（`RoundControls` 忽略回傳值）。
   - 匯入匯出類：`TRANSFER_MESSAGES` 經 `lib/matchmaker/{backup,roster-csv,transfer-storage}.ts` 包成 `{ ok: false, message }`，由 `components/matchmaker/{JsonBackupSection,RosterCsvImportSection}.tsx` 顯示。`lib/matchmaker/transfer-storage.test.ts` 對這些結果做了 5 處 `toEqual({ ok: false, message })` 的完整比對。
5. `allocation.ts`、`rating.ts` 的 `throw new Error(中文)` 只有 `round.ts` 呼叫，且都在 `try/catch` 內被轉成 `round.invalidCourtCount`／`score.scoringFailed`，不會到達畫面。

## Goals

- 核心套件每一則**會顯示給使用者**的錯誤都有語言中立的穩定錯誤碼，訊息含變數者另有語言中立的參數；既有 `code`、`message` 逐字不變。
- 錯誤碼的命名規則定案，L4～L6 照用。
- 後端轉送核心失敗時，回應帶該錯誤碼。
- 前端有一個「依錯誤碼取當前語系文案、查不到退回 `message`」的單一入口，`errors` namespace 與核心錯誤碼一一對應，中文值與核心訊息逐字相同。
- 對戰頁的回合錯誤在 `/en` 顯示英文；`/` 的畫面零變化。
- `hardcodedHan` 允許清單中待本棒處理的兩個項目全部結案。

## Non-Goals

- 不翻譯 hooks 自行組成的失敗訊息（`useRoundStore` 的「目前沒有進行中的回合…」、`useRemoteRoundStore` 的「雲端資料尚未載入完成…」等）：屬 L5（`i18n-matchmaker-play`）。這些失敗沒有 `errorCode`，經 `describeError` 退回原訊息，行為與現在相同。
- 不接線匯入匯出錯誤的前端顯示（`lib/matchmaker/{backup,roster-csv,transfer-storage}.ts`、資料頁元件）：屬 L6，見「Decision: 前端接線只做對戰頁」。本棒只提供錯誤碼、參數函式與翻譯。
- 不把 `labels.ts` 的顯示標籤搬進翻譯檔，也不改它的內容（見「Decision: labels.ts 的處置」）。
- 不讓前端讀取後端錯誤 body 的 `code`（目前沒有需要，見「Decision: 後端回應的 code」）。
- 不翻譯只給開發者看的訊息（zod refine、不變式例外）與後端 log。
- 不修既有 E2E、不改 HTTP 狀態碼、不改資料格式，無 migration。

## 盤點表

> 盤點方式：`grep -rnP '[\x{4e00}-\x{9fff}]' packages/pickball-core/src` 排除註解行，再逐則追到前端／後端的使用處。行號以 `main@9b992d7` 為準。
> 共 48 則訊息＋15 個顯示標籤：**使用者可見 28 則**（全部配碼）、**開發者訊息 20 則**（不配碼）、`labels.ts` 標籤 15 個（另案處置）。

### 使用者可見（28 則，全部配碼）

| 檔案:行 | 常數／位置 | 訊息（節錄） | 顯示處 | errorCode | errorParams |
|---|---|---|---|---|---|
| `matchmaker/round.ts:43` | `EMPTY_ROSTER_MESSAGE` | 目前名單尚無任何參賽者… | 對戰頁 alert | `round.emptyRoster` | — |
| `round.ts:44` | `ALL_PAUSED_MESSAGE` | 目前所有參賽者皆為暫停出場狀態… | 對戰頁 alert | `round.allPaused` | — |
| `round.ts:50` | `insufficientPlayersMessage()` | 目前可出場人數不足以組成任何一場{單打/雙打}對戰（至少需要 N 人）… | 對戰頁 alert | `round.insufficientPlayers` | `{ format: MatchFormat, required: number }` |
| `round.ts:45` | `INVALID_COURT_COUNT_MESSAGE`（`createRound` 與 `resetIncompleteMatches` 共用） | 場地數設定不合法，請調整為 1 到 8 之間的整數… | 對戰頁 alert | `round.invalidCourtCount` | — |
| `round.ts:352` | `SCORING_STARTED_MESSAGE` | 本輪已有場次開始計分，目標分數不可再更改… | 目前未顯示（`RoundControls` 忽略），仍配碼 | `round.targetScoreLocked` | — |
| `round.ts:395` | `TIMER_SCORING_STARTED_MESSAGE` | 本輪已有場次開始計分，計時設定不可再更改… | 同上 | `round.timerLocked` | — |
| `round.ts:447` | `TIMER_NOT_CONFIGURED_MESSAGE` | 本輪尚未設定計時長度… | 同上 | `round.timerNotConfigured` | — |
| `round.ts:448` | `TIMER_ALREADY_STARTED_MESSAGE` | 本輪計時已經開始，無法重複開始。 | 同上 | `round.timerAlreadyStarted` | — |
| `round.ts:503` | `NO_ROUND_MESSAGE` | 目前沒有進行中的回合可以重排… | 對戰頁 alert | `round.noRoundToReset` | — |
| `round.ts:504` | `NO_PENDING_MATCH_MESSAGE` | 本輪已經沒有尚未開始的場次可以重排… | 對戰頁 alert | `round.noPendingMatch` | — |
| `round.ts:681` | `EMPTY_FIELD_MESSAGE` | 兩隊比分皆須填寫… | `ScoreEntry` alert | `score.emptyField` | — |
| `round.ts:682` | `INVALID_NUMBER_MESSAGE` | 比分須為有效的整數… | 同上 | `score.invalidNumber` | — |
| `round.ts:683` | `NEGATIVE_SCORE_MESSAGE` | 比分不可為負數… | 同上 | `score.negativeScore` | — |
| `round.ts:690` | `TIE_MESSAGE` | 非計時回合不得送出平局… | 同上 | `score.tie` | — |
| `round.ts:691` | `ALREADY_COMPLETED_MESSAGE` | 此場次已完成，無法再次送出比分。 | 同上 | `score.alreadyCompleted` | — |
| `round.ts:815` | `MATCH_NOT_FOUND_MESSAGE` | 找不到指定的場次，畫面可能已過期… | 同上 | `score.matchNotFound` | — |
| `round.ts:821` | `SCORING_FAILED_MESSAGE` | 評分計算發生非預期錯誤… | 同上 | `score.scoringFailed` | — |
| `round.ts:1096` | `SWAP_MATCH_NOT_FOUND_MESSAGE` | 找不到指定的場次，畫面可能已過期… | `CourtCard` 換人 alert | `swap.matchNotFound` | — |
| `round.ts:1099` | `SWAP_MATCH_NOT_PENDING_MESSAGE` | 該場次已開始計分或已完成，無法臨時換人。 | 同上 | `swap.matchNotPending` | — |
| `round.ts:1101` | `SWAP_OUT_PLAYER_NOT_IN_MATCH_MESSAGE` | 指定要換出的球員不在這場對戰中… | 同上 | `swap.outPlayerNotInMatch` | — |
| `round.ts:1103` | `SWAP_IN_PLAYER_NOT_RESTING_MESSAGE` | 指定要換入的球員目前不在本輪休息名單中… | 同上 | `swap.inPlayerNotResting` | — |
| `round.ts:1106` | `SWAP_IN_PLAYER_NOT_ACTIVE_MESSAGE` | 指定要換入的球員目前為暫停出場狀態… | 同上 | `swap.inPlayerNotActive` | — |
| `matchmaker/transfer-types.ts:32` | `TRANSFER_MESSAGES.invalidJson` | 備份檔案的內容不是合法的 JSON 格式… | 資料頁（接線屬 L6） | `transfer.invalidJson` | — |
| `transfer-types.ts:34` | `.unsupportedVersion` | 備份檔案的版本不受目前系統支援… | 同上 | `transfer.unsupportedVersion` | — |
| `transfer-types.ts:40` | `.invalidStructure` | 備份檔案的內容不符合預期的結構… | 同上 | `transfer.invalidStructure` | — |
| `transfer-types.ts:44` | `.localStorageUnavailable` | 此瀏覽器目前無法使用 LocalStorage 儲存空間… | 同上 | `transfer.localStorageUnavailable` | — |
| `transfer-types.ts:47` | `.quotaExceeded` | 寫入本機儲存空間時已超出瀏覽器的容量上限… | 同上 | `transfer.quotaExceeded` | — |
| `transfer-types.ts:53` | `.missingRosterCsvHeaders()` | CSV 標題列缺少必填欄位：{欄位}… | 同上 | `transfer.missingRosterCsvHeaders` | `{ headers: string }`（以「、」連接） |

`setTargetScore` 等四則目前沒有顯示處，仍配碼：它們是使用者動作的失敗結果、核心不知道呼叫端會不會顯示，日後顯示時不必再回頭改核心；排除它們反而要在命名規則裡多一條例外。

### 開發者訊息（20 則，不配碼）

| 檔案:行 | 訊息 | 為何不顯示 |
|---|---|---|
| `matchmaker/allocation.ts:24` | 場地數需為 1 到 8 之間的整數…（`throw`） | 唯一呼叫端 `round.ts` 在 `try/catch` 內轉成 `round.invalidCourtCount` |
| `matchmaker/rating.ts:83`、`:94`、`:104`、`:114`（`:70` 為共用句尾） | 隊伍人數、rating 範圍、gamesPlayed、重複 id（`throw`） | 唯一呼叫端 `submitScore` 在 `try/catch` 內轉成 `score.scoringFailed` |
| `matchmaker/round-types.ts:85`、`:92`、`:99`、`:107` | completed 場次必須帶有 scores／winner／completedAt／after | `RoundSchema` 的 refine，用於判定讀回的資料損毀；前端只看 `success`，不顯示 issue |
| `api/players.ts:32` | players 內的 id 不可重複 | zod refine；後端 `invalidBodyHook` 只回 `INVALID_BODY`，不回 issue |
| `api/history.ts:21` | from 不得大於 to | 同上 |
| `api/import.ts:11`、`:28`、`:33`、`:40`、`:55`、`:69`、`:191`、`:196`、`:200` | 獨立計分板的 matchId 必須為 null、id／matchId 不可重複、分槽須屬於未完成場次、匯入內容不可全部為空等 | 同上；前端 `backupToImportRequest` 也只用 schema 判斷是否合法 |

### `labels.ts`（15 個顯示標籤，另案處置）

`TEAM_LABELS`（2）、`FORMAT_LABEL`（2）、`DOUBLES_COMPOSITION_LABEL`（4）、`PLAYER_NOT_ON_ROSTER_LABEL`、`SWAP_PLAYER_LABEL`、`SWAP_PLAYER_NO_CANDIDATE_LABEL`、`ROUND_TIMER_OFF_LABEL`、`ROUND_TIMER_LOCKED_REASON`、`ROUND_TIMER_EXPIRED_MESSAGE`、`DRAW_LABEL`。
消費者：`components/matchmaker/{CourtCard,HistoryRecordCard,PlayerStatsTable,PrintSheet,RoundControls,RoundTimerBanner}.tsx`、`lib/matchmaker/{export-scene,history-csv}.ts`，以及核心 `round.ts`、`rating.ts`（訊息內嵌 `FORMAT_LABEL`）。既有測試 `CourtCard.test.tsx`、`PlayerStatsTable.test.tsx`、`RoundTimerBanner.test.tsx`、`RoundControls.test.tsx`、`export-scene.test.ts` 直接匯入這些常數當中文錨點。處置見下方 Decision。

## Decisions

### Decision: 錯誤碼命名為點分隔的 `<領域>.<原因>`

**Choice**：`CoreErrorCode` 為 `<領域>.<原因>`，兩段皆 lowerCamelCase，符合 `/^[a-z][a-zA-Z0-9]*\.[a-z][a-zA-Z0-9]*$/`。錯誤碼**本身就是** `errors` namespace 下的 key 路徑：`round.emptyRoster` ↔ `messages/*.json` 的 `errors.round.emptyRoster`（深度 3，符合 L1 的「各層 camelCase、深度 ≤ 3」）。
領域依「使用者在做什麼」分：`round`（產生、重排、目標分數與計時設定）、`score`（比分驗證與送出）、`swap`（臨時換人）、`transfer`（匯入匯出）。L4～L6 新增核心錯誤時沿用：先找既有領域，沒有才新增一個名詞領域（例如計分板若有核心錯誤用 `scoreboard.<原因>`）；原因以「發生了什麼」命名，不以函式名命名。
**同一句訊息、同一種下一步**共用一個錯誤碼（`round.invalidCourtCount` 由 `createRound` 與 `resetIncompleteMatches` 共用，對應核心本來就共用的 `INVALID_COURT_COUNT_MESSAGE`）；核心刻意分開的訊息常數則分開配碼（`score.matchNotFound` 與 `swap.matchNotFound` 文字相同但分開，沿用 `round.ts` 註解「避免兩個獨立失敗情境共用同一份文案而互相耦合」）。

**Rationale**：錯誤碼直接等於翻譯 key，沒有對照表會漂移；`t(errorCode)` 在 next-intl 的型別下會檢查 key 存在，`CoreErrorCode` 裡任何一個在 `zh-TW.json` 缺 key 都是 tsc 錯誤。與傳輸層的 `API_ERROR_CODES`（`INVALID_BODY` 等 SCREAMING_SNAKE）在外觀上就分得開：一個是「HTTP 這次失敗屬於哪一類」，一個是「業務上為什麼失敗」。

**Alternatives considered**：
- SCREAMING_SNAKE（`ROUND_EMPTY_ROSTER`）：要另維護「錯誤碼 → key」對照，且與 `API_ERROR_CODES` 外觀相同，後端 body 的 `error` 與 `code` 容易被混用。
- 直接沿用既有 kebab-case `code`：不唯一（`scoring-started`、`match-not-found`），而且被 hooks 借用（見 Context 1），查表會翻錯。
- 以函式名為領域（`createRound.emptyRoster`）：`round.invalidCourtCount` 這種共用訊息得拆成兩個 key、兩份翻譯；函式改名就得改翻譯檔。

### Decision: 新增 `errorCode`／`errorParams` 欄位，既有 `code` 不動

**Choice**：`round.ts` 的八個失敗結果介面各自新增 `readonly errorCode?: CoreErrorCode` 與 `readonly errorParams?: CoreErrorParams`；核心的每條失敗路徑都填 `errorCode`，只有 `round.insufficientPlayers` 填 `errorParams`。既有 `code`（kebab-case 判別值）、`message` 與各 `*_FAILURE_CODE` 常數不變。`transfer-types.ts` 不改 `TRANSFER_MESSAGES`，另匯出 `TRANSFER_ERROR_CODE`（與 `TRANSFER_MESSAGES` 同 key 的錯誤碼表）與 `missingRosterCsvHeadersParams(missing)`（回傳 `{ headers: missing.join("、") }`），由 L6 組進 `lib/matchmaker` 的失敗結果。

**Rationale**：附加欄位幾乎不破壞既有測試（兩支 round store 的測試只讀 `code`／`message`，沒有對失敗結果做完整 `toEqual`）；例外是 `round.test.ts` 第 1791 行以 `Object.keys(result).sort()` 完整比對 `score.tie` 失敗結果的鍵集合，propose 時漏看，apply 期經 coordinator 核可改期望值（「既有測試檔變動清單」第 2 項）；後端 `INVALID_BODY_CODES` 的判斷繼續用 `code`。

**`errorCode` 為什麼在型別上可選**：hooks 自己組失敗結果時用的是同一批介面（`CreateRoundResult` 等），若設為必填，本棒就得為 hooks 的「資料尚未載入」等訊息發明錯誤碼並翻譯——那是 L5 的範圍，而且不是核心錯誤。可選欄位讓 hooks 的失敗自然退回 `message`。「核心每條路徑都有填」改由 `packages/pickball-core/test/matchmaker/round-error-codes.test.ts` 逐路徑斷言（23 條路徑），漏填就紅。

**Alternatives considered**：
- 改既有 `code` 的值為新錯誤碼：要改 `useRemoteRoundStore.test.tsx`（字面值斷言）與後端分類，且 hooks 借用代碼的問題仍在。
- 巢狀 `error: { code, params }`：多一層、和既有 `code` 並列更難讀，對 L4～L6 沒有額外好處。
- 前端依 `message` 反查錯誤碼：帶參數的訊息反查不到，訊息一改就失效。

### Decision: 錯誤碼目錄放在 `api/errors.ts`，不新增模組

**Choice**：`packages/pickball-core/src/api/errors.ts` 新增 `CORE_ERROR_CODES`（28 個錯誤碼的 `as const` 唯讀陣列）、`CoreErrorCode`（其元素型別）、`CoreErrorParams`（`Readonly<Record<string, string | number>>`），並把 `ApiErrorBody` 擴為 `{ error: ApiErrorCode; code?: CoreErrorCode }`。`round.ts`、`transfer-types.ts` 以相對路徑 `../api/errors` 匯入。既有 `API_ERROR_CODES` 不動（`test/api/errors.test.ts` 斷言它恰為 5 鍵，不受影響）。

**Rationale**：`packages/pickball-core/CLAUDE.md` 規定「前後端共用的 API 契約（envelope、錯誤碼…）一律加在 `api/*`」，錯誤碼會出現在後端回應，屬契約。不新增模組就不必改 `test/module-boundary.test.ts` 的 `CORE_MODULES`（既有測試檔）。`api/errors.ts` 不匯入任何東西，`matchmaker → api/errors` 為單向、無循環。

**Alternatives considered**：
- 新模組 `errors/core-errors.ts`：要改 `module-boundary.test.ts`，換來的只是檔名好看。
- 各領域模組各自宣告、`api/errors.ts` 彙整：`api/errors.ts` 會反向匯入 `matchmaker/round.ts`（整個分配引擎），後端每個引用錯誤碼的地方都被拖進來。

### Decision: 參數只放語言中立的值

**Choice**：`errorParams` 的值只能是列舉值、數字或使用者資料（例如 CSV 欄位名），SHALL NOT 放已翻譯的字詞。`round.insufficientPlayers` 帶 `{ format: "singles" | "doubles", required }`，對戰方式的文字由翻譯檔以 ICU `select` 產生：
- `zh-TW`：`目前可出場人數不足以組成任何一場{format, select, singles {單打} doubles {雙打} other {{format}}}對戰（至少需要 {required} 人），請新增參賽者或恢復暫停者的出場狀態後再試一次。`
- `en`：`Not enough available players for a {format, select, singles {singles} doubles {doubles} other {{format}}} match (at least {required, plural, one {# player} other {# players}} needed). Add players or bring back players who are sitting out, then try again.`

`transfer.missingRosterCsvHeaders` 的 `headers` 是核心以「、」連接的欄位名字串。

**Rationale**：`FORMAT_LABEL` 是中文標籤，若當參數傳出去，英文句子裡會夾中文。ICU `select` 讓兩個語系各自決定詞形，且 `messages.test.ts` 的 ICU 參數一致性檢查天然涵蓋。

**已知權衡（留給 L6）**：`headers` 以「、」連接、欄位名本身是中文標題（`名稱`、`強度分數` 等）。在英文介面這句會夾中文欄位名與頓號；但在 L6 依 D4 讓 CSV 接受英文標題之前，使用者看到的必填欄位本來就是中文標題，所以暫時正確。L6 若改為依語系列出欄位名，可改由前端組參數（`TRANSFER_ERROR_CODE` 不變），屆時在 L6 design 記錄。

**Alternatives considered**：
- `errorParams` 允許陣列、由前端以 `Intl.ListFormat` 組字：`zh-TW` 的 `ListFormat` 最後一項用「和」，渲染結果會與核心訊息不同，違反「中文逐字相同」。
- 參數放 `formatLabel: "單打"`：英文介面夾中文。

### Decision: 只給開發者看的訊息不配碼

**Choice**：盤點表「開發者訊息」20 則維持原樣、不配碼、不翻譯。

**Rationale**：它們不會到達畫面（見盤點表每列的理由），配碼只會增加無人消費的 key；runbook 也明示「zod schema 內的開發者訊息未必需要 code」。若日後有某則要顯示給使用者，屆時在該 change 配碼。

**Alternatives considered**：把這些訊息改寫成英文以讓 `api/` 目錄脫離允許清單——違反 D5「既有中文 message 原樣保留」，且 log 與既有 `toThrow(/…/)` 斷言（`rating.test.ts`、`allocation.test.ts` 以中文 regex 比對）會失效。

### Decision: `labels.ts` 的處置——核心只給資料，標籤歸前端翻譯檔

**Choice**：
- 定案規則：**顯示標籤不屬於核心錯誤，核心不回傳翻譯 key**。消費者（元件與 `lib/matchmaker/{export-scene,history-csv}.ts`）在各自翻譯時，以核心給的列舉值（`format`、`doublesComposition`、`winner` 等）向前端翻譯檔取標籤：L5 負責 `CourtCard`、`RoundControls`、`RoundTimerBanner`，L6 負責 `HistoryRecordCard`、`PlayerStatsTable`、`PrintSheet`、`export-scene.ts`、`history-csv.ts`。
- 本棒**不改 `labels.ts` 的內容**，它在允許清單轉為永久逐檔項目，理由：① 既有 5 支測試直接匯入這些常數當中文錨點，移除會改到既有測試；② `round.ts`、`rating.ts` 的中文訊息內嵌 `FORMAT_LABEL`，D5 要求訊息逐字保留。它從此是「zh-TW 參考值」：前端翻譯檔的中文標籤 MUST 與它相同（由 L5／L6 各自加一致性斷言）。

**Rationale**：讓核心回傳 key（例如 `FORMAT_LABEL_KEY.singles = "labels.format.singles"`）會把前端翻譯檔的結構寫進核心，後端用不到；前端本來就拿得到列舉值。

**風險與補救**：`labels.ts` 永久允許後，`hardcodedHan` 不會發現元件「匯入核心中文標籤再渲染」——`/en` 可能殘留「單打」「第一隊」而守門不報。補救：寫進 runbook「跨 change 對齊提醒」（L5／L6 翻譯上述消費者時一併移除對 `labels.ts` 的匯入）；L9 的「`/en` 每個路由可見文字不含中日韓字元」E2E 是最後一道。**不加**「前端產品程式碼不得匯入 `@pickball/core/matchmaker/labels`」的守門測試（coordinator 2026-12-05 裁決，已記入 runbook「跨 change 對齊提醒」），由 L9 的 `/en` 無中日韓字元 E2E 兜底。

**Alternatives considered**：
- 本棒就把 15 個標籤搬進 `messages` 並改寫 8 個消費者：等於提前做掉 L5／L6 一半的元件，而且 `labels.ts` 仍因既有測試與核心訊息而必須保留中文。
- `labels.ts` 設 `removeIn: "i18n-matchmaker-data"`：L6 無法在不改既有測試的前提下清空它，屆時只能再改回永久。

### Decision: 單一入口為純函式 `describeError(t, error)`

**Choice**：新增 `nextjs-pickball/i18n/describe-error.ts`：

```ts
export interface DescribableError {
  readonly message: string;
  readonly errorCode?: CoreErrorCode;
  readonly errorParams?: CoreErrorParams;
}
export function describeError(t: ErrorsTranslator, error: DescribableError): string
// 有 errorCode 且 t.has(errorCode) → t(errorCode, errorParams)；否則 → error.message
```

`t` 由元件以 `useTranslations("errors")`（client）或 `getTranslations({ locale, namespace: "errors" })`（server）取得後傳入。核心的失敗結果、hooks 的失敗結果、日後 `lib/**` 的失敗結果在結構上都符合 `DescribableError`，不必轉換。`ErrorsTranslator` 的型別寫法由 apply §1 以 Context7 與 tsc 實測定案（候選：next-intl 匯出的翻譯函式型別限定 `"errors"` namespace；或自訂只含呼叫簽章與 `has` 的結構型別，並以 tsc 確認 `useTranslations("errors")` 與測試用的 `createTranslator({ namespace: "errors" })` 皆可指派）。`t.has` 為 next-intl 現行 API（Context7 `/amannn/next-intl` 已查證「Check message availability with t.has」）。

**Rationale**：
- 放 `i18n/`：該目錄是語系基礎建設，可以碰 next-intl 型別；`lib/**`、`hooks/**` 依規定不得匯入 next-intl。
- 與 L2 範式的關係：L2 定下「非 React 模組回傳翻譯 key（型別以 `import type` 自 `zh-TW.json` 推導），需插值時回傳 `{ key, params }`」，適用 `nextjs-pickball/lib/**`、`hooks/**`。核心套件不能引用前端翻譯檔的型別，所以核心改以自有的 `CoreErrorCode`（＝`errors` namespace 底下的相對 key）＋`errorParams` 表達同一件事，欄位名加 `error` 前綴是為了與既有 kebab-case `code` 並存（runbook「跨 change 對齊提醒」：錯誤碼由本棒定、L4～L6 照用）。前端顯示時兩種形狀各走各的入口：翻譯 key 由元件 `t(key, params)`，核心錯誤由 `describeError`。
- 純函式而非 hook：可同時用在 client 與 server、測試不必 `renderHook`；也不新增 `hooks/use*.ts`，免去 `pickleball-guide-page` hooks 歸屬清單的 delta。
- 退回 `message` 而非顯示 key：next-intl 預設在缺 key 時回傳 `errors.xxx` 路徑字串並報錯，對使用者比中文更糟；退回 `message` 正是 D5 的定案。

**Alternatives considered**：
- `hooks/useErrorMessage.ts`：要改主 spec 的 hooks 歸屬清單（`hooksInventory.test.ts` 會擋），且 server component 不能用。
- 讓核心直接依語系產生訊息：核心不知道語系，也不能匯入 next-intl。

### Decision: 前端接線只做對戰頁，匯入匯出留給 L6

**Choice**：本棒只改 `app/[locale]/matchmaker/page.tsx` 的四個處理函式：`setRoundError(result.ok ? null : describeError(tErrors, result))`，`submitError`／`swapError` 的 `message` 同理（`tErrors = useTranslations("errors")`）。state 仍存字串、`MatchStage`／`CourtCard`／`ScoreEntry` 不改。

**Rationale**：
- 對戰頁的失敗結果直接來自核心（或 hooks 原樣轉交），加一個呼叫即可，零測試修改。
- 匯入匯出路徑不在本棒做：① `lib/matchmaker/transfer-storage.test.ts` 有 5 處 `toEqual({ ok: false, message })`，替結果加 `errorCode` 就得改既有測試；② 該路徑的檔案（`lib/matchmaker/*`、`JsonBackupSection`、`RosterCsvImportSection`）在 runbook 屬 L6，其餘文案也要到 L6 才翻譯，本棒只接錯誤那一行在 `/en` 看不出效果；③ L6 依 D4 處理 CSV 標題雙語時會一併決定 `missingRosterCsvHeaders` 的參數來源。本棒先把錯誤碼、參數函式與 `errors.transfer.*` 翻譯備妥，L6 直接接上。
- 在 handler 內就轉成字串（而不是存失敗物件、render 時才翻）：語系切換會重新掛載 `[locale]` 以下整棵樹（runbook 技術設計基線），state 不會跨語系存活；存字串則子元件介面完全不變。

**Alternatives considered**：
- 一併改 `backup.ts`、`roster-csv.ts`（它們的測試只用 `toBe` 比對 `message`，可以加欄位），`transfer-storage.ts` 留給 L6：同一個 `JsonBackupSection` 會一半有碼一半沒碼，L6 仍要重做一次。coordinator 2026-12-05 裁決不採此案：`transfer.*` 的前端接線全部留給 L6。

### Decision: `errors` 追加進 L2 建立的 `matchmaker` 範圍

**Choice**（coordinator 2026-12-05 裁定，兩棒統一）：最終形狀為 `CLIENT_NAMESPACES.matchmaker = ["sync", "errors"]`。L2 先合併，由 L2 建立 `app/[locale]/matchmaker/layout.tsx` 的巢狀 `NextIntlClientProvider`（`pickMessages(messages, CLIENT_NAMESPACES.matchmaker)`，包住 `MatchmakerTabs` 與 `children`）並定義 `matchmaker: ["sync"]`；**本棒只在該陣列追加 `"errors"`**，不建立 `SHELL` 常數、不展開 `shell`、不改 `layout.tsx`。`errors` SHALL NOT 列入 `shell`、`login`、`scoreboard`。

**Rationale**：
- 對戰頁是 client component，`errors` 必須經上層 server 檔的 provider 送到 client；L2 的 provider 已涵蓋 `/matchmaker/*` 整個區段，L6 的資料頁接上 `transfer.*` 錯誤時也不必再改 provider。
- 不展開 `shell`：navbar 與本機備援 banner 在 `app/site-document.tsx` 的 provider 底下，不在 matchmaker provider 內；`SyncStatusNotice` 用的 `sync` 不在 `shell`。展開只會多序列化三個用不到的 namespace（L2 design Open Questions 3 的分析，coordinator 採納）。
- 巢狀 provider 整包取代上層：區段內 client 元件用到的 namespace 都必須列在 `matchmaker`；本棒新增的使用者只有對戰頁的 `useTranslations("errors")`。
- 計分板（`scoreboard` 範圍）本棒不顯示核心錯誤；L4 若需要再由 L4 追加。
- `layout.tsx` 已呼叫 `setRequestLocale`，provider 由 L2 建立並驗證靜態產出；本棒只改陣列內容，tasks 仍以 build 路由表確認 ● 不退化。

**Spec 寫法**：L2 以 MODIFIED 改寫主 spec「client 元件只收到所需的 namespace」並列舉各範圍內容；本棒同樣以 MODIFIED、在 L2 的文字上把 `matchmaker`（`sync`）改為（`sync`、`errors`），保留 L2 的全部 Scenario，再加兩個 Scenario（登記表單元測試、HTML 序列化 E2E）。不另立 ADDED Requirement，否則主 spec 會出現兩處對 `matchmaker` 範圍內容的敘述而互相矛盾。

**已知權衡**：propose 當下 L2 的該 Requirement 本文為 494 字，本棒追加「、`errors`」後為 503 字，略超過 openspec 的 500 字建議。MODIFIED 在 change 層級的 `validate --strict` 不檢查長度，但 archive 後主 spec 的 strict 驗證會對它報 `REQUIREMENT_TOO_LONG`（`i18n` 主 spec 本來就因 Purpose 佔位而 strict 失敗）。本棒不自行改寫 L2 的句子；§1.2 以 L2 封存後的原文重寫後量字數，仍超過 500 時回報 coordinator 裁定（接受該 warning，或由 coordinator 核可的最小措辭精簡）。

**Alternatives considered**：
- `errors` 放進 `shell`：每一頁（含首頁、測驗）的 HTML 都多一份錯誤翻譯，違反 L1「每頁只傳該頁 namespace」。
- 本棒自建 provider 並以 `[...SHELL, "errors"]` 定義（propose 初稿）：與 L2 重複建立 provider，且多送三個用不到的 namespace；已由 coordinator 裁定不採。

### Decision: 後端回應的 `code`

**Choice**（coordinator 2026-12-05 核可，含 `matchmaker-score.test.ts` 一處既有測試修改）：`score-repository.ts` 的 `SubmitScoreOutcome` 改為 `{ kind: "invalid"; code?: CoreErrorCode } | { kind: "conflict"; code?: CoreErrorCode } | { kind: "ok"; … }`（`code` 可選：核心失敗結果的 `errorCode` 在型別上是可選的，核心每條路徑都有填由 `round-error-codes.test.ts` 保證，後端不另做非空斷言）：核心失敗時帶 `result.errorCode`，回合不存在、版本不符、整批守衛失敗、歷史主鍵衝突時不帶。`routes/matchmaker.ts` 依此回 `{ error, code }` 或 `{ error }`；400／409 的判斷與既有 `INVALID_BODY_CODES` 相同。前端不讀這個欄位。

**Rationale**：runbook 範圍明列「後端把 code 帶進錯誤回應」；目前 API 雖已無中文，但核心失敗的具體原因在回應中遺失，帶上錯誤碼後 API 消費者（含日後的前端或除錯）能以同一份 `errors` 翻譯顯示，而不必另造錯誤碼。只有這一個端點會遇到核心失敗結果，其他端點的錯誤都不是核心造成，不帶 `code`。

**Alternatives considered**：
- 不改後端（現有 `error` 已語言中立）：可省下 `matchmaker-score.test.ts` 一處既有測試修改，但核心失敗原因仍在 API 邊界遺失，且與 runbook 範圍不符。coordinator 2026-12-05 裁決採「附加」。

主 spec `round-lifecycle`「回合與送出比分的雲端 API」步驟 2 與 Scenario「比分格式錯誤回 400、場次狀態不符回 409」只規定狀態碼與 `error`，本棒附加 `code` 不與之牴觸，故不 MODIFIED 該 Requirement；新規則以 ADDED 寫在定義 `ApiErrorBody` 的 `user-data-sync`。
- 每個錯誤回應都帶 `code`：非核心錯誤沒有對應的核心錯誤碼，只能重複 `error` 的值，沒有資訊量。

### Decision: `hardcodedHan` 允許清單收窄為 9 個逐檔永久項目

**Choice**：刪除 `packages/pickball-core/src/api/`、`packages/pickball-core/src/matchmaker/` 兩個 `removeIn: "core-error-codes"` 的目錄項目，改為下列 9 個 `removeIn: null` 的逐檔項目（`reason` 用英文，`i18n/` 本身在掃描範圍內）：

| path | reason |
|---|---|
| `packages/pickball-core/src/api/import.ts` | `Developer-facing zod refine messages; the API responds with INVALID_BODY only and never returns these texts` |
| `packages/pickball-core/src/api/history.ts` | 同上 |
| `packages/pickball-core/src/api/players.ts` | 同上 |
| `packages/pickball-core/src/matchmaker/round-types.ts` | `Developer-facing RoundSchema refine messages used to detect corrupted data; never displayed` |
| `packages/pickball-core/src/matchmaker/allocation.ts` | `Invariant error caught by round.ts and reported as round.invalidCourtCount; never displayed` |
| `packages/pickball-core/src/matchmaker/rating.ts` | `Invariant errors caught by submitScore and reported as score.scoringFailed; never displayed` |
| `packages/pickball-core/src/matchmaker/round.ts` | `Core keeps zh-TW failure messages (decision D5); the UI translates them through errorCode` |
| `packages/pickball-core/src/matchmaker/transfer-types.ts` | `Core keeps zh-TW transfer messages (decision D5); the UI translates them through TRANSFER_ERROR_CODE` |
| `packages/pickball-core/src/matchmaker/labels.ts` | `zh-TW reference labels: existing tests import them as anchors and core messages embed FORMAT_LABEL; UI labels come from messages` |

`matchmaker/` 下其他 9 個檔（`allocation-types`、`candidates`、`duplication`、`history`、`history-range`、`pairing`、`rating-math`、`rating-types`、`types`）、`api/` 下其他 5 個檔與 `scoreboard/` 3 個檔目前沒有漢字，收窄後若有人在其中寫入中文就會被守門擋下。

**Rationale**：核心保留中文是 D5 的定案（不是未完成），所以這些項目是永久的；用逐檔項目而非把目錄項目改成 `null`，才不會讓整個核心目錄永久免檢。主 spec「只減不增」原文為「不得新增項目」，逐檔項目在字面上是新增，因此以 delta MODIFIED 改成以**涵蓋範圍**判定（範圍由 2 個目錄的全部檔案縮小為 9 個檔），並新增 `nextjs-pickball/i18n/hardcoded-han-core.test.ts` 固定「核心項目必為逐檔、永久、恰為這 9 個」。`hardcoded-han-allowlist.ts` 陣列上方的註解「只減不增：…不得新增或放寬」同步改為涵蓋範圍的說法（產品檔註解，非測試）。

**Alternatives considered**：
- 兩個目錄項目改 `removeIn: null`：項目數不變，但等於永久放寬整個核心目錄。
- 把開發者訊息改成英文以減少項目：見「只給開發者看的訊息不配碼」的 Alternatives。

### Decision: 測試位置與 TDD 紅燈來源

**Choice**：
- 核心新行為的測試放 `packages/pickball-core/test/`（`test/api/core-error-codes.test.ts`、`test/matchmaker/round-error-codes.test.ts`、`test/matchmaker/transfer-error-codes.test.ts`），**不搬也不改**前端原位的 `lib/matchmaker/{round,allocation,rating,backup,…}.test.ts`（root `CLAUDE.md`：被搬入核心的模組，其既有測試刻意留在前端原位）。
- 後端新測試 `hono-pickball/test/matchmaker-score-error-code.test.ts`（可派 `hono-test-writer`）；既有 `matchmaker-score.test.ts` 只改一處（見下節）。
- 前端新測試：`i18n/describe-error.test.ts`、`i18n/core-error-messages.test.ts`、`i18n/client-namespaces.test.ts`（`matchmaker` 恰為 `["sync", "errors"]`；L2 合併後 `matchmaker` 為 `["sync"]`，斷言為真紅燈而非型別錯誤）、`i18n/hardcoded-han-core.test.ts`、`app/[locale]/matchmaker/page.errors.test.tsx`；E2E `tests/e2e/i18n/core-errors.spec.ts`（只寫並 `--list`，合併前 gate 才執行）。
- 真紅燈來源：核心「失敗結果帶 errorCode」斷言（欄位不存在 → 紅）、後端「回應帶 code」斷言、前端英文語系錯誤文案斷言（目前顯示中文 → 紅）、`errors` 翻譯一致性（namespace 不存在 → 紅）、`matchmaker` 範圍斷言（只有 `sync` → 紅）、允許清單結構斷言（目錄項目仍在 → 紅）。
- `page.errors.test.tsx` 的觸發方式：以 `vi.mock` 替換 `@/hooks/useRoundStore`（回傳由真實核心函式產生的失敗結果）與 `RoundControls`／`EmptyStage`／`MatchStage`（換成只呼叫 `onGenerate`／`onReset`／`onSubmitScore`／`onSwapPlayer` 並把 `submitError`／`swapError` 輸出成帶 `data-testid` 文字的替身）。理由：這些元件的按鈕文字在 L5 會被翻譯，若本棒的英文測試依中文按鈕名稱觸發，L5 一翻譯就得改本棒的測試；替身只依賴 props 介面。

**Alternatives considered**：把核心新測試放前端 `lib/matchmaker/`：與「核心行為測試放本套件 `test/**`」的慣例不符，且前端 vitest 才跑得到、後端無從引用。

## 英文文案（Stage 1 依術語表逐條核對）

| errorCode | en |
|---|---|
| `round.emptyRoster` | The roster has no players yet. Add players before generating the round. |
| `round.allPaused` | All players are sitting out. Bring at least one player back before generating the round. |
| `round.insufficientPlayers` | 見「參數只放語言中立的值」 |
| `round.invalidCourtCount` | The number of courts is invalid. Set it to a whole number from 1 to 8 and try again. |
| `round.targetScoreLocked` | Scoring has started in this round, so the target score can no longer be changed. To use a different target score, set it when you generate a new round. |
| `round.timerLocked` | Scoring has started in this round, so the timer can no longer be changed. To use a different timer duration, set it when you generate a new round. |
| `round.timerNotConfigured` | No timer duration is set for this round. Choose a duration before starting the timer. |
| `round.timerAlreadyStarted` | The timer for this round has already started and cannot be started again. |
| `round.noRoundToReset` | There is no round in progress to reshuffle. Generate the round first. |
| `round.noPendingMatch` | No matches in this round are left to reshuffle. Generate a new round for different matchups. |
| `score.emptyField` | Enter scores for both teams, then try again. |
| `score.invalidNumber` | Scores must be whole numbers. Please enter them again. |
| `score.negativeScore` | Scores cannot be negative. Enter a whole number of 0 or more. |
| `score.tie` | Ties cannot be submitted in an untimed round because equal scores have no winner. Check the scores and try again. |
| `score.alreadyCompleted` | This match is already completed. Its score cannot be submitted again. |
| `score.matchNotFound` | This match could not be found. The page may be out of date; refresh it and try again. |
| `score.scoringFailed` | An unexpected error occurred during rating calculation. Refresh the page and try again. |
| `swap.matchNotFound` | This match could not be found. The page may be out of date; refresh it and try again. |
| `swap.matchNotPending` | Scoring has already started for this match, or it is completed, so players cannot be swapped. |
| `swap.outPlayerNotInMatch` | The player to swap out is not in this match. Refresh the page and try again. |
| `swap.inPlayerNotResting` | The player to swap in is not resting this round. Choose another player. |
| `swap.inPlayerNotActive` | The player to swap in is sitting out. Bring them back first, then try again. |
| `transfer.invalidJson` | The backup file is not valid JSON. It may be damaged or edited by hand, and no data was imported. Make sure the file is intact, or export a new backup and try again. |
| `transfer.unsupportedVersion` | This backup version is not supported. Only version 1 backups can be read, and no data was imported. Use a backup in the current format, or export a new backup now. |
| `transfer.invalidStructure` | The backup file does not have the expected structure. It may be missing required fields, contain an invalid player, current round, or history record, or not be a backup exported from this site, so no data was imported. Make sure you are importing a backup exported from this site and that fields such as players are complete (for example, ratings must be between 1.00 and 8.00). Export a new backup if needed, then try again. |
| `transfer.localStorageUnavailable` | This browser cannot use LocalStorage right now. It may be in private browsing mode or blocking storage, and no data was imported. Switch to normal browsing or another browser and try again. |
| `transfer.quotaExceeded` | Saving to this device exceeded the browser's storage limit. This data was not saved, but your backup file is unchanged. Clear old data or import fewer records, then try again. |
| `transfer.missingRosterCsvHeaders` | The CSV header row is missing required columns: {headers}. The missing columns cannot be mapped to any row, so the CSV was not imported. Add the missing column names to the header row and import again. |

**術語表新增**（coordinator 2026-12-05 已收錄於 runbook 術語表；L5 翻譯按鈕時須沿用同一譯法）：
休息（本輪休息名單）→ resting；重排 → reshuffle；臨時換人 → swap players；產生本輪（對戰）→ generate the round；產生新一輪 → generate a new round；計時長度 → timer duration；平局 → tie（`score.tie`）；平手（顯示標籤 `DRAW_LABEL`）→ draw；評分計算 → rating calculation；備份檔案 → backup file；標題列 → header row。

## 既有測試檔變動清單

| 檔案 | 變動 | 理由 |
|---|---|---|
| `hono-pickball/test/matchmaker-score.test.ts`（**coordinator 2026-12-05 核可**） | 只改 it「送出比分的格式錯誤回 400、場次不存在或已完成回 409，且皆不寫入」的 `expect(bodies).toEqual(…)` 一處（現約第 442 行）：期望物件由 `{ error }` 改為 `{ error, code }`，六種情境的 `code` 依序為 `score.emptyField`、`score.invalidNumber`、`score.negativeScore`、`score.tie`、`score.matchNotFound`、`score.alreadyCompleted`；`it` 名稱、其他斷言與其他 it 不動 | 這行以 `toEqual` 完整比對回應 body，後端依本棒規格附加 `code` 後必然失敗；改成新期望值同時就是後端 RED（實作前此斷言為紅）。另開新檔重複同一組請求只會留下一條必紅、無法修正的舊斷言 |
| `nextjs-pickball/lib/matchmaker/round.test.ts`（**coordinator 2026-12-05 核可，apply 期追加**） | 只改 it「送出失敗時回合、名單與歷史皆不變」第 1791 行的 `expect(Object.keys(result).sort()).toEqual(…)` 期望值：`["code", "message", "ok"]` → `["code", "errorCode", "message", "ok"]`；it 名稱、註解、其他斷言不動 | 該行以完整鍵集合比對 `score.tie` 的失敗結果，spec 要求每條核心失敗帶 `errorCode` 後必然失敗；propose 時漏看此鍵集合比對（見 Open Questions「BLOCKED：A 組 2.4」）。`score.tie` 無 `errorParams`，故不含該鍵；該 it 守住「失敗結果沒有可誤用的寫入欄位」的原意不變 |

其餘既有測試檔零修改（已逐檔確認不受影響）：`lib/matchmaker/round.test.ts` 的其他斷言、`hooks/useRoundStore.test.tsx`、`hooks/useRemoteRoundStore.test.tsx`（只讀 `code`／`message`）、`lib/matchmaker/{backup,transfer-storage,roster-csv,allocation,rating}.test.ts`（本棒不改其受測模組的回傳值）、`packages/pickball-core/test/{module-boundary,api/errors}.test.ts`（不新增模組、`API_ERROR_CODES` 不變）、`app/[locale]/matchmaker/page.test.tsx`（中文語系下 `describeError` 回傳值等於 `message`）、`hono-pickball/test/matchmaker-score.test.ts` 其餘 it（只斷言 `kind`、狀態碼，或版本不符時恰為 `{ error: "VERSION_CONFLICT" }`——本棒刻意不在非核心錯誤帶 `code`）、`i18n/hardcodedHan.test.ts`（收窄後的 9 個項目各自仍涵蓋含漢字的檔案）。

## 與 L2（`i18n-site-shell`）重疊的檔案

L2 先合併（coordinator 2026-12-05 裁定），下表為本棒 apply 時以 L2 合併後的 `main` 為底要對齊的檔案；apply §1.2 逐列核對，與表不符時先改 delta／design 再開工。

| 檔案 | L2 合併後的狀態 | 本棒的改動 |
|---|---|---|
| `nextjs-pickball/messages/{zh-TW,en}.json` | 新增 `navbar`、`account`、`login`、`sync`、`localFallback` 等 namespace | 只新增頂層 `errors`，不動 L2 的 key |
| `nextjs-pickball/i18n/client-namespaces.ts` | `shell`、`login`、`matchmaker: ["sync"]`、`scoreboard: ["sync"]` | 只把 `matchmaker` 改為 `["sync", "errors"]`；不抽常數、不動其他範圍 |
| `nextjs-pickball/app/[locale]/matchmaker/layout.tsx` | 已有巢狀 provider 傳 `CLIENT_NAMESPACES.matchmaker` | **不改**（§1.2 確認 provider 存在且包住 `MatchmakerTabs` 與 `children`；若不存在，停下回報 coordinator） |
| `nextjs-pickball/i18n/hardcoded-han-allowlist.ts` | L2 已刪除自己負責的項目 | 刪 2 個核心目錄項目、加 9 個逐檔項目、改陣列上方註解 |
| `openspec/specs/i18n/spec.md`（archive 時） | L2 已 MODIFIED「client 元件只收到所需的 namespace」、ADDED「各頁 metadata 依語系產生」「非 React 模組以翻譯 key 回傳使用者文案」 | 兩條 MODIFIED（「client 元件只收到所需的 namespace」「寫死漢字的允許清單只減不增」）以 L2 封存後的主 spec 原文為底重寫，只做本棒的增修 |
| `nextjs-pickball/CLAUDE.md`「多語系（i18n）」段 | L2 加入 key＋參數範式與 `CLIENT_NAMESPACES` 跨棒注意 | 加錯誤碼與 `describeError` 一條，與 L2 文字銜接 |
| `app/[locale]/matchmaker/page.tsx` | L2 不改此檔；其渲染的 `SyncStatusNotice` 已改用 `sync` namespace | 四個處理函式改用 `describeError`；`page.test.tsx` 對同步提示的比對方式由 L2 維持 |
| `tests/e2e/i18n/` | L2 新增 `metadata.spec.ts`、`namespaces.spec.ts` | 新增 `core-errors.spec.ts`，不同檔 |

`lib/sync/sync-status.ts`、`components/auth/**`、`components/sync/**`、`components/layout/**` 本棒都不碰。

## Risks / Trade-offs

- [Risk] `errorCode` 為可選，核心某條新失敗路徑忘了填，編譯照過 → Mitigation：`round-error-codes.test.ts` 以表格逐路徑斷言（23 條）；`packages/pickball-core/CLAUDE.md` 寫明「新增會顯示給使用者的失敗 MUST 同時加錯誤碼、加翻譯、加進該表」；`core-error-messages.test.ts` 要求樣本涵蓋的錯誤碼集合等於 `CORE_ERROR_CODES`，新增錯誤碼而沒有樣本也會紅。
- [Risk] L2 在本棒 apply 前又調整了 `client-namespaces.ts`、matchmaker provider 或主 spec 的對應段落 → Mitigation：§1.2 以 L2 封存後的 `main` 逐項核對「與 L2 重疊的檔案」表並重寫兩條 MODIFIED；與裁定（`matchmaker = ["sync", "errors"]`、L3 不建 provider）衝突時停下回報 coordinator。
- [Risk] 巢狀 provider 漏列 namespace 時，單元測試抓不到（全域替身的 provider 是透明外框、`useTranslations` 讀完整翻譯檔），`describeError` 會因 `t.has` 為假而默默退回中文 → Mitigation：E2E「英文對戰頁送出空白比分顯示英文錯誤」與「errors 翻譯只序列化進對戰分配區段的頁面」在合併前 gate 驗證。
- [Risk] `labels.ts` 永久允許，元件匯入核心中文標籤不會被守門發現 → Mitigation：見「labels.ts 的處置」（不加守門，L9 E2E 兜底；已記入 runbook）。
- [Risk] 英文句子與 L5 之後的按鈕譯名不一致（例如錯誤訊息說「generate the round」而按鈕叫別的）→ Mitigation：新譯名已由 coordinator 收錄於 runbook 術語表（2026-12-05），L5 沿用；不一致時以 L5 的 Stage 1 審查回頭統一 `errors.*`（屬 L5 修改本棒新增的翻譯值，不是既有測試）。
- [Risk] `matchmaker-score.test.ts` 的修改被誤判為「改斷言偽造紅燈」→ Mitigation：該處是規格要求的新期望值（`user-data-sync` delta 的 Scenario 原文），改後在實作前執行為紅、實作後為綠，與「mutation check 改斷言看紅再改回」不同；tasks 要求 RED commit 只含這處與新檔，供 `git show <commit>^:<path>` 複驗。
- [Risk] 中文語系下 `describeError` 經 ICU 格式化數字（`{required}`）若帶千分位或全形，會與核心訊息不同 → Mitigation：`required` 只會是 2 或 4；`core-error-messages.test.ts` 逐則比對渲染結果。

## Migration Plan

無資料或 schema 變更，無 migration。回滾即還原本 change 的 commit；新增的回應欄位 `code` 為附加欄位，舊前端忽略之。

## Open Questions

> propose 時的 1～4 已由 coordinator 於 2026-12-05 裁決，全部採本 design 預設；第 5 點留給 apply §1.3。

1. ~~是否加「前端產品程式碼不得匯入 `@pickball/core/matchmaker/labels`」的守門測試~~ → **已裁決：不加**，由 L9 的 `/en` 無中日韓字元 E2E 兜底（runbook「跨 change 對齊提醒」已記錄）。
2. ~~匯入匯出錯誤的前端接線是否部分提前到本棒~~ → **已裁決：全部留給 L6**；本棒只提供 `TRANSFER_ERROR_CODE`、`missingRosterCsvHeadersParams` 與 `errors.transfer.*` 翻譯。
3. ~~後端是否附加 `code`~~ → **已裁決：附加**；`hono-pickball/test/matchmaker-score.test.ts` 一處既有測試修改經 coordinator 核可。
4. ~~允許清單 MODIFIED 的寫法~~ → **已裁決：照本 design**，「只減不增」自本棒起以涵蓋範圍判定（runbook「標準流程」4 已同步）。項目數以 L2 合併後的 `main` 為基準：減 2 個核心目錄項目、加 9 個逐檔項目。
5. **apply §1.3 查證**（leader 執行）：① next-intl 4.16.3 的 `t.has` 與 `t(key, values)` 在 namespace 為 `errors`、key 為 `CoreErrorCode` 聯集時的型別寫法，以及 `ErrorsTranslator` 能否同時接受 `useTranslations("errors")` 與 `createTranslator({ namespace: "errors" })`；② ICU `select` 與 `plural` 在 `createTranslator` 下的渲染（`other {{format}}` 的寫法是否被接受）；③ `createTranslator` 查不到 key 時的行為（`describeError` 以 `t.has` 先判斷）。結果與本 design 不同時記在此節再開始 §2。
   **§1.3 查證結果（leader，2026-12-05；Context7 `/amannn/next-intl` 現行文件〔無 4.16.3 專屬索引，回傳現行版〕＋暫存檔實測，暫存檔與暫時加入的 `errors` key 皆已刪除、未 commit）**：與 design 全部一致，不需回報 coordinator。
   - ① 型別：`ErrorsTranslator` 定為 `ReturnType<typeof useTranslations<"errors">>`（`import type { useTranslations } from "next-intl"`）。暫存檔 `tsc --noEmit` 實測：`useTranslations("errors")`、`getTranslations({ namespace: "errors" })`（server）、`createTranslator({ locale, messages: en, namespace: "errors" })`、`createTranslator({ messages: { errors: {} }, namespace: "errors", onError })` 四者皆可指派給它；以 `CoreErrorCode` 形狀的聯集為 key 呼叫 `t.has(code)`、`t(code, params)`（`params` 為 `Readonly<Record<string, string | number>>` 或 `undefined`）編譯通過；對照組 `t.has("round.noSuch")` 報 TS2345（key 仍受型別檢查）。另一候選「自訂只含呼叫簽章與 `has` 的結構型別」對 `{ errors: {} }` 的翻譯函式報 TS2322，不採用。注意：key 型別取自 `zh-TW.json`（`global.d.ts` 的 `AppConfig`），`CORE_ERROR_CODES` 任何一個在 `zh-TW.json` 缺 key 時 `t(errorCode)` 為 tsc 錯誤。
   - ② ICU：Context7 文件確認 `select` 的 `other` 為必填且作為後備、`#` 綁定最近的 `plural`。`createTranslator` 實測：`zh-TW` 的 `{format, select, singles {單打} doubles {雙打} other {{format}}}…{required}` 以 `{ format: "singles", required: 2 }`、`{ format: "doubles", required: 4 }` 渲染後與核心 `insufficientPlayersMessage` 逐字相同；`other {{format}}` 被接受（未知值原樣輸出）；簡單參數 `{required}` 不做千分位格式化（`1000` 輸出 `1000`）。`en` 的 `{required, plural, one {# player} other {# players}}` 對 2 輸出「2 players」、對 1 輸出「1 player」。
   - ③ 缺 key：Context7 文件「預設印 console 並回傳 `namespace.key`」；實測 `t.has("score.tie")` 在 `{ errors: {} }` 下回 `false` 且不觸發 `onError`；直接 `t("score.tie")` 回 `"errors.score.tie"` 並以 `MISSING_MESSAGE` 呼叫 `onError`。`describeError` 以 `t.has` 先判斷，不依賴 fallback，與 design 一致。
6. **執行順序**（coordinator 裁定）：L2 先合併封存，本棒後做；apply §1.2 的對齊結果記在此節。
   **§1.2 對齊結果（leader，2026-12-05，分支起點 `b125f60`）**：
   - L2 合併 `487d4fb`、封存 `b94c575` 皆在 `main`；`git diff 9b992d7 HEAD -- packages/pickball-core hono-pickball/src` 無輸出（盤點基準後核心與後端未變）。
   - ① 以 python difflib 比對兩條 MODIFIED 與 L2 封存後主 spec `openspec/specs/i18n/spec.md`：
     「client 元件只收到所需的 namespace」本文唯一差異為 `matchmaker`（`sync`）→（`sync`、`errors`），L2 的四個 Scenario 逐字相同，其後為本棒兩個 Scenario；**本文 498 字**（主 spec 現為 489 字，propose 時估的 494／503 已因 L2 封存前的措辭調整而不同），未超過 500，不需 coordinator 裁定。
     「寫死漢字的允許清單只減不增」本文差異為：涵蓋範圍判定、`packages/pickball-core/src` 逐檔兩處增修，**另有一處 propose 時即存在的措辭**——主 spec 的「初始清單為本 change 開始時…本 change 已翻譯的三個檔」在 delta 寫成「change `i18n-routing-foundation` 開始時…該 change 已翻譯的三個檔」。理由：這段文字出現在本棒的 delta 裡，「本 change」會被讀成 core-error-codes，屬事實錯誤；改寫只把指涉寫明、語意不變。leader 判斷保留；**coordinator 2026-12-05 核可保留**（在 L3 delta 裡寫「本 change」會指錯對象）。三個 Scenario 逐字相同，其後為本棒一個 Scenario；本文 470 字。兩條 delta 未再改動。
   - ② `nextjs-pickball/i18n/client-namespaces.ts` 的 `matchmaker` 為 `["sync"]`（`as const satisfies Record<string, readonly Namespace[]>`）；`app/[locale]/matchmaker/layout.tsx` 已有 `NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.matchmaker)}` 包住 `MatchmakerTabs` 與 `children`，並呼叫 `setRequestLocale`；兩個翻譯檔的頂層 namespace 為 `site`、`notFound`、`health`、`login`、`scoreboard`、`tour`、`quiz`、`navbar`、`account`、`sync`、`localFallback`（無 `errors`）；允許清單共 20 項，核心為兩個 `removeIn: "core-error-codes"` 的目錄項目（`packages/pickball-core/src/api/`、`src/matchmaker/`），收窄後應為 27 項；`nextjs-pickball/CLAUDE.md` 多語系段已寫「matchmaker 子頁若再包一層 provider，範圍陣列 MUST 含 `sync`（以及之後加入的 `errors`）」。與「與 L2 重疊的檔案」表全部相符，與 coordinator 裁定無衝突。
   - ③ 盤點表行號以 python 重算：`round.ts` 22 個訊息常數與 `transfer-types.ts` 6 則訊息的行號與表格相同（表中 `insufficientPlayersMessage` 為訊息字串所在的第 50 行、`TRANSFER_MESSAGES` 各則為值所在行），無漂移。
   - `DO_NOT_TRACK=1 openspec validate core-error-codes --strict` exit 0。

### BLOCKED：A 組 2.4 需要改動清單外的既有測試檔（leader，2026-12-05；**已解除**：coordinator 同日核可為清單第 2 項，只改第 1791 行期望值；`57d2283` test、`b790150` feat）

- **現象**：2.4 GREEN（`round.ts` 八個失敗介面加 `errorCode?`／`errorParams?`、23 條路徑填碼）完成後，前端既有測試 `nextjs-pickball/lib/matchmaker/round.test.ts` 的 it「送出失敗時回合、名單與歷史皆不變」（第 1791 行）轉紅：
  `expect(Object.keys(result).sort()).toEqual(["code", "message", "ok"])`——該 it 以平局送出觸發 `score.tie`，失敗結果多了 `errorCode` 鍵後為 `["code", "errorCode", "message", "ok"]`。該行的註解說明它用「完整鍵集合比對」守住「失敗結果沒有 historyEntry／playerPatches／boundaryHits 可讓呼叫端誤用」。
- **判斷**：這是 spec 要求的行為（`pickball-core`「核心錯誤帶穩定錯誤碼」：`round.ts` 每條失敗結果 MUST 帶 `errorCode`，含 `score.tie`），沒有既符合 spec 又讓該斷言通過的正當寫法（把 `errorCode` 設為不可列舉屬性屬繞過測試，不採）。propose 時「新增 `errorCode`／`errorParams` 欄位」Decision 寫「`round.test.ts`…沒有對失敗結果做完整 `toEqual`，已逐檔確認」，漏看了這種鍵集合比對。依 execution-plan Escalation「需要修改既有測試檔變動清單以外的既有測試才能綠 → 停止回報，屬範圍變更」，leader 停止，不自行核可。
- **影響範圍已實測完整**：以 2.4 WIP 的工作樹雙鎖跑三個 workspace 全套——核心 13 檔／36 測試全綠；前端 161 檔中只有上述 **1 個 it** 失敗（1312／1313 綠）；後端 28／238 全綠（後端 `code` 屬 §3，尚未接上）。`grep` 其餘 `Object.keys(result).sort()` 比對（`round.test.ts:427`、`:1336`）皆為成功結果，不受影響。
- **建議修法（待核可）**：「既有測試檔變動清單」新增第 2 項 `nextjs-pickball/lib/matchmaker/round.test.ts`，只改第 1791 行期望值為 `["code", "errorCode", "message", "ok"]`（`score.tie` 沒有 `errorParams`，所以不含該鍵；該 it 的原意——失敗結果沒有可誤用的寫入欄位——不變），it 名稱、註解與其他斷言 0 行變動。核可後同步：design「既有測試檔變動清單」（1 → 2 項）與「新增 `errorCode`／`errorParams` 欄位」Decision 的「已逐檔確認」說法、tasks 檔頭「授權改動的既有測試」與 8.4 的判準、test-plan「指令驗收」的既有測試檔列、proposal Impact（若有列項數）、runbook「Wave 2 交叉檢查與裁定」的 L3 核可項數。
- **目前狀態（續做者必讀）**：
  - HEAD 為本 commit；其前為 2.6 GREEN `bcb7ba3`。已完成並 commit：2.1 `5349c68`（RED）、2.2 `f7457e8`、2.3 `11136a8`（RED）、2.5 `147378d`（RED）、2.6 `bcb7ba3`；2.4、2.7 未勾。尚未經 Stage 1／2 審查。
  - 2.4 的產品改動已完成但**未 commit**，存於 `git stash`：`stash@{0}`「L3 A 2.4 WIP（round.ts 加 errorCode／errorParams；待 coordinator 核可 round.test.ts:1791）」（備份 patch：`/tmp/l3-dispatch/A-2.4-wip.patch`，267 行，只動 `packages/pickball-core/src/matchmaker/round.ts`）。Implementer 實測 WIP 狀態：`round-error-codes.test.ts` 2/2 綠、核心全套 13／36 綠、三段型別檢查皆 exit 0、A 組 mutation 10 項全部轉紅、對照組維持綠。
  - **HEAD（stash 後）的已知紅燈**：`packages/pickball-core/test/matchmaker/round-error-codes.test.ts`（2.3 RED）在 HEAD 為紅；`pnpm --filter ./packages/pickball-core typecheck` 第二段（含 `test/`）exit 2（同檔引用尚未存在的 `errorParams` 欄位，3 個 TS 錯誤）。`pnpm -r exec tsc --noEmit`（Stop hook 同款）與 hono `typecheck` 皆 exit 0。
  - 續做順序：coordinator 核可 → `git stash pop` → 依核可改 `round.test.ts:1791` 並同步上列 artifact → 2.4 單檔（`round-error-codes.test.ts` 與前端 `round.test.ts`、`useRoundStore.test.tsx`、`useRemoteRoundStore.test.tsx`）綠、三段型別檢查 → commit 2.4（`feat:`，既有測試那一行可併入或另一個 `test:` commit，供 `git show` 複驗）→ 2.7 → A 組 Stage 1（sonnet）、Stage 2（opus）→ B～E 組 → §7 → §8.1～8.5。派工包組裝腳本在 `/tmp/l3-dispatch/build.py`（`python3 /tmp/l3-dispatch/build.py <A|B|C|D|E>`，B～D 需在前一組完成後重建以帶入最新原始碼）。


## Verify 處置紀錄

### 第 1 輪（0／1／5）

全部由 coordinator 直接修正或寫明處置。

- **W1（warning，文件）** overview Cross-Cutting 表與 execution-plan B 組仍寫「唯一一處既有測試修改」，與核可後的 2 項矛盾。處置：修正（overview 補 `round.test.ts` 一列、兩處改稱「既有測試變動清單第 N 項」）。
- **S1（suggestion，文件）**「既有測試檔變動清單」表格被空行切斷。處置：修正（刪空行）。
- **S2（suggestion，文件）** `nextjs-pickball/CLAUDE.md` 仍寫「以及之後加入的 `errors`」；`matchmaker/layout.tsx:14` 註解只寫 sync。處置：CLAUDE.md 修正為「MUST 含 `sync`、`errors`」；`layout.tsx` 在 proposal 不改清單內，記入 runbook「L3 留給後續各棒」由 L5 更新。
- **S3（suggestion，文件）** CLAUDE.md「核心錯誤訊息」寫「一律」但 `transfer.*` 前端仍直接顯示 `message`。處置：修正（補註為 L6 範圍的已知例外）。
- **S4（suggestion，runbook）** runbook L3 核可項數過時、缺 L3 交接。處置：coordinator 合併時於 runbook 修正為 2 項並新增「L3 留給後續各棒」（`transfer.*` 接線、`headers` 參數的「、」、layout 註解、其他範圍追加 `errors` 的流程）。
- **S5（suggestion，en.json）** 四則英文措辭。處置：修正 `en.json` 與本 design「英文文案」表（`round.insufficientPlayers`「bring back players who are sitting out」、`round.timerLocked`「a different timer duration」、`swap.matchNotPending`「Scoring has already started for this match, or it is completed」、`transfer.missingRosterCsvHeaders`「The missing columns cannot be mapped to any row」）；`describe-error.test.ts` 斷言的子字串不受影響。

### 第 2 輪（0／0／0）

第 1 輪處置經核對皆已落實（S2 的 layout 註解與 S4 由 coordinator 寫進 runbook，本分支看不到屬正常）；S5 四則英文與本 design「英文文案」表 28／28 逐字一致、語意與 `zh-TW.json` 對得上。verify 各輪：0／1／5 → 0／0／0。
