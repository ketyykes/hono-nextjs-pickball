import { env, exports } from "cloudflare:workers";
import { LIVE_BOARD_UNAVAILABLE, LiveBoardResponseSchema, LiveShareCreateResponseSchema } from "@pickball/core/api/live-board";
import { projectLiveBoard } from "@pickball/core/matchmaker/live-board";
import type { Round } from "@pickball/core/matchmaker/round-types";
import type { Player } from "@pickball/core/matchmaker/types";
import { describe, expect, it, vi } from "vitest";
import app from "../src/index";
import { getDb } from "../src/db/client";
import { matchmakerPlayers } from "../src/db/schema";
import { makeMatch, makeRound, request, seedAndSignIn, seedRound } from "./helpers/matchmaker-fixtures";
import { userIdOf } from "./helpers/session";

const PUBLIC_URL = "http://localhost:3005/api/live-board";
const UNAVAILABLE_BODY = JSON.stringify({ error: LIVE_BOARD_UNAVAILABLE });
// 格式合法但不存在的分享碼（43 字元 base64url）
const UNKNOWN_TOKEN = "A".repeat(43);

// 禁用鍵名寫死在測試檔內、不從實作匯入：實作若漏改白名單，這裡才抓得到。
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

interface BoardFixture {
	readonly players: Player[];
	readonly round: Round;
	/** 所有強度分數與隊伍合計，皆為互不相同的非整數。 */
	readonly ratingValues: number[];
}

/**
 * 一位主持人的名單與回合：一場已完成、一場待開始、一位休息。
 * 姓名與 id 皆帶前綴，兩位主持人的資料互不重複。
 */
function makeBoardFixture(prefix: string, ratingOffset: number): BoardFixture {
	const ratings = [2.37, 4.81, 3.19, 5.63, 6.07].map((value) => value + ratingOffset);
	const ids = [`${prefix}-m1-a`, `${prefix}-m1-b`, `${prefix}-m2-a`, `${prefix}-m2-b`, `${prefix}-rest`];
	const players: Player[] = ids.map((id, index) => ({
		id,
		name: `${prefix}球員${index + 1}`,
		gender: "male",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: ratings[index],
		restCount: index,
		gamesPlayed: 3,
		isActive: true,
		createdAt: "2026-08-15T00:00:00.000Z",
	}));

	const teamTotals = [ratings[0] + 0.01, ratings[1] + 0.02, ratings[2] + 0.03, ratings[3] + 0.04];
	const completed = makeMatch(`${prefix}-m1`, "completed");
	const pending = { ...makeMatch(`${prefix}-m2`), courtNumber: 2 };
	const round: Round = {
		...makeRound([
			{
				...completed,
				teams: [
					{ playerIds: [ids[0]], rating: teamTotals[0] },
					{ playerIds: [ids[1]], rating: teamTotals[1] },
				],
				playerRatings: [
					{ playerId: ids[0], before: ratings[0], after: ratings[0] + 0.11 },
					{ playerId: ids[1], before: ratings[1], after: ratings[1] - 0.13 },
				],
			},
			{
				...pending,
				teams: [
					{ playerIds: [ids[2]], rating: teamTotals[2] },
					{ playerIds: [ids[3]], rating: teamTotals[3] },
				],
				playerRatings: [
					{ playerId: ids[2], before: ratings[2], after: null },
					{ playerId: ids[3], before: ratings[3], after: null },
				],
			},
		]),
		restingPlayerIds: [ids[4]],
	};

	const ratingValues = [
		...ratings,
		...teamTotals,
		...round.matches.flatMap((match) =>
			match.playerRatings.flatMap((entry) => (entry.after === null ? [entry.before] : [entry.before, entry.after])),
		),
	];
	return { players, round, ratingValues };
}

async function seedBoard(userId: string, fixture: BoardFixture): Promise<void> {
	const now = new Date(1_700_000_000_000);
	await getDb(env)
		.insert(matchmakerPlayers)
		.values(
			fixture.players.map((data, index) => ({ userId, id: data.id, data, sortOrder: index, version: 1, updatedAt: now })),
		);
	await seedRound(userId, fixture.round);
}

async function createShareToken(cookie: string): Promise<{ token: string; expiresAt: string }> {
	const res = await request(cookie, "POST", "/live-share");
	expect(res.status, "POST /live-share").toBe(200);
	return LiveShareCreateResponseSchema.parse(await res.json());
}

/** 不帶 cookie、不帶預期帳號標頭的公開請求。 */
function postPublic(body: string | undefined): Promise<Response> {
	const init: RequestInit = { method: "POST" };
	if (body !== undefined) {
		init.headers = { "Content-Type": "application/json" };
		init.body = body;
	}
	return exports.default.fetch(new Request(PUBLIC_URL, init));
}

function postToken(token: string): Promise<Response> {
	return postPublic(JSON.stringify({ token }));
}

function collectKeys(value: unknown, keys: Set<string> = new Set()): Set<string> {
	if (Array.isArray(value)) {
		for (const item of value) {
			collectKeys(item, keys);
		}
	} else if (typeof value === "object" && value !== null) {
		for (const [key, inner] of Object.entries(value)) {
			keys.add(key);
			collectKeys(inner, keys);
		}
	}
	return keys;
}

function collectNumbers(value: unknown, numbers: number[] = []): number[] {
	if (typeof value === "number") {
		numbers.push(value);
	} else if (Array.isArray(value)) {
		for (const item of value) {
			collectNumbers(item, numbers);
		}
	} else if (typeof value === "object" && value !== null) {
		for (const inner of Object.values(value)) {
			collectNumbers(inner, numbers);
		}
	}
	return numbers;
}

describe("POST /api/live-board 公開看板端點", () => {
	it("有效分享碼不帶 cookie 也能讀到本輪對戰、休息名單與下一輪預估", async () => {
		const email = "live-public-read@example.com";
		const cookie = await seedAndSignIn(email);
		const userId = await userIdOf(email);
		const fixture = makeBoardFixture("讀取", 0);
		await seedBoard(userId, fixture);
		const share = await createShareToken(cookie);

		const res = await postToken(share.token);

		expect(res.status).toBe(200);
		const body = LiveBoardResponseSchema.parse(await res.json());
		expect(body.board.round?.roundNumber).toBe(fixture.round.roundNumber);
		expect(body.board).toEqual(
			projectLiveBoard({ players: fixture.players, round: fixture.round, expiresAt: share.expiresAt }),
		);
		expect(body.board.round?.matches).toHaveLength(2);
		expect(body.board.round?.resting).toHaveLength(1);
		expect(body.board.nextUp.length).toBeGreaterThan(0);
	});

	it("無效、格式不符、過期、已撤銷、已被取代、不存在的分享碼與無法解析或過大的 body 皆回相同的 404", async () => {
		const emailReplaced = "live-public-replaced@example.com";
		const emailExpired = "live-public-expired@example.com";
		const emailRevoked = "live-public-revoked@example.com";
		const cookieReplaced = await seedAndSignIn(emailReplaced);
		const cookieExpired = await seedAndSignIn(emailExpired);
		const cookieRevoked = await seedAndSignIn(emailRevoked);
		const replacedToken = (await createShareToken(cookieReplaced)).token;
		await createShareToken(cookieReplaced);
		const expiredToken = (await createShareToken(cookieExpired)).token;
		await env.DB.prepare("UPDATE matchmaker_live_shares SET expires_at = ? WHERE user_id = ?")
			.bind(Date.now() - 1000, await userIdOf(emailExpired))
			.run();
		const revokedToken = (await createShareToken(cookieRevoked)).token;
		expect((await request(cookieRevoked, "DELETE", "/live-share")).status).toBe(204);

		const cases: Array<[string, string]> = [
			["已被取代的分享碼", JSON.stringify({ token: replacedToken })],
			["已過期的分享碼", JSON.stringify({ token: expiredToken })],
			["已撤銷的分享碼", JSON.stringify({ token: revokedToken })],
			["格式正確但不存在的分享碼", JSON.stringify({ token: UNKNOWN_TOKEN })],
			["42 字元分享碼", JSON.stringify({ token: "A".repeat(42) })],
			["空字串", JSON.stringify({ token: "" })],
			["缺 token 的物件", JSON.stringify({})],
			["非字串的 token", JSON.stringify({ token: 123 })],
			["非 JSON 文字", "not json at all"],
			["空 body", ""],
			["超過 1 KiB 的 body", JSON.stringify({ token: UNKNOWN_TOKEN, padding: "x".repeat(2048) })],
		];
		for (const [label, body] of cases) {
			const res = await postPublic(body);

			expect(res.status, label).toBe(404);
			expect(await res.text(), label).toBe(UNAVAILABLE_BODY);
		}
	});

	it("auth 停用且無 DB binding 時公開端點回相同的 404", async () => {
		const disabledEnv = { ...env, ENVIRONMENT: undefined, DB: undefined };

		const res = await app.request(
			"/api/live-board",
			{
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ token: UNKNOWN_TOKEN }),
			},
			disabledEnv,
		);

		expect(res.status).toBe(404);
		expect(await res.text()).toBe(UNAVAILABLE_BODY);
	});

	it("公開端點只回分享碼所屬主持人的資料，不含其他使用者的姓名", async () => {
		const emailA = "live-public-owner-a@example.com";
		const emailB = "live-public-owner-b@example.com";
		const cookieA = await seedAndSignIn(emailA);
		const cookieB = await seedAndSignIn(emailB);
		const userIdA = await userIdOf(emailA);
		const userIdB = await userIdOf(emailB);
		const fixtureA = makeBoardFixture("甲組", 0);
		const fixtureB = makeBoardFixture("乙組", 0.5);
		await seedBoard(userIdA, fixtureA);
		await seedBoard(userIdB, fixtureB);
		const shareA = await createShareToken(cookieA);
		// B 也建立分享但不被使用：確認不會因為存在其他分享而串到別人的資料
		await createShareToken(cookieB);

		const res = await postToken(shareA.token);

		expect(res.status).toBe(200);
		const text = await res.text();
		const board = LiveBoardResponseSchema.parse(JSON.parse(text)).board;
		expect(board.players.map((player) => player.name)).toEqual(fixtureA.players.map((player) => player.name));
		for (const player of fixtureB.players) {
			expect(text).not.toContain(player.name);
		}
		for (const secret of [userIdA, userIdB, emailA, emailB]) {
			expect(text).not.toContain(secret);
		}
	});

	it("公開端點的回應遞迴掃描不含禁用鍵名與強度分數值", async () => {
		const email = "live-public-scan@example.com";
		const cookie = await seedAndSignIn(email);
		const userId = await userIdOf(email);
		const fixture = makeBoardFixture("掃描", 0.25);
		await seedBoard(userId, fixture);
		const share = await createShareToken(cookie);

		const res = await postToken(share.token);

		expect(res.status).toBe(200);
		const text = await res.text();
		const body: unknown = JSON.parse(text);
		const keys = collectKeys(body);
		for (const forbidden of FORBIDDEN_KEYS) {
			expect(keys.has(forbidden), `不應出現鍵名 ${forbidden}`).toBe(false);
		}
		const numbers = collectNumbers(body);
		for (const rating of fixture.ratingValues) {
			expect(numbers, `不應出現強度分數 ${rating}`).not.toContain(rating);
		}
		expect(text).not.toContain("rating");
	});

	it("公開端點的成功與失敗回應皆帶 no-store、noindex 與 no-referrer 標頭", async () => {
		const email = "live-public-headers@example.com";
		const cookie = await seedAndSignIn(email);
		const share = await createShareToken(cookie);

		const success = await postToken(share.token);
		const missing = await postToken(UNKNOWN_TOKEN);

		expect(success.status).toBe(200);
		expect(missing.status).toBe(404);
		for (const [label, res] of [
			["成功", success],
			["失敗", missing],
		] as const) {
			expect(res.headers.get("Cache-Control"), label).toBe("no-store");
			expect(res.headers.get("X-Robots-Tag"), label).toBe("noindex");
			expect(res.headers.get("Referrer-Policy"), label).toBe("no-referrer");
		}
	});

	// regression guard：onError 與統一 404 的標頭、不洩漏分享碼的行為在實作時就已成立
	it("名單資料列損壞時回 500，仍帶三個標頭，回應與 log 都不含分享碼", async () => {
		const email = "live-public-corrupt@example.com";
		const cookie = await seedAndSignIn(email);
		const userId = await userIdOf(email);
		const share = await createShareToken(cookie);
		await env.DB.prepare(
			"INSERT INTO matchmaker_players (user_id, id, data, sort_order, version, updated_at) VALUES (?, ?, ?, 0, 1, ?)",
		)
			.bind(userId, "corrupt-1", JSON.stringify({ id: "corrupt-1", name: 123 }), Date.now())
			.run();
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			const res = await postToken(share.token);

			expect(res.status).toBe(500);
			const text = await res.text();
			expect(text).not.toContain(share.token);
			expect(res.headers.get("Cache-Control")).toBe("no-store");
			expect(res.headers.get("X-Robots-Tag")).toBe("noindex");
			expect(res.headers.get("Referrer-Policy")).toBe("no-referrer");
			expect(errorSpy).toHaveBeenCalled();
			const logged = errorSpy.mock.calls.map((args) => args.map((arg) => String(arg)).join(" ")).join("\n");
			expect(logged).not.toContain(share.token);
		} finally {
			errorSpy.mockRestore();
		}
	});

	// regression guard：bodyLimit 與 auth 停用兩條 404 路徑在實作時就已帶標頭
	it("body 超過上限與 auth 停用的 404 同樣帶三個標頭", async () => {
		const tooLarge = await postPublic(JSON.stringify({ token: UNKNOWN_TOKEN, padding: "x".repeat(2048) }));
		const disabled = await app.request(
			"/api/live-board",
			{
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ token: UNKNOWN_TOKEN }),
			},
			{ ...env, ENVIRONMENT: undefined, DB: undefined },
		);

		for (const [label, res] of [
			["body 超過上限", tooLarge],
			["auth 停用", disabled],
		] as const) {
			expect(res.status, label).toBe(404);
			expect(res.headers.get("Cache-Control"), label).toBe("no-store");
			expect(res.headers.get("X-Robots-Tag"), label).toBe("noindex");
			expect(res.headers.get("Referrer-Policy"), label).toBe("no-referrer");
		}
	});
});
