import { describe, it, expect } from "vitest";
import { LiveBoardResponseSchema } from "../../src/api/live-board";
import { projectLiveBoard } from "../../src/matchmaker/live-board";
import { createRound } from "../../src/matchmaker/round";
import type { MatchFormat } from "../../src/matchmaker/allocation-types";
import type { Round } from "../../src/matchmaker/round-types";
import type { Player } from "../../src/matchmaker/types";

// 禁用鍵名清單刻意寫死在測試檔內、不從實作匯入：實作若漏改白名單，這裡才抓得到。
const FORBIDDEN_KEYS = [
  "rating",
  "restCount",
  "id",
  "gender",
  "gamesPlayed",
  "isActive",
  "createdAt",
  "completedAt",
  "doublesComposition",
  "playerRatings",
  "targetScore",
  "scoringMode",
  "timer",
  "seenSignatures",
  "format",
  "userId",
  "email",
  "tokenHash",
  "token_hash",
];

// 互不相同的非整數，數值掃描才不會與序號、場地號或比分相撞。
const RATINGS = [2.37, 3.18, 4.81, 5.06, 6.13, 6.92, 7.59, 1.44, 2.85];

const EXPIRES_AT = "2026-12-12T12:00:00.000Z";
const NOW = "2026-12-12T00:00:00.000Z";

/** 完整參賽者建構器，預設值皆為合法值，個別欄位由 overrides 覆寫。 */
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

/** 產生 n 位出場中的參賽者；id 與姓名互不相同，ratings 與 restCounts 依序套用。 */
function makeRoster(
  count: number,
  options: { ratings?: readonly number[]; restCounts?: readonly number[] } = {},
): Player[] {
  return Array.from({ length: count }, (_, index) =>
    makePlayer({
      id: `pid-${String.fromCharCode(97 + index)}${index}`,
      name: `球員${String.fromCharCode(65 + index)}`,
      gender: index % 2 === 0 ? "male" : "female",
      rating: options.ratings?.[index] ?? RATINGS[index % RATINGS.length],
      restCount: options.restCounts?.[index] ?? 0,
    }),
  );
}

/** 以固定的 id 產生器呼叫 createRound，不用亂數。 */
function buildRound(
  players: readonly Player[],
  format: MatchFormat,
  courtCount: number,
  previousRound: Round | null = null,
): Round {
  let counter = 0;
  const result = createRound({
    players,
    format,
    courtCount,
    previousRound,
    now: NOW,
    newMatchId: () => `match-${(counter += 1)}`,
  });
  if (!result.ok) {
    throw new Error(`測試前置的 createRound 失敗：${result.code}`);
  }
  return result.round;
}

/** 遞迴收集所有鍵名與數值。 */
function scan(value: unknown, keys: Set<string>, numbers: number[]): void {
  if (typeof value === "number") {
    numbers.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) scan(item, keys, numbers);
  } else if (value !== null && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      keys.add(key);
      scan(child, keys, numbers);
    }
  }
}

/** 遞迴收集所有字串值。 */
function collectStrings(value: unknown, strings: string[]): void {
  if (typeof value === "string") {
    strings.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, strings);
  } else if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) collectStrings(child, strings);
  }
}

/** 雙打 2 場地的回合：第 1 場地已完成（11:7）、第 2 場地計分中。 */
function buildTwoCourtRound(players: readonly Player[]): Round {
  const generated = buildRound(players, "doubles", 2);
  return {
    ...generated,
    matches: generated.matches.map((match) => {
      if (match.courtNumber === 1) {
        return {
          ...match,
          status: "completed" as const,
          scores: { teamA: 11, teamB: 7 },
          winner: "teamA" as const,
          completedAt: "2026-12-12T01:00:00.000Z",
          playerRatings: match.playerRatings.map((entry) => ({ ...entry, after: entry.before + 0.07 })),
        };
      }
      return { ...match, status: "scoring" as const };
    }),
  };
}

describe("projectLiveBoard", () => {
  it("看板投影只輸出白名單欄位，遞迴掃描不含禁用鍵名與強度分數值", () => {
    const players = makeRoster(9);
    const round = buildTwoCourtRound(players);

    const board = projectLiveBoard({ players, round, expiresAt: EXPIRES_AT });

    expect(LiveBoardResponseSchema.safeParse({ board }).success).toBe(true);

    const keys = new Set<string>();
    const numbers: number[] = [];
    scan(board, keys, numbers);
    for (const forbidden of FORBIDDEN_KEYS) {
      expect(keys.has(forbidden), forbidden).toBe(false);
    }

    const secretNumbers = new Set<number>([
      ...players.map((player) => player.rating),
      ...round.matches.flatMap((match) => match.teams.map((team) => team.rating)),
      ...round.matches.flatMap((match) => match.playerRatings.flatMap((entry) => [entry.before, entry.after ?? NaN])),
    ]);
    // 強度分數都是非整數，序號與比分才不會誤判
    expect([...secretNumbers].every((value) => !Number.isInteger(value))).toBe(true);
    for (const value of numbers) {
      expect(secretNumbers.has(value), String(value)).toBe(false);
    }
  });

  it("看板以看板內序號引用參賽者，輸出不含參賽者 id", () => {
    const players = makeRoster(9);
    const round = buildTwoCourtRound(players);

    const board = projectLiveBoard({ players, round, expiresAt: EXPIRES_AT });

    expect(board.players.map((player) => player.name)).toEqual(players.map((player) => player.name));
    expect(board.round).not.toBeNull();
    const projectedRound = board.round!;
    const nameById = new Map(players.map((player) => [player.id, player.name]));

    expect(projectedRound.matches.map((match) => match.courtNumber)).toEqual(round.matches.map((match) => match.courtNumber));
    // 索引依名單順序遞增排列（不沿用回合內依強度排序的先後），因此只比對姓名集合
    round.matches.forEach((match, matchIndex) => {
      match.teams.forEach((team, teamIndex) => {
        const indices = projectedRound.matches[matchIndex].teams[teamIndex];
        expect(indices.map((index) => board.players[index].name).sort()).toEqual(
          team.playerIds.map((id) => nameById.get(id)).sort(),
        );
      });
    });
    expect(projectedRound.resting.map((index) => board.players[index].name).sort()).toEqual(
      round.restingPlayerIds.map((id) => nameById.get(id)).sort(),
    );
    expect(projectedRound.resting).toHaveLength(1);

    const strings: string[] = [];
    collectStrings(board, strings);
    const ids = new Set(players.map((player) => player.id));
    for (const text of strings) {
      expect(ids.has(text), text).toBe(false);
    }
  });

  it("看板的休息名單與每隊成員依名單順序遞增，不隨強度排序或強度分數變動", () => {
    const ascending = (values: readonly number[]) => values.every((value, i) => i === 0 || values[i - 1] < value);
    const projectRoundOnly = (players: readonly Player[], round: Round) =>
      projectLiveBoard({ players, round, expiresAt: EXPIRES_AT }).round!;

    const players = makeRoster(9);
    const round = buildTwoCourtRound(players);
    const projected = projectRoundOnly(players, round);

    // 每個回合內的 playerIds 顛倒排列（等同強度排序的先後不同），投影結果必須相同
    const reversedRound: Round = {
      ...round,
      matches: round.matches.map((match) => ({
        ...match,
        teams: [
          { ...match.teams[0], playerIds: match.teams[0].playerIds.slice().reverse() },
          { ...match.teams[1], playerIds: match.teams[1].playerIds.slice().reverse() },
        ],
      })),
      restingPlayerIds: round.restingPlayerIds.slice().reverse(),
    };
    expect(projectRoundOnly(players, reversedRound)).toEqual(projected);

    // 強度分數顛倒的名單產生的回合，序號同樣遞增
    const swappedPlayers = makeRoster(9, { ratings: RATINGS.slice(0, 9).reverse() });
    const swappedProjected = projectRoundOnly(swappedPlayers, buildTwoCourtRound(swappedPlayers));
    for (const result of [projected, swappedProjected]) {
      expect(ascending(result.resting)).toBe(true);
      for (const match of result.matches) {
        expect(ascending(match.teams[0])).toBe(true);
        expect(ascending(match.teams[1])).toBe(true);
      }
    }
  });

  it("本輪中已離開名單的參賽者以 null 呈現，暫停出場且不在本輪者不輸出", () => {
    const original = makeRoster(6);
    const round = buildRound(original, "doubles", 1);
    const firstMatch = round.matches[0];
    const leftId = firstMatch.teams[0].playerIds[0];
    const pausedAfterId = firstMatch.teams[1].playerIds[0];
    const pausedOutside = makePlayer({
      id: "pid-outside",
      name: "場外暫停者",
      rating: 1.44,
      isActive: false,
    });
    const players: Player[] = [
      ...original
        .filter((player) => player.id !== leftId)
        .map((player) => (player.id === pausedAfterId ? { ...player, isActive: false } : player)),
      pausedOutside,
    ];
    const leftName = original.find((player) => player.id === leftId)!.name;
    const pausedAfterName = original.find((player) => player.id === pausedAfterId)!.name;

    const board = projectLiveBoard({ players, round, expiresAt: EXPIRES_AT });

    const last = board.players[board.players.length - 1];
    expect(last).toEqual({ name: null, colorFrom: null, colorTo: null });
    const leftIndex = board.players.length - 1;
    expect(board.round!.matches[0].teams[0]).toContain(leftIndex);
    expect(board.players.some((player) => player.name === leftName)).toBe(false);

    expect(board.players.some((player) => player.name === pausedOutside.name)).toBe(false);

    const pausedAfterIndex = board.players.findIndex((player) => player.name === pausedAfterName);
    expect(pausedAfterIndex).toBeGreaterThanOrEqual(0);
    expect(board.round!.matches[0].teams[1]).toContain(pausedAfterIndex);
    for (const tier of board.nextUp) {
      expect(tier.players).not.toContain(pausedAfterIndex);
      expect(tier.players).not.toContain(leftIndex);
    }
  });

  it("計分中場次輸出為 pending 且不帶比分，已完成場次輸出比分與勝方", () => {
    const players = makeRoster(12);
    const generated = buildRound(players, "doubles", 3);
    const round: Round = {
      ...generated,
      matches: generated.matches.map((match) => {
        if (match.courtNumber === 1) {
          // 即使內部資料帶著進行中的比分，也不得外露
          return { ...match, status: "scoring" as const, scores: { teamA: 5, teamB: 3 } };
        }
        if (match.courtNumber === 2) {
          return {
            ...match,
            status: "completed" as const,
            scores: { teamA: 12, teamB: 10 },
            winner: "teamA" as const,
            completedAt: "2026-12-12T01:00:00.000Z",
            playerRatings: match.playerRatings.map((entry) => ({ ...entry, after: entry.before })),
          };
        }
        return match;
      }),
    };

    const board = projectLiveBoard({ players, round, expiresAt: EXPIRES_AT });

    const [scoring, completed, pending] = board.round!.matches;
    expect(scoring).toMatchObject({ courtNumber: 1, status: "pending", score: null, winner: null });
    expect(completed).toMatchObject({
      courtNumber: 2,
      status: "completed",
      score: { teamA: 12, teamB: 10 },
      winner: "teamA",
    });
    expect(pending).toMatchObject({ courtNumber: 3, status: "pending", score: null, winner: null });
  });

  it("沒有回合時 round 為 null，下一輪預估標為 unknown", () => {
    const players = makeRoster(3, { restCounts: [1, 0, 0] });

    const board = projectLiveBoard({ players, round: null, expiresAt: EXPIRES_AT });

    expect(board.round).toBeNull();
    expect(board.players.map((player) => player.name)).toEqual(players.map((player) => player.name));
    expect(board.nextUp.map((tier) => tier.players)).toEqual([[0], [1, 2]]);
    expect(board.nextUp.every((tier) => tier.outlook === "unknown")).toBe(true);
    expect(LiveBoardResponseSchema.safeParse({ board }).success).toBe(true);
  });

  it("下一輪預估依休息次數由多到少分層，層內依名單順序且不受強度分數影響", () => {
    const restCounts = [2, 0, 2, 1, 0, 0];
    const ascending = makeRoster(6, { restCounts, ratings: [2.37, 3.18, 4.81, 5.06, 6.13, 6.92] });
    const descending = makeRoster(6, { restCounts, ratings: [6.92, 6.13, 5.06, 4.81, 3.18, 2.37] });
    const round = buildRound(ascending, "doubles", 1);

    const first = projectLiveBoard({ players: ascending, round, expiresAt: EXPIRES_AT });
    const second = projectLiveBoard({ players: descending, round, expiresAt: EXPIRES_AT });

    expect(first.nextUp.map((tier) => tier.players)).toEqual([[0, 2], [3], [1, 4, 5]]);
    expect(second.nextUp).toEqual(first.nextUp);
  });

  it("下一輪預估依本輪對戰方式與場地數標示 play、partial 與 rest", () => {
    const players = makeRoster(6, {
      restCounts: [2, 0, 2, 1, 0, 0],
      ratings: [2.37, 3.18, 4.81, 5.06, 6.13, 6.92],
    });

    const doubles = projectLiveBoard({
      players,
      round: buildRound(players, "doubles", 1),
      expiresAt: EXPIRES_AT,
    });
    const singles = projectLiveBoard({
      players,
      round: buildRound(players, "singles", 1),
      expiresAt: EXPIRES_AT,
    });

    expect(doubles.nextUp.map((tier) => tier.outlook)).toEqual(["play", "play", "partial"]);
    expect(singles.nextUp.map((tier) => tier.outlook)).toEqual(["play", "rest", "rest"]);
  });

  it("下一輪預估與 createRound 實際選出的出場名單一致，含上一輪休息者尚未結算的情況", () => {
    const scenarios: readonly (readonly number[])[] = [
      [1, 0, 0, 0, 0, 0, 0],
      [2, 2, 1, 1, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0],
    ];

    for (const restCounts of scenarios) {
      const players = makeRoster(7, { restCounts });
      // 上一輪的休息者其休息次數尚未加 1：createRound 在產生下一輪時才結算
      const previousRound = buildRound(players, "doubles", 1);
      expect(previousRound.restingPlayerIds.length).toBeGreaterThan(0);

      const board = projectLiveBoard({ players, round: previousRound, expiresAt: EXPIRES_AT });
      const next = buildRound(players, "doubles", 1, previousRound);
      const nextPlaying = new Set(next.matches.flatMap((match) => match.teams.flatMap((team) => team.playerIds)));
      const idsOf = (tiers: typeof board.nextUp) =>
        new Set(tiers.flatMap((tier) => tier.players.map((index) => players.find((player) => player.name === board.players[index].name)!.id)));

      const playTier = idsOf(board.nextUp.filter((tier) => tier.outlook === "play"));
      const partialTier = idsOf(board.nextUp.filter((tier) => tier.outlook === "partial"));
      const restTier = idsOf(board.nextUp.filter((tier) => tier.outlook === "rest"));

      for (const id of playTier) expect(nextPlaying.has(id), `play ${id}`).toBe(true);
      for (const id of restTier) expect(nextPlaying.has(id), `rest ${id}`).toBe(false);
      for (const id of nextPlaying) {
        expect(playTier.has(id) || partialTier.has(id), `playing ${id}`).toBe(true);
      }
      expect(nextPlaying.size).toBe(4);
    }
  });
});
