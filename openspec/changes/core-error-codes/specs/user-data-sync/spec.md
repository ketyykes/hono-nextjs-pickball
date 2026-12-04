# Specification: user-data-sync

## ADDED Requirements

### Requirement: 錯誤回應附帶核心錯誤碼

使用者資料 API 的錯誤回應 body SHALL 維持以 `error`（`API_ERROR_CODES` 之一）表示傳輸層類別。失敗源自核心純函式的失敗結果時，body MUST 另帶 `code`，值為該結果的 `errorCode`（見 `pickball-core`「核心錯誤帶穩定錯誤碼」）；其他錯誤（版本不符、整批守衛、schema 不符、授權、body 上限）SHALL NOT 帶 `code`。錯誤回應 SHALL NOT 含給人讀的文字。目前適用的端點只有 `POST /api/matchmaker/round/matches/:matchId/score`；`@pickball/core/api/errors` 的 `ApiErrorBody` MUST 以可選欄位 `code?: CoreErrorCode` 表達。HTTP 狀態碼與 `error` 的值不因本 Requirement 改變。

#### Scenario: 送出比分的核心失敗回應帶錯誤碼

- **GIVEN** 已登入且雲端回合 version 為 3，`m1` 為未完成場次、`m2` 為已完成場次
- **WHEN** 以 `roundVersion: 3` 依序送出：`m1` 比分 `""`／`"7"`、`"abc"`／`"7"`、`"-1"`／`"7"`、`"5"`／`"5"`，`nope` 比分 `"11"`／`"7"`，`m2` 比分 `"11"`／`"7"`
- **THEN** 狀態依序為 400、400、400、400、409、409；body 依序為 `{ error: "INVALID_BODY", code: "score.emptyField" }`、`{ error: "INVALID_BODY", code: "score.invalidNumber" }`、`{ error: "INVALID_BODY", code: "score.negativeScore" }`、`{ error: "INVALID_BODY", code: "score.tie" }`、`{ error: "VERSION_CONFLICT", code: "score.matchNotFound" }`、`{ error: "VERSION_CONFLICT", code: "score.alreadyCompleted" }`；資料皆不變
- **驗收**：`hono-pickball/test/matchmaker-score.test.ts`，it 名稱「送出比分的格式錯誤回 400、場次不存在或已完成回 409，且皆不寫入」

#### Scenario: 評分失敗的回應帶錯誤碼

- **GIVEN** 雲端回合的 `m1` 有一位球員已不在雲端名單
- **WHEN** 以正確的 `roundVersion` 對 `m1` 送出合法比分
- **THEN** 回 409，body 為 `{ error: "VERSION_CONFLICT", code: "score.scoringFailed" }`，資料不變
- **驗收**：`hono-pickball/test/matchmaker-score-error-code.test.ts`，it 名稱「評分失敗時 409 回應帶 score.scoringFailed」

#### Scenario: 非核心造成的錯誤不帶錯誤碼

- **WHEN** 對送出比分端點分別以不符的 `roundVersion`、不符 schema 的 body（`roundVersion: 0`）送出
- **THEN** 前者回 409 且 body 恰為 `{ error: "VERSION_CONFLICT" }`，後者回 400 且 body 恰為 `{ error: "INVALID_BODY" }`，兩者皆沒有 `code` 鍵
- **驗收**：`hono-pickball/test/matchmaker-score-error-code.test.ts`，it 名稱「版本不符與 schema 不符的錯誤回應不帶 code」
