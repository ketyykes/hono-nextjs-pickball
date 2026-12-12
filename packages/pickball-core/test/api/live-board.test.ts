import { describe, it, expect } from "vitest";
import {
  LIVE_BOARD_TOKEN_PATTERN,
  LIVE_BOARD_UNAVAILABLE,
  LIVE_SHARE_TTL_MS,
  LiveBoardResponseSchema,
  LiveBoardUnavailableBodySchema,
  LiveShareCreateResponseSchema,
  LiveShareGetResponseSchema,
} from "../../src/api/live-board";

/** 43 字元 base64url 的假分享碼（測試專用，不是任何真實金鑰）。 */
const VALID_TOKEN = "Ab3_-Ab3_-Ab3_-Ab3_-Ab3_-Ab3_-Ab3_-Ab3_-Ab3_-Ab3";

function makeBoard() {
  return {
    expiresAt: "2026-12-12T12:00:00.000Z",
    players: [
      { name: "甲", colorFrom: "#0E6B63", colorTo: "#134E4A" },
      { name: null, colorFrom: null, colorTo: null },
    ],
    round: {
      roundNumber: 1,
      matches: [
        {
          courtNumber: 1,
          status: "completed",
          teams: [[0], [1]],
          score: { teamA: 11, teamB: 7 },
          winner: "teamA",
        },
      ],
      resting: [],
    },
    nextUp: [{ players: [0, 1], outlook: "play" }],
  };
}

describe("api/live-board 契約", () => {
  it("看板與分享的回應契約拒絕多出的欄位，分享碼須為 43 字元 base64url", () => {
    expect(VALID_TOKEN).toHaveLength(43);
    expect(LIVE_BOARD_TOKEN_PATTERN.test(VALID_TOKEN)).toBe(true);

    const valid = LiveBoardResponseSchema.safeParse({ board: makeBoard() });
    expect(valid.success).toBe(true);

    const withRating = makeBoard();
    const leaky = {
      board: {
        ...withRating,
        players: [{ ...withRating.players[0], rating: 4.81 }, withRating.players[1]],
      },
    };
    expect(LiveBoardResponseSchema.safeParse(leaky).success).toBe(false);
    expect(LiveBoardResponseSchema.safeParse({ board: makeBoard(), extra: 1 }).success).toBe(false);

    const createdAt = "2026-12-12T00:00:00.000Z";
    const expiresAt = new Date(Date.parse(createdAt) + LIVE_SHARE_TTL_MS).toISOString();
    expect(LiveShareCreateResponseSchema.safeParse({ token: VALID_TOKEN, createdAt, expiresAt }).success).toBe(true);
    expect(LiveShareCreateResponseSchema.safeParse({ token: VALID_TOKEN.slice(0, 42), createdAt, expiresAt }).success).toBe(false);
    expect(LiveShareCreateResponseSchema.safeParse({ token: `${VALID_TOKEN.slice(0, 42)}+`, createdAt, expiresAt }).success).toBe(false);

    // 查詢回應不得夾帶分享碼或雜湊
    expect(LiveShareGetResponseSchema.safeParse({ share: null }).success).toBe(true);
    expect(LiveShareGetResponseSchema.safeParse({ share: { createdAt, expiresAt } }).success).toBe(true);
    expect(LiveShareGetResponseSchema.safeParse({ share: { createdAt, expiresAt, token: VALID_TOKEN } }).success).toBe(false);

    expect(LIVE_SHARE_TTL_MS).toBe(12 * 60 * 60 * 1000);
    expect(LiveBoardUnavailableBodySchema.safeParse({ error: LIVE_BOARD_UNAVAILABLE }).success).toBe(true);
    expect(LIVE_BOARD_UNAVAILABLE).toBe("LIVE_BOARD_UNAVAILABLE");
  });
});
