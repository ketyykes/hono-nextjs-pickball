import { describe, it, expect } from "vitest";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import type { PlayerBadge, ScoreboardState } from "@pickball/core/scoreboard/types";
import { MISSING_PLAYER_NAME } from "../missing-player";
import { buildScoreOverlayContent, type OverlayTexts } from "./score-overlay";

const zhTexts: OverlayTexts = {
	teamUs: "我方",
	teamThem: "對方",
	missingPlayer: "已離開名單",
	winner: "勝",
	pair: (first, second) => `${first}／${second}`,
};

function makeState(overrides: Partial<ScoreboardState> = {}): ScoreboardState {
	return { ...createInitialState(), status: "playing", ...overrides };
}

function badge(name: string): PlayerBadge {
	return { name, colorFrom: "#000000", colorTo: "#111111", foreground: "#ffffff" };
}

describe("buildScoreOverlayContent", () => {
	it("獨立計分板的比分條以我方與對方為隊名並帶入兩隊分數", () => {
		const content = buildScoreOverlayContent(
			makeState({
				mode: "doubles",
				scoringMode: "sideOut",
				scores: { us: 7, them: 5 },
				servingTeam: "us",
				serverNumber: 2,
				teamPlayers: null,
			}),
			zhTexts,
		);

		expect(content.us).toEqual({ label: "我方", score: 7, marker: "serve2", highlighted: true });
		expect(content.them).toEqual({ label: "對方", score: 5, marker: "none", highlighted: false });
		expect(content.winnerText).toBe("勝");
	});

	it("只有雙打發球得分制以兩顆點表示第二發", () => {
		const states = [
			makeState({ mode: "doubles", scoringMode: "sideOut", servingTeam: "them", serverNumber: 1 }),
			makeState({ mode: "doubles", scoringMode: "rally", servingTeam: "them", serverNumber: 2 }),
			makeState({ mode: "singles", scoringMode: "sideOut", servingTeam: "them", serverNumber: 2 }),
		];

		for (const state of states) {
			const content = buildScoreOverlayContent(state, zhTexts);
			expect(content.them.marker).toBe("serve1");
			expect(content.us.marker).toBe("none");
		}
	});

	it("比賽結束時只標記獲勝方", () => {
		const themWon = buildScoreOverlayContent(
			makeState({ status: "finished", scores: { us: 9, them: 11 }, winner: "them" }),
			zhTexts,
		);
		expect(themWon.them.marker).toBe("winner");
		expect(themWon.them.highlighted).toBe(true);
		expect(themWon.us.marker).toBe("none");
		expect(themWon.us.highlighted).toBe(false);

		const usWon = buildScoreOverlayContent(
			makeState({ status: "finished", scores: { us: 11, them: 9 }, winner: null }),
			zhTexts,
		);
		expect(usWon.us.marker).toBe("winner");
	});

	it("綁定場次的比分條顯示球員姓名", () => {
		const doubles = buildScoreOverlayContent(
			makeState({
				mode: "doubles",
				teamPlayers: {
					us: [badge("小明"), badge("阿華")],
					them: [badge(MISSING_PLAYER_NAME), badge("胖虎")],
				},
			}),
			zhTexts,
		);
		expect(doubles.us.label).toBe("小明／阿華");
		expect(doubles.them.label).toBe("已離開名單／胖虎");

		const singles = buildScoreOverlayContent(
			makeState({
				mode: "singles",
				teamPlayers: { us: [badge("小明")], them: [badge("胖虎")] },
			}),
			zhTexts,
		);
		expect(singles.us.label).toBe("小明");
		expect(singles.them.label).toBe("胖虎");
	});
});
