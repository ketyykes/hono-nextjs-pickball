import { env } from "cloudflare:workers";
import { NewSessionResponseSchema } from "@pickball/core/api/round";
import type { Player } from "@pickball/core/matchmaker/types";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import { describe, expect, it } from "vitest";
import { getDb } from "../src/db/client";
import { matchmakerPlayers, scoreboardCurrent } from "../src/db/schema";
import app from "../src/index";
import {
	appRequestInit,
	makeHistoryEntry,
	makeMatch,
	makeRound,
	makeSlot,
	request,
	rowsOf,
	seedAndSignIn,
	seedHistory,
	seedRound,
	seedSlot,
} from "./helpers/matchmaker-fixtures";
import { userIdOf } from "./helpers/session";

const NOW = new Date(1_700_000_000_000);

interface Versioned<T> {
	data: T;
	version: number;
}

function makePlayer(id: string, overrides: Partial<Player> = {}): Player {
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
		...overrides,
	};
}

/** 直接寫入名單，才能指定 version 與 sort_order。 */
async function seedPlayers(userId: string, players: Array<{ data: Player; version: number }>): Promise<void> {
	await getDb(env)
		.insert(matchmakerPlayers)
		.values(
			players.map(({ data, version }, index) => ({
				userId,
				id: data.id,
				data,
				sortOrder: index,
				version,
				updatedAt: NOW,
			})),
		);
}

async function listPlayers(cookie: string): Promise<Array<Versioned<Player>>> {
	const res = await request(cookie, "GET", "/players");
	expect(res.status).toBe(200);
	return ((await res.json()) as { items: Array<Versioned<Player>> }).items;
}

async function getRound(cookie: string): Promise<Versioned<unknown>> {
	const res = await request(cookie, "GET", "/round");
	expect(res.status).toBe(200);
	return (await res.json()) as Versioned<unknown>;
}

async function listSlotItems(cookie: string): Promise<unknown[]> {
	const res = await request(cookie, "GET", "/slots");
	expect(res.status).toBe(200);
	return ((await res.json()) as { items: unknown[] }).items;
}

describe("POST /api/matchmaker/new-session", () => {
	it("開新球聚刪除本人的回合與分槽並把所有參賽者的休息次數歸零，其餘欄位不變", async () => {
		const email = "mns-golden@example.com";
		const cookie = await seedAndSignIn(email);
		const userId = await userIdOf(email);
		await seedPlayers(userId, [
			{ data: makePlayer("p1", { restCount: 2, rating: 3.5, gamesPlayed: 4 }), version: 3 },
			{ data: makePlayer("p2", { restCount: 0 }), version: 1 },
			{ data: makePlayer("p3", { restCount: 4, isActive: false, gamesPlayed: 2 }), version: 6 },
		]);
		await seedRound(userId, makeRound([makeMatch("m1"), makeMatch("m2")]));
		await seedSlot(userId, makeSlot("m1", 5));
		await seedSlot(userId, makeSlot("m2", 3));
		await seedHistory(userId, makeHistoryEntry("h1"));
		await getDb(env)
			.insert(scoreboardCurrent)
			.values({ userId, data: { ...createInitialState(), scores: { us: 8, them: 6 } }, version: 1, updatedAt: NOW });
		const playersBefore = await listPlayers(cookie);
		const historyBefore = await rowsOf("matchmaker_history", userId);
		const scoreboardBefore = await rowsOf("scoreboard_current", userId);

		const res = await request(cookie, "POST", "/new-session");

		expect(res.status).toBe(200);
		const body = await res.json();
		expect(NewSessionResponseSchema.safeParse(body).success).toBe(true);
		const expectedPlayers = playersBefore.map((item) => ({
			data: { ...item.data, restCount: 0 },
			version: item.version + 1,
		}));
		expect((body as { players: unknown }).players).toEqual(expectedPlayers);
		expect(await listPlayers(cookie)).toEqual(expectedPlayers);
		expect(await getRound(cookie)).toEqual({ data: null, version: 0 });
		expect(await listSlotItems(cookie)).toEqual([]);
		expect(await rowsOf("matchmaker_history", userId)).toEqual(historyBefore);
		expect(await rowsOf("scoreboard_current", userId)).toEqual(scoreboardBefore);
	});

	it("沒有任何資料時開新球聚回 200 且名單為空", async () => {
		const cookie = await seedAndSignIn("mns-empty@example.com");

		const res = await request(cookie, "POST", "/new-session");

		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ players: [] });
	});

	it("開新球聚不影響其他使用者的資料", async () => {
		const emailA = "mns-iso-a@example.com";
		const emailB = "mns-iso-b@example.com";
		const cookieA = await seedAndSignIn(emailA);
		const cookieB = await seedAndSignIn(emailB);
		const idA = await userIdOf(emailA);
		const idB = await userIdOf(emailB);
		for (const id of [idA, idB]) {
			await seedPlayers(id, [
				{ data: makePlayer("p1", { restCount: 3 }), version: 2 },
				{ data: makePlayer("p2", { restCount: 1 }), version: 4 },
			]);
			await seedRound(id, makeRound([makeMatch("m1")]));
			await seedSlot(id, makeSlot("m1", 5));
		}
		const playersBefore = await listPlayers(cookieB);
		const roundBefore = await getRound(cookieB);
		const slotsBefore = await listSlotItems(cookieB);
		expect(playersBefore.map((item) => item.data.restCount)).toEqual([3, 1]);
		expect(slotsBefore).toHaveLength(1);

		const res = await request(cookieA, "POST", "/new-session");

		expect(res.status).toBe(200);
		expect(await listPlayers(cookieB)).toEqual(playersBefore);
		expect(await getRound(cookieB)).toEqual(roundBefore);
		expect(await listSlotItems(cookieB)).toEqual(slotsBefore);
	});

	it("開新球聚後持舊版本的回合、分槽與參賽者寫入皆回 409，重建的回合版本大於開新球聚前", async () => {
		const email = "mns-conflict@example.com";
		const cookie = await seedAndSignIn(email);
		const userId = await userIdOf(email);
		const player = makePlayer("p1", { restCount: 2 });
		const roundVersion = 3;
		const slotVersion = 2;
		const playerVersion = 5;
		await seedPlayers(userId, [{ data: player, version: playerVersion }]);
		await seedRound(userId, makeRound([makeMatch("m1")]), roundVersion);
		await seedSlot(userId, makeSlot("m1", 5), slotVersion);

		const newSession = await request(cookie, "POST", "/new-session");
		const staleRound = await request(cookie, "PUT", "/round", {
			data: makeRound([makeMatch("m1")]),
			version: roundVersion,
		});
		const staleSlot = await request(cookie, "PUT", "/slots/m1", {
			data: makeSlot("m1", 9),
			version: slotVersion,
		});
		const stalePlayer = await request(cookie, "PUT", "/players/p1", {
			data: { ...player, name: "舊版本改名" },
			version: playerVersion,
		});
		const rebuilt = await request(cookie, "PUT", "/round", {
			data: makeRound([makeMatch("m9")]),
			version: 0,
		});

		expect(newSession.status).toBe(200);
		expect([staleRound.status, staleSlot.status, stalePlayer.status]).toEqual([409, 409, 409]);
		expect(rebuilt.status).toBe(200);
		expect(((await rebuilt.json()) as Versioned<unknown>).version).toBeGreaterThan(roundVersion);
	});

	// 以下兩個為 regression guard：授權閘門由 sub-app 的 use("*") 共用，行為早已存在，非 TDD 紅燈
	it("未登入呼叫開新球聚回 401", async () => {
		const res = await request(undefined, "POST", "/new-session");

		expect(res.status).toBe(401);
		expect(await res.json()).toEqual({ error: "UNAUTHORIZED" });
	});

	it("auth 停用且無 DB binding 時開新球聚回 404", async () => {
		const disabledEnv = { ...env, ENVIRONMENT: undefined, DB: undefined };
		const endpoint = { method: "POST", path: "/new-session" };

		const res = await app.request(`/api/matchmaker${endpoint.path}`, appRequestInit(undefined, endpoint), disabledEnv);

		expect(res.status).toBe(404);
	});
});
