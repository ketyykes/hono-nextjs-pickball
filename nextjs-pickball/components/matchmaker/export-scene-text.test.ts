// components/matchmaker/export-scene-text.test.ts
import { describe, it, expect } from "vitest";
import { createTranslator } from "next-intl";
import { createExportSceneText } from "./export-scene-text";
import { buildExportScene } from "@/lib/matchmaker/export-scene";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import type { MatchFormat } from "@pickball/core/matchmaker/allocation-types";
import type { Round, RoundMatch } from "@pickball/core/matchmaker/round-types";
import type { Player } from "@pickball/core/matchmaker/types";

const enText = createExportSceneText(
	createTranslator({ locale: "en", messages: en, namespace: "matchmakerExport" }),
);
const zhText = createExportSceneText(
	createTranslator({ locale: "zh-TW", messages: zhTW, namespace: "matchmakerExport" }),
);

function makePlayer(id: string): Player {
	return {
		id,
		name: `Player ${id}`,
		gender: "male",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-08-16T00:00:00.000Z",
	};
}

/** 以兩隊球員 id 組出一場對戰；doubles 每隊兩人，singles 每隊一人。 */
function makeMatch(
	courtNumber: number,
	format: MatchFormat,
	overrides: Partial<RoundMatch> = {},
): RoundMatch {
	const ids =
		format === "doubles"
			? [`c${courtNumber}a`, `c${courtNumber}b`, `c${courtNumber}c`, `c${courtNumber}d`]
			: [`c${courtNumber}a`, `c${courtNumber}c`];
	const half = ids.length / 2;
	return {
		id: `match-${courtNumber}`,
		courtNumber,
		format,
		teams: [
			{ playerIds: ids.slice(0, half), rating: 5 },
			{ playerIds: ids.slice(half), rating: 6 },
		],
		status: "pending",
		scores: null,
		winner: null,
		completedAt: null,
		playerRatings: ids.map((playerId) => ({ playerId, before: 5, after: null })),
		...overrides,
	};
}

function completed(
	courtNumber: number,
	format: MatchFormat,
	scores: { teamA: number; teamB: number },
	winner: "teamA" | "teamB" | "draw",
): RoundMatch {
	return makeMatch(courtNumber, format, {
		status: "completed",
		scores,
		winner,
		completedAt: "2026-08-16T01:00:00.000Z",
	});
}

function makeRound(roundNumber: number, format: MatchFormat, matches: RoundMatch[]): Round {
	return {
		roundNumber,
		createdAt: "2026-08-16T00:00:00.000Z",
		format,
		courtCount: matches.length,
		targetScore: 11,
		scoringMode: "sideOut",
		matches,
		restingPlayerIds: [],
		seenSignatures: { teammateKeys: [], opponentKeys: [], fullMatchKeys: [] },
		timer: null,
	};
}

/** 場地 2、3 的球員在名單內，場地 4 的球員全部不在名單內。 */
const rosterPlayers: Player[] = ["c2a", "c2b", "c2c", "c2d", "c3a", "c3b", "c3c", "c3d"].map(makePlayer);

describe("createExportSceneText", () => {
	it("英文語系的匯出標題、場地標示、比分狀態與替代姓名為英文", () => {
		const round = makeRound(3, "doubles", [
			completed(2, "doubles", { teamA: 11, teamB: 7 }, "teamA"),
			completed(3, "doubles", { teamA: 9, teamB: 9 }, "draw"),
			makeMatch(4, "doubles"),
		]);

		const scene = buildExportScene(round, rosterPlayers, enText);

		expect(scene.title).toBe("Pickleball Matchmaker · Round 3 · Doubles");
		expect(scene.courts.map((court) => court.label)).toEqual(["Court 2", "Court 3", "Court 4"]);
		expect(scene.courts.map((court) => court.statusText)).toEqual([
			"11 : 7 · Team 1 wins",
			"9 : 9 · Draw",
			"Not finished",
		]);
		expect(scene.courts[2].tiles.map((tile) => tile.name)).toEqual([
			"Left the roster",
			"Left the roster",
			"Left the roster",
			"Left the roster",
		]);
		expect(scene.courts[0].tiles.map((tile) => tile.name)).toContain("Player c2a");
	});

	it("英文語系的單打標題與第二隊獲勝狀態", () => {
		const round = makeRound(12, "singles", [completed(1, "singles", { teamA: 5, teamB: 11 }, "teamB")]);

		const scene = buildExportScene(round, [], enText);

		expect(scene.title).toBe("Pickleball Matchmaker · Round 12 · Singles");
		expect(scene.courts[0].label).toBe("Court 1");
		expect(scene.courts[0].statusText).toBe("5 : 11 · Team 2 wins");
	});

	it("中文語系的場地標示與畫布原本繪製的文字相同", () => {
		const round = makeRound(3, "doubles", [
			completed(1, "doubles", { teamA: 11, teamB: 7 }, "teamA"),
			completed(2, "doubles", { teamA: 9, teamB: 9 }, "draw"),
			makeMatch(3, "doubles"),
		]);

		const scene = buildExportScene(round, [], zhText);

		expect(scene.title).toBe("匹克球對戰分配機　第 3 輪　雙打");
		expect(scene.courts.map((court) => court.label)).toEqual(["場地 1", "場地 2", "場地 3"]);
		expect(scene.courts.map((court) => court.statusText)).toEqual([
			"11 : 7　第一隊獲勝",
			"9 : 9　平手",
			"未完成",
		]);
		expect(scene.courts[2].tiles[0].name).toBe("已離開名單");
	});

	it("中文語系的單打標題與第二隊獲勝狀態", () => {
		const round = makeRound(1, "singles", [completed(1, "singles", { teamA: 5, teamB: 11 }, "teamB")]);

		const scene = buildExportScene(round, [], zhText);

		expect(scene.title).toBe("匹克球對戰分配機　第 1 輪　單打");
		expect(scene.courts[0].statusText).toBe("5 : 11　第二隊獲勝");
	});

	it("App 名稱取自 matchmakerExport 的 scene.appName", () => {
		expect(enText.appName).toBe(en.matchmakerExport.scene.appName);
		expect(zhText.appName).toBe(zhTW.matchmakerExport.scene.appName);
	});
});
