import { describe, it, expect } from "vitest";
import {
  ROUND_FAILURE_CODE,
  RESET_INCOMPLETE_MATCHES_FAILURE_CODE,
  SET_TARGET_SCORE_FAILURE_CODE,
  SET_TIMER_DURATION_FAILURE_CODE,
  START_TIMER_FAILURE_CODE,
  SUBMIT_SCORE_FAILURE_CODE,
  SWAP_MATCH_PLAYER_FAILURE_CODE,
  VALIDATE_SCORE_FAILURE_CODE,
  createRound,
  resetIncompleteMatches,
  setTargetScore,
  setTimerDuration,
  startTimer,
  submitScore,
  swapMatchPlayer,
  validateScoreInput,
} from "../../src/matchmaker/round";
import type { CoreErrorCode } from "../../src/api/errors";
import type { Player } from "../../src/matchmaker/types";
import type { Round, RoundMatch } from "../../src/matchmaker/round-types";

const NOW = "2026-12-05T00:00:00.000Z";

function makePlayer(overrides: Partial<Player> = {}): Player {
  return {
    id: "p1",
    name: "小明",
    gender: "male",
    colorFrom: "#0E6B63",
    colorTo: "#134E4A",
    rating: 3,
    restCount: 0,
    gamesPlayed: 0,
    isActive: true,
    createdAt: "2026-08-15T00:00:00.000Z",
    ...overrides,
  };
}

function makePendingMatch(overrides: Partial<RoundMatch> = {}): RoundMatch {
  return {
    id: "m-1",
    courtNumber: 1,
    format: "singles",
    teams: [
      { playerIds: ["p1"], rating: 3 },
      { playerIds: ["p2"], rating: 3 },
    ],
    status: "pending",
    scores: null,
    winner: null,
    completedAt: null,
    playerRatings: [
      { playerId: "p1", before: 3, after: null },
      { playerId: "p2", before: 3, after: null },
    ],
    ...overrides,
  };
}

function makeCompletedMatch(overrides: Partial<RoundMatch> = {}): RoundMatch {
  return makePendingMatch({
    status: "completed",
    scores: { teamA: 11, teamB: 7 },
    winner: "teamA",
    completedAt: NOW,
    playerRatings: [
      { playerId: "p1", before: 3, after: 3.1 },
      { playerId: "p2", before: 3, after: 2.9 },
    ],
    ...overrides,
  });
}

function makeRound(overrides: Partial<Round> = {}): Round {
  return {
    roundNumber: 1,
    createdAt: NOW,
    format: "singles",
    courtCount: 2,
    targetScore: 11,
    scoringMode: "sideOut",
    matches: [makePendingMatch()],
    restingPlayerIds: ["p3"],
    seenSignatures: { teammateKeys: [], opponentKeys: [], fullMatchKeys: [] },
    timer: null,
    ...overrides,
  };
}

const TWO_PLAYERS = [makePlayer({ id: "p1" }), makePlayer({ id: "p2" })];
const THREE_PLAYERS = [...TWO_PLAYERS, makePlayer({ id: "p3" })];

function newMatchId(): string {
  return "new-match";
}

interface FailureLike {
  readonly ok: boolean;
  readonly code?: string;
  readonly message?: string;
  readonly errorCode?: CoreErrorCode;
}

interface ErrorCodeCase {
  readonly name: string;
  readonly trigger: () => FailureLike;
  readonly code: string;
  readonly errorCode: CoreErrorCode;
  readonly message: string;
}

const CASES: readonly ErrorCodeCase[] = [
  {
    name: "createRound 名單為空",
    trigger: () =>
      createRound({ players: [], format: "singles", courtCount: 1, previousRound: null, now: NOW, newMatchId }),
    code: ROUND_FAILURE_CODE.EMPTY_ROSTER,
    errorCode: "round.emptyRoster",
    message: "目前名單尚無任何參賽者，請先新增參賽者後再產生本輪對戰。",
  },
  {
    name: "createRound 全員暫停",
    trigger: () =>
      createRound({
        players: [makePlayer({ id: "p1", isActive: false })],
        format: "singles",
        courtCount: 1,
        previousRound: null,
        now: NOW,
        newMatchId,
      }),
    code: ROUND_FAILURE_CODE.ALL_PAUSED,
    errorCode: "round.allPaused",
    message: "目前所有參賽者皆為暫停出場狀態，請先恢復至少一位的出場狀態後再產生本輪對戰。",
  },
  {
    name: "createRound 人數不足",
    trigger: () =>
      createRound({
        players: [makePlayer({ id: "p1" })],
        format: "singles",
        courtCount: 1,
        previousRound: null,
        now: NOW,
        newMatchId,
      }),
    code: ROUND_FAILURE_CODE.INSUFFICIENT_PLAYERS,
    errorCode: "round.insufficientPlayers",
    message:
      "目前可出場人數不足以組成任何一場單打對戰（至少需要 2 人），請新增參賽者或恢復暫停者的出場狀態後再試一次。",
  },
  {
    name: "createRound 場地數不合法",
    trigger: () =>
      createRound({ players: TWO_PLAYERS, format: "singles", courtCount: 0, previousRound: null, now: NOW, newMatchId }),
    code: ROUND_FAILURE_CODE.INVALID_COURT_COUNT,
    errorCode: "round.invalidCourtCount",
    message: "場地數設定不合法，請調整為 1 到 8 之間的整數後再試一次。",
  },
  {
    name: "setTargetScore 已開始計分",
    trigger: () => setTargetScore(makeRound({ matches: [makeCompletedMatch()] }), 15),
    code: SET_TARGET_SCORE_FAILURE_CODE.SCORING_STARTED,
    errorCode: "round.targetScoreLocked",
    message: "本輪已有場次開始計分，目標分數不可再更改；如需改用其他分制，請於產生新一輪時設定。",
  },
  {
    name: "setTimerDuration 已開始計分",
    trigger: () => setTimerDuration(makeRound({ matches: [makeCompletedMatch()] }), 10),
    code: SET_TIMER_DURATION_FAILURE_CODE.SCORING_STARTED,
    errorCode: "round.timerLocked",
    message: "本輪已有場次開始計分，計時設定不可再更改；如需改用其他計時長度，請於產生新一輪時設定。",
  },
  {
    name: "startTimer 尚未設定計時長度",
    trigger: () => startTimer(makeRound({ timer: null }), NOW),
    code: START_TIMER_FAILURE_CODE.NOT_CONFIGURED,
    errorCode: "round.timerNotConfigured",
    message: "本輪尚未設定計時長度，請先選擇計時長度後再開始計時。",
  },
  {
    name: "startTimer 計時已開始",
    trigger: () => startTimer(makeRound({ timer: { durationMinutes: 10, startedAt: NOW } }), NOW),
    code: START_TIMER_FAILURE_CODE.ALREADY_STARTED,
    errorCode: "round.timerAlreadyStarted",
    message: "本輪計時已經開始，無法重複開始。",
  },
  {
    name: "resetIncompleteMatches 沒有回合",
    trigger: () => resetIncompleteMatches(null, THREE_PLAYERS, { newMatchId }),
    code: RESET_INCOMPLETE_MATCHES_FAILURE_CODE.NO_ROUND,
    errorCode: "round.noRoundToReset",
    message: "目前沒有進行中的回合可以重排，請先產生本輪對戰。",
  },
  {
    name: "resetIncompleteMatches 沒有尚未開始的場次",
    trigger: () => resetIncompleteMatches(makeRound({ matches: [makeCompletedMatch()] }), THREE_PLAYERS, { newMatchId }),
    code: RESET_INCOMPLETE_MATCHES_FAILURE_CODE.NO_PENDING_MATCH,
    errorCode: "round.noPendingMatch",
    message: "本輪已經沒有尚未開始的場次可以重排，如要換一批對戰組合請產生新一輪。",
  },
  {
    name: "resetIncompleteMatches 損壞資料導致場地數不合法",
    // 場次數多於場地數的跨欄位損壞資料：保留 1 場後可用場地為 0。
    trigger: () =>
      resetIncompleteMatches(
        makeRound({
          courtCount: 1,
          matches: [makeCompletedMatch(), makePendingMatch({ id: "m-2", courtNumber: 2 })],
        }),
        THREE_PLAYERS,
        { newMatchId },
      ),
    code: RESET_INCOMPLETE_MATCHES_FAILURE_CODE.INVALID_COURT_COUNT,
    errorCode: "round.invalidCourtCount",
    message: "場地數設定不合法，請調整為 1 到 8 之間的整數後再試一次。",
  },
  {
    name: "validateScoreInput 比分空白",
    trigger: () => validateScoreInput(makePendingMatch(), "", "3", false),
    code: VALIDATE_SCORE_FAILURE_CODE.EMPTY_FIELD,
    errorCode: "score.emptyField",
    message: "兩隊比分皆須填寫，請輸入完整比分後再試一次。",
  },
  {
    name: "validateScoreInput 比分非整數",
    trigger: () => validateScoreInput(makePendingMatch(), "abc", "3", false),
    code: VALIDATE_SCORE_FAILURE_CODE.INVALID_NUMBER,
    errorCode: "score.invalidNumber",
    message: "比分須為有效的整數，請重新輸入。",
  },
  {
    name: "validateScoreInput 比分為負數",
    trigger: () => validateScoreInput(makePendingMatch(), "-1", "3", false),
    code: VALIDATE_SCORE_FAILURE_CODE.NEGATIVE_SCORE,
    errorCode: "score.negativeScore",
    message: "比分不可為負數，請輸入 0 或以上的整數。",
  },
  {
    name: "validateScoreInput 非計時回合平局",
    trigger: () => validateScoreInput(makePendingMatch(), "5", "5", false),
    code: VALIDATE_SCORE_FAILURE_CODE.TIE,
    errorCode: "score.tie",
    message: "非計時回合不得送出平局，兩隊比分相同時無法判定勝方，請確認比分後再試一次。",
  },
  {
    name: "validateScoreInput 場次已完成",
    trigger: () => validateScoreInput(makeCompletedMatch(), "11", "7", false),
    code: VALIDATE_SCORE_FAILURE_CODE.ALREADY_COMPLETED,
    errorCode: "score.alreadyCompleted",
    message: "此場次已完成，無法再次送出比分。",
  },
  {
    name: "submitScore 找不到場次",
    trigger: () =>
      submitScore({ round: makeRound(), players: THREE_PLAYERS, matchId: "missing", rawScoreA: "11", rawScoreB: "7", now: NOW }),
    code: SUBMIT_SCORE_FAILURE_CODE.MATCH_NOT_FOUND,
    errorCode: "score.matchNotFound",
    message: "找不到指定的場次，畫面可能已過期，請重新整理頁面後再試一次。",
  },
  {
    name: "submitScore 評分計算失敗",
    // 名單缺一位該場球員，updateRatings 拋錯後被轉為失敗結果。
    trigger: () =>
      submitScore({
        round: makeRound(),
        players: [makePlayer({ id: "p1" })],
        matchId: "m-1",
        rawScoreA: "11",
        rawScoreB: "7",
        now: NOW,
      }),
    code: SUBMIT_SCORE_FAILURE_CODE.SCORING_FAILED,
    errorCode: "score.scoringFailed",
    message: "這一場的比分無法送出。如果有球員已從名單刪除，請先送出其他場地的比分，再產生下一輪。",
  },
  {
    name: "swapMatchPlayer 找不到場次",
    trigger: () => swapMatchPlayer(makeRound(), "missing", "p1", "p3", THREE_PLAYERS),
    code: SWAP_MATCH_PLAYER_FAILURE_CODE.MATCH_NOT_FOUND,
    errorCode: "swap.matchNotFound",
    message: "找不到指定的場次，畫面可能已過期，請重新整理頁面後再試一次。",
  },
  {
    name: "swapMatchPlayer 場次已開始計分或完成",
    trigger: () => swapMatchPlayer(makeRound({ matches: [makeCompletedMatch()] }), "m-1", "p1", "p3", THREE_PLAYERS),
    code: SWAP_MATCH_PLAYER_FAILURE_CODE.MATCH_NOT_PENDING,
    errorCode: "swap.matchNotPending",
    message: "該場次已開始計分或已完成，無法臨時換人。",
  },
  {
    name: "swapMatchPlayer 換出的球員不在場次中",
    trigger: () => swapMatchPlayer(makeRound(), "m-1", "p9", "p3", THREE_PLAYERS),
    code: SWAP_MATCH_PLAYER_FAILURE_CODE.OUT_PLAYER_NOT_IN_MATCH,
    errorCode: "swap.outPlayerNotInMatch",
    message: "指定要換出的球員不在這場對戰中，請重新整理頁面後再試一次。",
  },
  {
    name: "swapMatchPlayer 換入的球員不在休息名單",
    trigger: () => swapMatchPlayer(makeRound(), "m-1", "p1", "p9", THREE_PLAYERS),
    code: SWAP_MATCH_PLAYER_FAILURE_CODE.IN_PLAYER_NOT_RESTING,
    errorCode: "swap.inPlayerNotResting",
    message: "指定要換入的球員目前不在本輪休息名單中，請重新選擇。",
  },
  {
    name: "swapMatchPlayer 換入的球員為暫停出場",
    trigger: () =>
      swapMatchPlayer(makeRound(), "m-1", "p1", "p3", [...TWO_PLAYERS, makePlayer({ id: "p3", isActive: false })]),
    code: SWAP_MATCH_PLAYER_FAILURE_CODE.IN_PLAYER_NOT_ACTIVE,
    errorCode: "swap.inPlayerNotActive",
    message: "指定要換入的球員目前為暫停出場狀態，請先恢復其出場狀態後再試一次。",
  },
];

describe("核心失敗結果的錯誤碼", () => {
  it("回合、比分與換人的每條失敗路徑都帶對應的錯誤碼且訊息不變", () => {
    expect(CASES).toHaveLength(23);

    for (const testCase of CASES) {
      const result = testCase.trigger();

      expect(result.ok, `${testCase.name}：應為失敗結果`).toBe(false);
      expect(result.code, `${testCase.name}：code`).toBe(testCase.code);
      expect(result.errorCode, `${testCase.name}：errorCode`).toBe(testCase.errorCode);
      expect(result.message, `${testCase.name}：message`).toBe(testCase.message);
    }
  });

  it("人數不足的錯誤帶對戰方式與所需人數參數", () => {
    const singles = createRound({
      players: [makePlayer({ id: "p1" })],
      format: "singles",
      courtCount: 1,
      previousRound: null,
      now: NOW,
      newMatchId,
    });
    const doubles = createRound({
      players: THREE_PLAYERS,
      format: "doubles",
      courtCount: 1,
      previousRound: null,
      now: NOW,
      newMatchId,
    });

    for (const result of [singles, doubles]) {
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errorCode).toBe("round.insufficientPlayers");
      }
    }
    if (!singles.ok) {
      expect(singles.errorParams).toEqual({ format: "singles", required: 2 });
    }
    if (!doubles.ok) {
      expect(doubles.errorParams).toEqual({ format: "doubles", required: 4 });
    }

    // 其餘路徑沒有參數，鍵本身也不得存在。
    for (const testCase of CASES) {
      if (testCase.errorCode === "round.insufficientPlayers") {
        continue;
      }
      expect("errorParams" in testCase.trigger(), `${testCase.name}：不應帶 errorParams`).toBe(false);
    }
  });
});
