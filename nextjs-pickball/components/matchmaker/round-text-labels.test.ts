// components/matchmaker/round-text-labels.test.ts
import { describe, expect, it } from "vitest";
import { createTranslator } from "next-intl";
import type { Round, RoundMatch } from "@pickball/core/matchmaker/round-types";
import type { Player } from "@pickball/core/matchmaker/types";
import { absoluteUrlFor } from "@/i18n/seo";
import { buildRoundText } from "@/lib/matchmaker/round-text";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { createRoundTextLabels } from "./round-text-labels";

const zhLabels = createRoundTextLabels(
	createTranslator({ locale: "zh-TW", messages: zhTW, namespace: "matchmakerExport" }),
);
const enLabels = createRoundTextLabels(createTranslator({ locale: "en", messages: en, namespace: "matchmakerExport" }));

/** 依序為 p1、p2……；第 4 位已離開名單，以 null 表示 */
function makePlayers(names: readonly (string | null)[]): Player[] {
	return names.flatMap((name, index) =>
		name === null
			? []
			: {
					id: `p${index + 1}`,
					name,
					gender: "other" as const,
					colorFrom: "#0E6B63",
					colorTo: "#134E4A",
					rating: 3,
					restCount: 0,
					gamesPlayed: 0,
					isActive: true,
					createdAt: "2026-12-23T00:00:00.000Z",
				},
	);
}

function makeMatch(courtNumber: number, ids: readonly [string, string, string, string]): RoundMatch {
	return {
		id: `m${courtNumber}`,
		courtNumber,
		format: "doubles",
		teams: [
			{ playerIds: ids.slice(0, 2), rating: 6 },
			{ playerIds: ids.slice(2), rating: 6 },
		],
		status: "pending",
		scores: null,
		winner: null,
		completedAt: null,
		playerRatings: ids.map((playerId) => ({ playerId, before: 3, after: null })),
	};
}

const round: Round = {
	roundNumber: 3,
	createdAt: "2026-12-23T01:00:00.000Z",
	format: "doubles",
	courtCount: 2,
	targetScore: 11,
	scoringMode: "sideOut",
	matches: [
		makeMatch(1, ["p1", "p2", "p3", "p4"]),
		{
			...makeMatch(2, ["p5", "p6", "p7", "p8"]),
			status: "completed",
			scores: { teamA: 11, teamB: 7 },
			winner: "teamA",
			completedAt: "2026-12-23T02:00:00.000Z",
		},
	],
	restingPlayerIds: ["p9", "p10"],
	seenSignatures: { teammateKeys: [], opponentKeys: [], fullMatchKeys: [] },
	timer: null,
};

describe("createRoundTextLabels", () => {
	it("中文分享文字的完整內容", () => {
		const players = makePlayers(["王小明", "陳小華", "林大同", null, "張美", "李四", "趙六", "錢七", "孫八", "周九"]);

		expect(buildRoundText(round, players, absoluteUrlFor("zh-TW", "/matchmaker"), zhLabels)).toBe(
			[
				"匹克球對戰分配機　第 3 輪　雙打",
				"場地 1：王小明／陳小華 對 林大同／已離開名單",
				"場地 2：張美／李四 對 趙六／錢七（11 : 7）",
				"休息：孫八、周九",
				"",
				"免登入排對戰：https://nextjs-pickball.wedsatcoming.workers.dev/matchmaker",
			].join("\n"),
		);
	});

	it("英文分享文字的完整內容不含中日韓字元", () => {
		const players = makePlayers(["Amy", "Ben", "Cara", null, "Dan", "Eve", "Finn", "Gus", "Hana", "Ian"]);

		const text = buildRoundText(round, players, absoluteUrlFor("en", "/matchmaker"), enLabels);

		expect(text).toBe(
			[
				"Pickleball Matchmaker · Round 3 · Doubles",
				"Court 1: Amy / Ben vs Cara / Left the roster",
				"Court 2: Dan / Eve vs Finn / Gus (11 : 7)",
				"Resting: Hana, Ian",
				"",
				"Set up matches, no sign-in needed: https://nextjs-pickball.wedsatcoming.workers.dev/en/matchmaker",
			].join("\n"),
		);
		expect(text).not.toMatch(CJK_PATTERN);
	});
});
