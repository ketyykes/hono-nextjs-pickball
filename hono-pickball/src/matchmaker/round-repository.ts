import type { Round } from "@pickball/core/matchmaker/round-types";
import { and, eq, type SQL, sql } from "drizzle-orm";
import type { Db } from "../db/client";
import { matchmakerMatchSlots, matchmakerPlayers, matchmakerRound } from "../db/schema";
import type { VersionedPlayer } from "./players-repository";
import { initialVersion, raiseVersionFloor } from "./version-floor";

export interface VersionedRound {
	data: Round;
	version: number;
}

/** PUT 回合的結果：衝突（版本不符）與 invalid（改變了完成狀態）要回不同的 HTTP 狀態碼。 */
export type PutRoundResult =
	| { kind: "ok"; value: VersionedRound }
	| { kind: "conflict" }
	| { kind: "invalid" };

/** 讀取本人目前的回合；尚無回合回 null。 */
export async function getRound(db: Db, userId: string): Promise<VersionedRound | null> {
	const rows = await db.select().from(matchmakerRound).where(eq(matchmakerRound.userId, userId)).limit(1);
	const row = rows[0];
	return row ? { data: row.data, version: row.version } : null;
}

function compareKeys(a: string, b: string): number {
	if (a < b) {
		return -1;
	}
	if (a > b) {
		return 1;
	}
	return 0;
}

/** 遞迴依鍵排序，讓內容相同但鍵順序不同的 JSON 值序列化後相等。 */
function sortKeys(value: unknown): unknown {
	if (Array.isArray(value)) {
		return value.map(sortKeys);
	}
	if (typeof value === "object" && value !== null) {
		return Object.fromEntries(
			Object.entries(value)
				.sort(([a], [b]) => compareKeys(a, b))
				.map(([key, inner]) => [key, sortKeys(inner)]),
		);
	}
	return value;
}

function isDeepEqual(a: unknown, b: unknown): boolean {
	return JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b));
}

/**
 * 正向規則（新資料 → 目前回合）：新資料中每一場 completed 場次，都必須在目前回合中存在同 id 且內容相同的 completed 場次。
 * 場次只能經送出比分端點完成，否則評分與歷史不會被寫入（後端權威）。
 */
function keepsCompletedMatches(current: Round | null, next: Round): boolean {
	return next.matches
		.filter((match) => match.status === "completed")
		.every((match) =>
			current?.matches.some((existing) => existing.status === "completed" && isDeepEqual(existing, match)),
		);
}

/**
 * 反向規則（目前回合 → 新資料）：目前回合中 completed 的場次，新資料中每一場同 id 的場次都必須內容完全相同。
 * 否則已完成的場次會被改回未完成而重新計分。同 id 完全不出現（整輪替換或只移除部分場次）不受限；
 * 以逐場比較而非 find，才擋得住重複 id 夾帶未完成版本的請求。
 */
function keepsCompletedMatchesUnchanged(current: Round, next: Round): boolean {
	return current.matches
		.filter((match) => match.status === "completed")
		.every((completed) =>
			next.matches.filter((match) => match.id === completed.id).every((match) => isDeepEqual(completed, match)),
		);
}

/** 孤兒分槽：match_id 不屬於（寫入後的）目前回合中未完成的場次。 */
function orphanSlotCondition(userId: string): SQL {
	return sql`${matchmakerMatchSlots.matchId} NOT IN (
		SELECT json_extract(m.value, '$.id')
		FROM matchmaker_round r, json_each(r.data, '$.matches') m
		WHERE r.user_id = ${userId} AND json_extract(m.value, '$.status') != 'completed'
	)`;
}

/**
 * 以樂觀鎖建立或更新回合，並在同一個 batch 內清除不屬於目前回合未完成場次的分槽。
 * 完成狀態的比對在 batch 外，依序為：
 * 1. 正向規則（見 keepsCompletedMatches），不論版本都檢查。
 * 2. 反向規則（見 keepsCompletedMatchesUnchanged），只在目前回合的 version 等於請求的 version 時檢查。
 *    版本不符代表呼叫端停在舊回合（例如另一台裝置已送出比分）；此時若回 400，前端不會重新載入而卡在舊狀態，
 *    所以交給帶版本條件的寫入判為 409。版本相符時比對的正是這次寫入要取代的那一版。
 * 寫入帶版本條件：比對後回合若被改動，寫入影響 0 列而回 conflict。
 * 孤兒分槽的刪除條件以資料庫中的回合內容推導，所以不論寫入成功與否，分槽都與目前回合一致。
 */
export async function putRound(
	db: Db,
	userId: string,
	data: Round,
	expectedVersion: number,
): Promise<PutRoundResult> {
	const current = await getRound(db, userId);
	if (!keepsCompletedMatches(current?.data ?? null, data)) {
		return { kind: "invalid" };
	}
	if (current !== null && current.version === expectedVersion && !keepsCompletedMatchesUnchanged(current.data, data)) {
		return { kind: "invalid" };
	}

	const now = new Date();
	const write =
		expectedVersion === 0
			? db.insert(matchmakerRound).values({ userId, data, version: initialVersion(userId), updatedAt: now }).onConflictDoNothing().returning()
			: db
					.update(matchmakerRound)
					.set({ data, version: expectedVersion + 1, updatedAt: now })
					.where(and(eq(matchmakerRound.userId, userId), eq(matchmakerRound.version, expectedVersion)))
					.returning();
	const orphanCondition = orphanSlotCondition(userId);
	// 下限陳述式與孤兒 DELETE 共用同一個條件，兩者選到的才會是同一批分槽
	const raiseFloor = raiseVersionFloor(
		db,
		userId,
		sql`SELECT version AS v FROM matchmaker_match_slots WHERE user_id = ${userId} AND ${orphanCondition}`,
		now,
	);
	const deleteOrphanSlots = db
		.delete(matchmakerMatchSlots)
		.where(and(eq(matchmakerMatchSlots.userId, userId), orphanCondition));

	const [written] = await db.batch([write, raiseFloor, deleteOrphanSlots]);
	const row = written[0];
	if (!row) {
		return { kind: "conflict" };
	}
	return { kind: "ok", value: { data: row.data, version: row.version } };
}

/**
 * 開新球聚：刪除本人的回合與分槽，並把所有參賽者的休息次數歸零，四條陳述式在同一個 batch 內原子完成。
 * 版本下限必須在刪除之前提高，之後以版本 0 重建的回合與分槽才不會落回舊裝置持有的版本。
 * 所有參賽者都遞增版本（含原本休息次數就是 0 者）：上一輪的休息結算在回合寫入成功後才逐位送出，
 * 可能晚於開新球聚到達；版本統一遞增後，晚到的舊版本寫入一律回 409，不會把剛歸零的值蓋回去。
 * 歸零在 SQL 端以 json_set 完成，不先讀後寫，兩次呼叫之間才不會被其他裝置插隊。
 * 回傳歸零後的名單，順序與 listPlayers 相同（sort_order，重複時以 rowid 穩定）。
 */
export async function startNewSession(db: Db, userId: string): Promise<VersionedPlayer[]> {
	const now = new Date();
	const deletedVersions = sql`SELECT version AS v FROM matchmaker_round WHERE user_id = ${userId}
		UNION ALL SELECT version AS v FROM matchmaker_match_slots WHERE user_id = ${userId}`;
	const [, , , updated] = await db.batch([
		raiseVersionFloor(db, userId, deletedVersions, now),
		db.delete(matchmakerMatchSlots).where(eq(matchmakerMatchSlots.userId, userId)),
		db.delete(matchmakerRound).where(eq(matchmakerRound.userId, userId)),
		db
			.update(matchmakerPlayers)
			.set({
				data: sql`json_set(${matchmakerPlayers.data}, '$.restCount', 0)`,
				version: sql`${matchmakerPlayers.version} + 1`,
				updatedAt: now,
			})
			.where(eq(matchmakerPlayers.userId, userId))
			// RETURNING 的順序不保證，所以一併取出排序鍵在 JS 端排
			.returning({
				data: matchmakerPlayers.data,
				version: matchmakerPlayers.version,
				sortOrder: matchmakerPlayers.sortOrder,
				rowid: sql<number>`rowid`,
			}),
	]);
	return updated
		.sort((a, b) => a.sortOrder - b.sortOrder || a.rowid - b.rowid)
		.map(({ data, version }) => ({ data, version }));
}
