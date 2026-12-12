import { describe, it, expect } from "vitest";
import { NewSessionResponseSchema } from "../../src/api/round";

/** 產生符合 PlayerSchema 的參賽者。 */
function makePlayer(id: string) {
  return {
    id,
    name: "小明",
    gender: "male",
    colorFrom: "#0E6B63",
    colorTo: "#134E4A",
    rating: 3,
    restCount: 0,
    gamesPlayed: 0,
    isActive: true,
    createdAt: "2026-08-15T00:00:00.000Z",
  };
}

describe("開新球聚回應契約", () => {
  it("NewSessionResponseSchema 接受版本為正整數的參賽者清單並拒絕版本 0", () => {
    expect(
      NewSessionResponseSchema.safeParse({
        players: [{ data: makePlayer("p1"), version: 2 }],
      }).success,
    ).toBe(true);
    expect(
      NewSessionResponseSchema.safeParse({
        players: [{ data: makePlayer("p1"), version: 0 }],
      }).success,
    ).toBe(false);
  });
});
