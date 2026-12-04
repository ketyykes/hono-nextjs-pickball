import { describe, it, expect } from "vitest";
import { CORE_ERROR_CODES } from "../../src/api/errors";

// 逐值寫死而非由實作推導：目錄是前後端與翻譯 key 的共同依據，改動必須是刻意的。
const EXPECTED_CODES = [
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
  "score.emptyField",
  "score.invalidNumber",
  "score.negativeScore",
  "score.tie",
  "score.alreadyCompleted",
  "score.matchNotFound",
  "score.scoringFailed",
  "swap.matchNotFound",
  "swap.matchNotPending",
  "swap.outPlayerNotInMatch",
  "swap.inPlayerNotResting",
  "swap.inPlayerNotActive",
  "transfer.invalidJson",
  "transfer.unsupportedVersion",
  "transfer.invalidStructure",
  "transfer.localStorageUnavailable",
  "transfer.quotaExceeded",
  "transfer.missingRosterCsvHeaders",
];

const CODE_PATTERN = /^[a-z][a-zA-Z0-9]*\.[a-z][a-zA-Z0-9]*$/;

describe("核心錯誤碼目錄", () => {
  it("核心錯誤碼目錄為 28 個不重複的點分隔錯誤碼", () => {
    expect(CORE_ERROR_CODES).toHaveLength(28);
    expect(new Set(CORE_ERROR_CODES).size).toBe(28);

    for (const code of CORE_ERROR_CODES) {
      expect(code, `錯誤碼 ${code} 不符合命名規則`).toMatch(CODE_PATTERN);
    }

    const domains = new Set(CORE_ERROR_CODES.map((code) => code.split(".")[0]));
    expect([...domains].sort()).toEqual(["round", "score", "swap", "transfer"]);

    expect([...CORE_ERROR_CODES].sort()).toEqual([...EXPECTED_CODES].sort());
  });
});
