import { env } from "cloudflare:workers";
import type { Player } from "@pickball/core/matchmaker/types";
import { describe, expect, it } from "vitest";
import { getDb } from "../src/db/client";
import { matchmakerPlayers } from "../src/db/schema";
import "../src/index";
import { makeMatch, makeRound, request, rowsOf, seedAndSignIn, seedRound } from "./helpers/matchmaker-fixtures";
import { userIdOf } from "./helpers/session";

const NOW = new Date(1_700_000_000_000);

function makePlayer(id: string): Player {
	return {
		id,
		name: `球友 ${id}`,
		gender: "male",
		colorFrom: "#112233",
		colorTo: "#445566",
		rating: 4,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-01-01T00:00:00.000Z",
	};
}

async function seedPlayers(userId: string, players: Player[]): Promise<void> {
	await getDb(env)
		.insert(matchmakerPlayers)
		.values(
			players.map((player, index) => ({
				userId,
				id: player.id,
				data: player,
				sortOrder: index,
				version: 1,
				updatedAt: NOW,
			})),
		);
}

async function snapshot(userId: string) {
	return {
		players: await rowsOf("matchmaker_players", userId),
		round: await rowsOf("matchmaker_round", userId),
		history: await rowsOf("matchmaker_history", userId),
	};
}

function postScore(cookie: string, matchId: string, body: unknown): Promise<Response> {
	return request(cookie, "POST", `/round/matches/${matchId}/score`, body);
}

describe("POST /api/matchmaker/round/matches/:matchId/score 的錯誤碼", () => {
	it("評分失敗時 409 回應帶 score.scoringFailed", async () => {
		const email = "msec-scoring-failed@example.com";
		const cookie = await seedAndSignIn(email);
		const userId = await userIdOf(email);
		// 名單只剩 m1-a：核心找不到 m1-b，評分計算失敗
		await seedPlayers(userId, [makePlayer("m1-a")]);
		await seedRound(userId, makeRound([makeMatch("m1")]), 3);
		const before = await snapshot(userId);

		const res = await postScore(cookie, "m1", { scoreA: "11", scoreB: "7", roundVersion: 3 });

		expect(res.status).toBe(409);
		expect(await res.json()).toEqual({ error: "VERSION_CONFLICT", code: "score.scoringFailed" });
		expect(await snapshot(userId)).toEqual(before);
	});

	it("版本不符與 schema 不符的錯誤回應不帶 code", async () => {
		const email = "msec-no-code@example.com";
		const cookie = await seedAndSignIn(email);
		const userId = await userIdOf(email);
		await seedPlayers(userId, [makePlayer("m1-a"), makePlayer("m1-b")]);
		await seedRound(userId, makeRound([makeMatch("m1")]), 3);

		const stale = await postScore(cookie, "m1", { scoreA: "11", scoreB: "7", roundVersion: 2 });
		const invalid = await postScore(cookie, "m1", { scoreA: "11", scoreB: "7", roundVersion: 0 });

		const staleBody = (await stale.json()) as Record<string, unknown>;
		const invalidBody = (await invalid.json()) as Record<string, unknown>;
		expect(stale.status).toBe(409);
		expect(staleBody).toEqual({ error: "VERSION_CONFLICT" });
		// toEqual 對值為 undefined 的鍵寬鬆，所以另以 in 確認鍵本身不存在
		expect("code" in staleBody).toBe(false);
		expect(invalid.status).toBe(400);
		expect(invalidBody).toEqual({ error: "INVALID_BODY" });
		expect("code" in invalidBody).toBe(false);
	});
});
