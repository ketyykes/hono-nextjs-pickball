# Specification: pickball-core

## MODIFIED Requirements

### Requirement: 核心錯誤帶穩定錯誤碼

核心套件中會顯示給使用者的錯誤 SHALL 帶語言中立的穩定錯誤碼。`packages/pickball-core/src/api/errors.ts` MUST 匯出 `CORE_ERROR_CODES`（全部錯誤碼的唯讀陣列）與型別 `CoreErrorCode`、`CoreErrorParams`。錯誤碼 MUST 為 `<領域>.<原因>`，兩段皆 lowerCamelCase。`matchmaker/round.ts` 每條失敗結果 MUST 帶 `errorCode`，訊息含變數者另帶 `errorParams`（值為字串或數字，SHALL NOT 為已翻譯的文字）；既有 `code` 與 `message` MUST 逐字不變。`TRANSFER_MESSAGES` 每則 MUST 由 `TRANSFER_ERROR_CODE` 對應一個錯誤碼。只給開發者看的訊息（zod refine、被呼叫端攔下的不變式例外，以及畫面以停用控制項與翻譯檔文案表達、不顯示其 `message` 的設定類失敗——目前為 `setScoringMode`）SHALL NOT 配碼。

#### Scenario: 錯誤碼目錄為點分隔且不重複

- **WHEN** 走訪 `CORE_ERROR_CODES`
- **THEN** 共 28 個、彼此不重複，每個都符合 `/^[a-z][a-zA-Z0-9]*\.[a-z][a-zA-Z0-9]*$/`，且領域只有 `round`、`score`、`swap`、`transfer` 四種
- **驗收**：`packages/pickball-core/test/api/core-error-codes.test.ts`，it 名稱「核心錯誤碼目錄為 28 個不重複的點分隔錯誤碼」

#### Scenario: 回合、比分與換人的每條失敗路徑都帶錯誤碼且訊息不變

- **GIVEN** 分別觸發 `createRound`、`setTargetScore`、`setTimerDuration`、`startTimer`、`resetIncompleteMatches`、`validateScoreInput`、`submitScore`、`swapMatchPlayer` 的每一種失敗（共 23 條路徑，`round.invalidCourtCount` 由 `createRound` 與 `resetIncompleteMatches` 兩條路徑共用）
- **WHEN** 檢查回傳的失敗結果
- **THEN** `errorCode` 為 design 盤點表所列的值、`code` 為既有常數值、`message` 與本 change 前的字面量逐字相同
- **驗收**：`packages/pickball-core/test/matchmaker/round-error-codes.test.ts`，it 名稱「回合、比分與換人的每條失敗路徑都帶對應的錯誤碼且訊息不變」

#### Scenario: 人數不足的錯誤帶對戰方式與所需人數

- **GIVEN** 名單只有 1 位可出場者且對戰方式為單打；另一組名單有 3 位可出場者且為雙打
- **WHEN** 各自呼叫 `createRound`
- **THEN** `errorCode` 皆為 `round.insufficientPlayers`，`errorParams` 依序為 `{ format: "singles", required: 2 }` 與 `{ format: "doubles", required: 4 }`
- **驗收**：`packages/pickball-core/test/matchmaker/round-error-codes.test.ts`，it 名稱「人數不足的錯誤帶對戰方式與所需人數參數」

#### Scenario: 匯入匯出訊息都對應一個錯誤碼

- **WHEN** 比對 `TRANSFER_ERROR_CODE` 與 `TRANSFER_MESSAGES` 的 key，並以 `["名稱", "性別"]` 呼叫 `missingRosterCsvHeadersParams`
- **THEN** 兩者 key 集合相同、`TRANSFER_ERROR_CODE` 每個值都在 `CORE_ERROR_CODES` 內且以 `transfer.` 開頭；參數為 `{ headers: "名稱、性別" }`
- **驗收**：`packages/pickball-core/test/matchmaker/transfer-error-codes.test.ts`，it 名稱「每則匯入匯出訊息都對應一個 transfer 錯誤碼」與「缺少 CSV 標題欄的參數為以頓號連接的欄位名稱」
