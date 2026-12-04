export const API_ERROR_CODES = {
  UNAUTHORIZED: "UNAUTHORIZED",
  VERSION_CONFLICT: "VERSION_CONFLICT",
  INVALID_BODY: "INVALID_BODY",
  ACCOUNT_MISMATCH: "ACCOUNT_MISMATCH",
  PAYLOAD_TOO_LARGE: "PAYLOAD_TOO_LARGE",
} as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[keyof typeof API_ERROR_CODES];

// 業務錯誤碼為 `<領域>.<原因>`（兩段皆 lowerCamelCase），本身即翻譯檔 errors 下的 key 路徑，
// 因此不另維護對照表；與上方傳輸層的 API_ERROR_CODES 分開，後者只表示 HTTP 失敗類別。
export const CORE_ERROR_CODES = [
  // round：產生、重排、目標分數與計時設定
  "round.emptyRoster",
  "round.allPaused",
  "round.insufficientPlayers",
  "round.invalidCourtCount",
  "round.targetScoreLocked",
  "round.timerLocked",
  "round.timerNotConfigured",
  "round.timerAlreadyStarted",
  "round.noRoundToReset",
  "round.noPendingMatch",
  // score：比分驗證與送出
  "score.emptyField",
  "score.invalidNumber",
  "score.negativeScore",
  "score.tie",
  "score.alreadyCompleted",
  "score.matchNotFound",
  "score.scoringFailed",
  // swap：臨時換人
  "swap.matchNotFound",
  "swap.matchNotPending",
  "swap.outPlayerNotInMatch",
  "swap.inPlayerNotResting",
  "swap.inPlayerNotActive",
  // transfer：匯入匯出
  "transfer.invalidJson",
  "transfer.unsupportedVersion",
  "transfer.invalidStructure",
  "transfer.localStorageUnavailable",
  "transfer.quotaExceeded",
  "transfer.missingRosterCsvHeaders",
] as const;

export type CoreErrorCode = (typeof CORE_ERROR_CODES)[number];

// 參數只放語言中立的值（列舉值、數字、使用者資料），不放已翻譯的文字。
export type CoreErrorParams = Readonly<Record<string, string | number>>;

export interface ApiErrorBody {
  error: ApiErrorCode;
  readonly code?: CoreErrorCode;
}
