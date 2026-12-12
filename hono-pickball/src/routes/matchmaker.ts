import { API_ERROR_CODES, type ApiErrorBody } from "@pickball/core/api/errors";
import { HistoryQuerySchema } from "@pickball/core/api/history";
import { MAX_PLAYERS_PER_IMPORT, PLAYER_IMPORT_BODY_LIMIT_BYTES, PlayerImportRequestSchema } from "@pickball/core/api/players";
import { MatchSlotPutRequestSchema, RoundPutRequestSchema, SubmitScoreRequestSchema } from "@pickball/core/api/round";
import type { LiveShareCreateResponse, LiveShareGetResponse } from "@pickball/core/api/live-board";
import { versionedWriteSchema } from "@pickball/core/api/versioned";
import { PlayerSchema } from "@pickball/core/matchmaker/types";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { localAuth } from "../auth/local-auth-middleware";
import { requireExpectedUser } from "../auth/require-expected-user";
import { requireSession, type SessionAppEnv } from "../auth/require-session";
import { getDb } from "../db/client";
import { jsonBodyLimit } from "../http/body-limit";
import { invalidBodyHook, userDataOnError } from "../http/invalid-body";
import {
	deletePlayer,
	importPlayers,
	listPlayers,
	putPlayer,
	resetMatchmaker,
} from "../matchmaker/players-repository";
import { createLiveShare, deleteLiveShare, getLiveShare } from "../live-board/share-repository";
import { generateShareToken, hashShareToken } from "../live-board/token";
import { listHistory } from "../matchmaker/history-repository";
import { getRound, putRound, startNewSession } from "../matchmaker/round-repository";
import { submitScoreForUser } from "../matchmaker/score-repository";
import { getSlot, listSlots, putSlot } from "../matchmaker/slots-repository";

const putBodySchema = versionedWriteSchema(PlayerSchema);

export const matchmakerRoutes = new Hono<SessionAppEnv>()
	// 整個 sub-app 一律先過停用閘門、session 與預期帳號驗證，新增端點時不可能漏掛授權
	.use("*", localAuth, requireSession, requireExpectedUser)
	.onError(userDataOnError)
	.get("/players", async (c) => {
		const items = await listPlayers(getDb(c.env), c.var.user.id);
		return c.json({ items });
	})
	.put(
		"/players/:id",
		zValidator("json", putBodySchema, invalidBodyHook),
		async (c) => {
			const { data, version } = c.req.valid("json");
			if (data.id !== c.req.param("id")) {
				return c.json({ error: API_ERROR_CODES.INVALID_BODY }, 400);
			}
			const saved = await putPlayer(getDb(c.env), c.var.user.id, data, version);
			if (!saved) {
				return c.json({ error: API_ERROR_CODES.VERSION_CONFLICT }, 409);
			}
			return c.json(saved);
		},
	)
	.delete("/players/:id", async (c) => {
		await deletePlayer(getDb(c.env), c.var.user.id, c.req.param("id"));
		return c.body(null, 204);
	})
	.post(
		"/players/import",
		jsonBodyLimit(PLAYER_IMPORT_BODY_LIMIT_BYTES),
		zValidator("json", PlayerImportRequestSchema, invalidBodyHook),
		async (c) => {
			const { players } = c.req.valid("json");
			// 筆數用 413 而非 schema 的 400：前端要分辨「資料太大」與「資料不合法」
			if (players.length > MAX_PLAYERS_PER_IMPORT) {
				return c.json({ error: API_ERROR_CODES.PAYLOAD_TOO_LARGE }, 413);
			}
			const items = await importPlayers(getDb(c.env), c.var.user.id, players);
			if (!items) {
				return c.json({ error: API_ERROR_CODES.VERSION_CONFLICT }, 409);
			}
			return c.json({ items });
		},
	)
	.get("/round", async (c) => {
		const round = await getRound(getDb(c.env), c.var.user.id);
		return c.json(round ?? { data: null, version: 0 });
	})
	.put("/round", zValidator("json", RoundPutRequestSchema, invalidBodyHook), async (c) => {
		const { data, version } = c.req.valid("json");
		const result = await putRound(getDb(c.env), c.var.user.id, data, version);
		if (result.kind === "invalid") {
			return c.json({ error: API_ERROR_CODES.INVALID_BODY }, 400);
		}
		if (result.kind === "conflict") {
			return c.json({ error: API_ERROR_CODES.VERSION_CONFLICT }, 409);
		}
		return c.json(result.value);
	})
	.get("/slots", async (c) => {
		const items = await listSlots(getDb(c.env), c.var.user.id);
		return c.json({ items });
	})
	.get("/slots/:matchId", async (c) => {
		const slot = await getSlot(getDb(c.env), c.var.user.id, c.req.param("matchId"));
		return c.json(slot ?? { data: null, version: 0 });
	})
	.put("/slots/:matchId", zValidator("json", MatchSlotPutRequestSchema, invalidBodyHook), async (c) => {
		const { data, version } = c.req.valid("json");
		const matchId = c.req.param("matchId");
		if (data.matchId !== matchId) {
			return c.json({ error: API_ERROR_CODES.INVALID_BODY }, 400);
		}
		const saved = await putSlot(getDb(c.env), c.var.user.id, matchId, data, version);
		if (!saved) {
			return c.json({ error: API_ERROR_CODES.VERSION_CONFLICT }, 409);
		}
		return c.json(saved);
	})
	.get("/history", zValidator("query", HistoryQuerySchema, invalidBodyHook), async (c) => {
		const query = c.req.valid("query");
		return c.json(await listHistory(getDb(c.env), c.var.user.id, query));
	})
	.post(
		"/round/matches/:matchId/score",
		zValidator("json", SubmitScoreRequestSchema, invalidBodyHook),
		async (c) => {
			const { scoreA, scoreB, roundVersion } = c.req.valid("json");
			const outcome = await submitScoreForUser(getDb(c.env), c.var.user.id, {
				matchId: c.req.param("matchId"),
				scoreA,
				scoreB,
				roundVersion,
			});
			if (outcome.kind === "invalid") {
				const body: ApiErrorBody =
					outcome.code === undefined
						? { error: API_ERROR_CODES.INVALID_BODY }
						: { error: API_ERROR_CODES.INVALID_BODY, code: outcome.code };
				return c.json(body, 400);
			}
			if (outcome.kind === "conflict") {
				const body: ApiErrorBody =
					outcome.code === undefined
						? { error: API_ERROR_CODES.VERSION_CONFLICT }
						: { error: API_ERROR_CODES.VERSION_CONFLICT, code: outcome.code };
				return c.json(body, 409);
			}
			return c.json(outcome.value);
		},
	)
	.post("/new-session", async (c) => {
		const players = await startNewSession(getDb(c.env), c.var.user.id);
		return c.json({ players });
	})
	.get("/live-share", async (c) => {
		const body: LiveShareGetResponse = { share: await getLiveShare(getDb(c.env), c.var.user.id, new Date()) };
		return c.json(body);
	})
	// 分享碼明文只在這個回應出現一次：資料庫只存雜湊，之後沒有任何端點能再取回它
	.post("/live-share", async (c) => {
		const token = generateShareToken();
		const share = await createLiveShare(getDb(c.env), c.var.user.id, await hashShareToken(token), new Date());
		const body: LiveShareCreateResponse = { token, ...share };
		return c.json(body);
	})
	.delete("/live-share", async (c) => {
		await deleteLiveShare(getDb(c.env), c.var.user.id);
		return c.body(null, 204);
	})
	.post("/reset", async (c) => {
		await resetMatchmaker(getDb(c.env), c.var.user.id);
		return c.body(null, 204);
	});
