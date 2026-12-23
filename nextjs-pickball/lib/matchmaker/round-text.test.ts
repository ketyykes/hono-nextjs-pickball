// lib/matchmaker/round-text.test.ts
import { describe, expect, it } from "vitest";
import type { Round, RoundMatch } from "@pickball/core/matchmaker/round-types";
import type { Player } from "@pickball/core/matchmaker/types";
import { buildRoundText } from "./round-text";
import type { RoundTextLabels } from "./round-text";

const URL_TEXT = "https://site.example/matchmaker";

const labels: RoundTextLabels = {
	title: (roundNumber, format) => `T${roundNumber} ${format}`,
	court: (courtNumber, teamA, teamB) => `C${courtNumber} ${teamA} v ${teamB}`,
	courtWithScore: (courtNumber, teamA, teamB, scores) =>
		`C${courtNumber} ${teamA} v ${teamB} ${scores.teamA}-${scores.teamB}`,
	resting: (names) => `R ${names}`,
	link: (url) => `L ${url}`,
	partnerSeparator: "+",
	nameSeparator: ",",
	missingPlayerName: "GONE",
};

function makePlayer(id: string, overrides: Partial<Player> = {}): Player {
	return {
		id,
		name: `P-${id}`,
		gender: "male",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-12-23T00:00:00.000Z",
		...overrides,
	};
}

function makePlayers(...ids: readonly string[]): Player[] {
	return ids.map((id) => makePlayer(id));
}

function makeMatch(
	courtNumber: number,
	teamA: readonly string[],
	teamB: readonly string[],
	overrides: Partial<RoundMatch> = {},
): RoundMatch {
	return {
		id: `m${courtNumber}`,
		courtNumber,
		format: teamA.length === 1 ? "singles" : "doubles",
		teams: [
			{ playerIds: [...teamA], rating: 6 },
			{ playerIds: [...teamB], rating: 6 },
		],
		status: "pending",
		scores: null,
		winner: null,
		completedAt: null,
		playerRatings: [...teamA, ...teamB].map((playerId) => ({ playerId, before: 3, after: null })),
		...overrides,
	};
}

function makeRound(overrides: Partial<Round>): Round {
	return {
		roundNumber: 3,
		createdAt: "2026-12-23T01:00:00.000Z",
		format: "doubles",
		courtCount: 1,
		targetScore: 11,
		scoringMode: "sideOut",
		matches: [],
		restingPlayerIds: [],
		seenSignatures: { teammateKeys: [], opponentKeys: [], fullMatchKeys: [] },
		timer: null,
		...overrides,
	};
}

describe("buildRoundText", () => {
	it("雙打逐場一行列出場地與兩隊姓名，其後為休息名單與網址", () => {
		const round = makeRound({
			matches: [makeMatch(1, ["a", "b"], ["c", "d"]), makeMatch(2, ["e", "f"], ["g", "h"])],
			restingPlayerIds: ["j", "i"],
		});

		expect(buildRoundText(round, makePlayers("a", "b", "c", "d", "e", "f", "g", "h", "i", "j"), URL_TEXT, labels)).toBe(
			["T3 doubles", "C1 P-a+P-b v P-c+P-d", "C2 P-e+P-f v P-g+P-h", "R P-j,P-i", "", `L ${URL_TEXT}`].join("\n"),
		);
	});

	it("單打每隊只列一人，沒有人休息時不輸出休息行", () => {
		const round = makeRound({ format: "singles", matches: [makeMatch(1, ["a"], ["b"])] });

		expect(buildRoundText(round, makePlayers("a", "b"), URL_TEXT, labels)).toBe(
			["T3 singles", "C1 P-a v P-b", "", `L ${URL_TEXT}`].join("\n"),
		);
	});

	it("已完成場次附比分，計分中與未開打的場次不附", () => {
		const scores = { teamA: 11, teamB: 7 };
		const round = makeRound({
			format: "singles",
			matches: [
				makeMatch(1, ["a"], ["b"], {
					status: "completed",
					scores,
					winner: "teamA",
					completedAt: "2026-12-23T02:00:00.000Z",
				}),
				makeMatch(2, ["c"], ["d"], { status: "scoring", scores }),
				makeMatch(3, ["e"], ["f"]),
			],
		});

		const lines = buildRoundText(round, makePlayers("a", "b", "c", "d", "e", "f"), URL_TEXT, labels).split("\n");

		expect(lines.slice(1, 4)).toEqual(["C1 P-a v P-b 11-7", "C2 P-c v P-d", "C3 P-e v P-f"]);
	});

	it("場上球員已離開名單時以替代文字呈現，休息名單則略過", () => {
		const matches = [makeMatch(1, ["a", "gone1"], ["c", "d"])];
		const players = makePlayers("a", "c", "d", "e");

		const lines = buildRoundText(
			makeRound({ matches, restingPlayerIds: ["gone2", "e"] }),
			players,
			URL_TEXT,
			labels,
		).split("\n");
		expect(lines.slice(1, 3)).toEqual(["C1 P-a+GONE v P-c+P-d", "R P-e"]);

		const everyoneLeft = buildRoundText(makeRound({ matches, restingPlayerIds: ["gone2"] }), players, URL_TEXT, labels);
		expect(everyoneLeft).not.toMatch(/^R /m);
	});

	it("姓名內的換行與連續空白合併為一個空白", () => {
		const round = makeRound({ format: "singles", matches: [makeMatch(1, ["a"], ["b"])], restingPlayerIds: ["c"] });
		const players = [makePlayer("a", { name: "王\n小明" }), makePlayer("b"), makePlayer("c", { name: "A \t B" })];

		const lines = buildRoundText(round, players, URL_TEXT, labels).split("\n");

		expect(lines).toEqual(["T3 singles", "C1 王 小明 v P-b", "R A B", "", `L ${URL_TEXT}`]);
	});

	it("八個場地的雙打仍為一場一行，不以空格對齊", () => {
		const ids = Array.from({ length: 32 }, (_, index) => String(index + 1).padStart(2, "0"));
		const matches = Array.from({ length: 8 }, (_, court) => {
			const [a, b, c, d] = ids.slice(court * 4);
			return makeMatch(court + 1, [a, b], [c, d]);
		});

		const text = buildRoundText(makeRound({ courtCount: 8, matches }), makePlayers(...ids), URL_TEXT, labels);

		expect(text.split("\n").filter((line) => line.startsWith("C"))).toHaveLength(8);
		for (const id of ids) {
			expect(text.split(`P-${id}`), id).toHaveLength(2);
		}
		expect(text).not.toMatch(/ {2,}/);
	});

	it("文字不含強度與休息次數，也不修改輸入", () => {
		const players = ["a", "b", "c"].map((id) => makePlayer(id, { rating: 7.654, restCount: 987 }));
		const round = makeRound({ format: "singles", matches: [makeMatch(1, ["a"], ["b"])], restingPlayerIds: ["c"] });
		const before = structuredClone({ round, players });

		const text = buildRoundText(round, players, URL_TEXT, labels);

		expect(text).not.toMatch(/7\.654|987|male/);
		expect({ round, players }).toEqual(before);
	});
});
