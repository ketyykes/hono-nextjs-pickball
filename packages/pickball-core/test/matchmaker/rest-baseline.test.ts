import { describe, it, expect } from "vitest";
import {
  canStartNewSession,
  newSessionRestResets,
  restBaseline,
  restCountOnJoin,
} from "../../src/matchmaker/rest-baseline";
import type { Round } from "../../src/matchmaker/round-types";
import type { Player } from "../../src/matchmaker/types";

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

/** 只需要「非 null」的最小合法回合。 */
function makeRound(): Round {
  return {
    roundNumber: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    format: "singles",
    courtCount: 1,
    targetScore: 11,
    scoringMode: "sideOut",
    matches: [],
    restingPlayerIds: [],
    seenSignatures: { teammateKeys: [], opponentKeys: [], fullMatchKeys: [] },
    timer: null,
  };
}

describe("休息次數基準與開新球聚的純函式", () => {
  it("restBaseline 取其他出場中參賽者休息次數的最小值，排除本人與暫停出場者", () => {
    const players = [
      makePlayer({ id: "a", restCount: 2 }),
      makePlayer({ id: "b", restCount: 5 }),
      makePlayer({ id: "c", restCount: 0, isActive: false }),
    ];

    expect(restBaseline(players, "a")).toBe(5);
    expect(restBaseline(players, "x")).toBe(2);
  });

  it("沒有其他出場中參賽者時 restBaseline 為 null", () => {
    expect(restBaseline([], "x")).toBeNull();
    expect(restBaseline([makePlayer({ id: "a", restCount: 3, isActive: false })], "x")).toBeNull();
    expect(restBaseline([makePlayer({ id: "a", restCount: 3 })], "a")).toBeNull();
  });

  it("restCountOnJoin 只升不降：本人較低時提升到基準，較高時保留", () => {
    const players = [
      makePlayer({ id: "a", restCount: 4 }),
      makePlayer({ id: "b", restCount: 6 }),
    ];

    expect(restCountOnJoin(players, "x", 1)).toBe(4);
    expect(restCountOnJoin(players, "x", 9)).toBe(9);
  });

  it("沒有基準時 restCountOnJoin 保留本人的值", () => {
    const paused = [makePlayer({ id: "a", restCount: 3, isActive: false })];

    expect(restCountOnJoin(paused, "a", 3)).toBe(3);
    expect(restCountOnJoin([], "x", 0)).toBe(0);
  });

  it("newSessionRestResets 對休息次數大於 0 的參賽者（含暫停出場者）產生歸零", () => {
    const players = [
      makePlayer({ id: "a", restCount: 3 }),
      makePlayer({ id: "b", restCount: 2, isActive: false }),
      makePlayer({ id: "c", restCount: 0 }),
    ];
    const snapshot = structuredClone(players);

    expect(newSessionRestResets(players)).toEqual([
      { id: "a", restCount: 0 },
      { id: "b", restCount: 0 },
    ]);
    expect(players).toEqual(snapshot);
  });

  it("canStartNewSession 在有回合或任一休息次數大於 0 時為真，否則為假", () => {
    const zero = [makePlayer({ id: "a" }), makePlayer({ id: "b" })];
    const pausedWithRest = [
      makePlayer({ id: "a" }),
      makePlayer({ id: "b", restCount: 1, isActive: false }),
    ];

    expect(canStartNewSession(zero, null)).toBe(false);
    expect(canStartNewSession(zero, makeRound())).toBe(true);
    expect(canStartNewSession(pausedWithRest, null)).toBe(true);
    expect(canStartNewSession([], null)).toBe(false);
  });
});
