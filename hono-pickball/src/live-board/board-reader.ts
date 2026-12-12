import { RoundSchema, type Round } from "@pickball/core/matchmaker/round-types";
import { PlayerSchema, type Player } from "@pickball/core/matchmaker/types";
import { asc, eq, sql } from "drizzle-orm";
import type { Db } from "../db/client";
import { matchmakerLiveShares, matchmakerPlayers, matchmakerRound } from "../db/schema";

export interface SharedBoardData {
	/** 分享的到期時間（ISO 字串），直接交給核心投影。 */
	expiresAt: string;
	players: Player[];
	round: Round | null;
}

/**
 * 以分享碼雜湊讀取看板所需的資料；分享不存在或已過期回 null。
 * 三個查詢放在同一個 batch（一次往返）：後兩者不先取得 user id，而是在 SQL 內以同一個
 * 「未過期且雜湊相符」的子查詢決定對象，分享在查詢之間被撤銷時也不會讀到別人或殘留的資料。
 * 回傳前以核心 schema 解析，資料列損壞時拋錯而不是把未驗證的內容交給投影。
 */
export async function readSharedBoard(db: Db, tokenHash: string, now: Date): Promise<SharedBoardData | null> {
	const owner = sql`(SELECT user_id FROM matchmaker_live_shares WHERE token_hash = ${tokenHash} AND expires_at > ${now.getTime()})`;

	const [shares, rounds, players] = await db.batch([
		db
			.select({ expiresAt: matchmakerLiveShares.expiresAt })
			.from(matchmakerLiveShares)
			.where(sql`${matchmakerLiveShares.tokenHash} = ${tokenHash} AND ${matchmakerLiveShares.expiresAt} > ${now.getTime()}`)
			.limit(1),
		db
			.select({ data: matchmakerRound.data })
			.from(matchmakerRound)
			.where(sql`${matchmakerRound.userId} = ${owner}`)
			.limit(1),
		db
			.select({ data: matchmakerPlayers.data })
			.from(matchmakerPlayers)
			.where(sql`${matchmakerPlayers.userId} = ${owner}`)
			.orderBy(asc(matchmakerPlayers.sortOrder), sql`rowid`),
	]);

	const share = shares[0];
	if (!share) {
		return null;
	}
	return {
		expiresAt: share.expiresAt.toISOString(),
		players: players.map((row) => PlayerSchema.parse(row.data)),
		round: rounds[0] ? RoundSchema.parse(rounds[0].data) : null,
	};
}
