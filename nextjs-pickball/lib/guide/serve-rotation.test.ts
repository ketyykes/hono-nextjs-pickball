import { isDeepStrictEqual } from "node:util";
import { describe, expect, it } from "vitest";
import { createInitialState, scoreboardReducer } from "@pickball/core/scoreboard/reducer";
import type { ScoreboardState, Team } from "@pickball/core/scoreboard/types";
import { startTracker, trackRally, type CourtTracker } from "@/tests/helpers/court-tracker";
import { playRallies } from "@/tests/helpers/play-rallies";
import { describeLastRally, getRotationView } from "./serve-rotation";

// us 是 A 隊、them 是 B 隊
const AFTER_POINT = {
	us: { right: "A2", left: "A1" },
	them: { right: "B1", left: "B2" },
};

const PLAYER_NAMES: Record<string, string> = { "us-A": "A1", "us-B": "A2", "them-A": "B1", "them-B": "B2" };

describe("雙打發球輪轉", () => {
	it("開局由 A1 站右側發球給 B1，報 0-0-2", () => {
		const state = playRallies([]);

		expect(getRotationView(state)).toEqual({
			positions: { us: { right: "A1", left: "A2" }, them: { right: "B1", left: "B2" } },
			serve: { team: "us", side: "right", server: "A1", receiver: "B1" },
			scoreCall: "0-0-2",
		});
		expect(describeLastRally(state)).toEqual({ kind: "start" });
	});

	it("發球方得分後同隊互換左右，同一人續發", () => {
		expect(getRotationView(playRallies(["us"]))).toEqual({
			positions: AFTER_POINT,
			serve: { team: "us", side: "left", server: "A1", receiver: "B2" },
			scoreCall: "1-0-2",
		});
	});

	it("換邊發球與換第二發球員時四個人的站位不變", () => {
		expect(getRotationView(playRallies(["us", "them"]))).toEqual({
			positions: AFTER_POINT,
			serve: { team: "them", side: "right", server: "B1", receiver: "A2" },
			scoreCall: "0-1-1",
		});
		expect(getRotationView(playRallies(["us", "them", "us"]))).toEqual({
			positions: AFTER_POINT,
			serve: { team: "them", side: "left", server: "B2", receiver: "A1" },
			scoreCall: "0-1-2",
		});
	});

	it("十球以內的所有局面都與四人站位追蹤器一致", () => {
		const teams: Team[] = ["us", "them"];
		const mismatches: string[] = [];
		let visited = 0;

		function visit(state: ScoreboardState, court: CourtTracker, depth: number) {
			visited += 1;
			const side = court.server === court.right[court.servingTeam] ? "right" : "left";
			const receivingTeam = court.servingTeam === "us" ? "them" : "us";
			const expected = {
				positions: {
					us: { right: PLAYER_NAMES[court.right.us], left: PLAYER_NAMES[court.left.us] },
					them: { right: PLAYER_NAMES[court.right.them], left: PLAYER_NAMES[court.left.them] },
				},
				serve: {
					team: court.servingTeam,
					side,
					server: PLAYER_NAMES[court.server],
					receiver: PLAYER_NAMES[court[side][receivingTeam]],
				},
			};
			const { positions, serve } = getRotationView(state);
			if (!isDeepStrictEqual({ positions, serve }, expected)) {
				mismatches.push(state.history.map((event) => event.winner).join(" "));
			}
			if (depth === 0) return;
			for (const winner of teams) {
				visit(scoreboardReducer(state, { type: "RALLY_WON", winner }), trackRally(court, winner), depth - 1);
			}
		}

		visit(createInitialState(), startTracker("us"), 10);
		expect(visited).toBe(2047);
		expect(mismatches).toEqual([]);
	});

	it("每一球的說明對應實際發生的變化", () => {
		const cases: [Team[], ReturnType<typeof describeLastRally>][] = [
			[["us"], { kind: "point", team: "A", server: "A1" }],
			[["us", "them"], { kind: "sideOut", from: "A", to: "B", server: "B1" }],
			[["us", "them", "us"], { kind: "secondServer", team: "B", server: "B2", side: "left" }],
			[["us", "them", "us", "us"], { kind: "sideOut", from: "B", to: "A", server: "A2" }],
		];
		for (const [winners, note] of cases) {
			expect(describeLastRally(playRallies(winners)), winners.join(" ")).toEqual(note);
		}
	});

	it("這局結束後沒有發球員，只報兩隊分數", () => {
		const state = playRallies(Array.from({ length: 11 }, () => "us" as const));

		expect(getRotationView(state)).toMatchObject({ serve: null, scoreCall: "11-0" });
		expect(describeLastRally(state)).toEqual({ kind: "finished", team: "A" });
	});
});
