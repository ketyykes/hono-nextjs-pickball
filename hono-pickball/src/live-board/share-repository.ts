import { LIVE_SHARE_TTL_MS, type LiveShare } from "@pickball/core/api/live-board";
import { and, eq, gt, sql } from "drizzle-orm";
import type { Db } from "../db/client";
import { matchmakerLiveShares } from "../db/schema";

function toLiveShare(row: { createdAt: Date; expiresAt: Date }): LiveShare {
	return { createdAt: row.createdAt.toISOString(), expiresAt: row.expiresAt.toISOString() };
}

/** 讀取本人尚未過期的分享時間；沒有或已過期回 null。不回傳雜湊，分享碼本來就不在資料庫。 */
export async function getLiveShare(db: Db, userId: string, now: Date): Promise<LiveShare | null> {
	const rows = await db
		.select({ createdAt: matchmakerLiveShares.createdAt, expiresAt: matchmakerLiveShares.expiresAt })
		.from(matchmakerLiveShares)
		.where(and(eq(matchmakerLiveShares.userId, userId), gt(matchmakerLiveShares.expiresAt, now)))
		.limit(1);
	return rows[0] ? toLiveShare(rows[0]) : null;
}

/**
 * 建立或取代本人的分享：單一 upsert 換掉雜湊與時間，舊分享碼的雜湊不再存在而立即失效。
 * 分享碼明文只由呼叫端在這次回應給主持人一次，這裡與資料庫都只經手雜湊。
 */
export async function createLiveShare(db: Db, userId: string, tokenHash: string, now: Date): Promise<LiveShare> {
	const expiresAt = new Date(now.getTime() + LIVE_SHARE_TTL_MS);
	const rows = await db
		.insert(matchmakerLiveShares)
		.values({ userId, tokenHash, version: 1, createdAt: now, expiresAt, updatedAt: now })
		.onConflictDoUpdate({
			target: matchmakerLiveShares.userId,
			set: {
				tokenHash,
				version: sql`${matchmakerLiveShares.version} + 1`,
				createdAt: now,
				expiresAt,
				updatedAt: now,
			},
		})
		.returning({ createdAt: matchmakerLiveShares.createdAt, expiresAt: matchmakerLiveShares.expiresAt });
	return toLiveShare(rows[0]);
}

/** 撤銷本人的分享：直接刪除該列，沒有分享時也不是錯誤。 */
export async function deleteLiveShare(db: Db, userId: string): Promise<void> {
	await db.delete(matchmakerLiveShares).where(eq(matchmakerLiveShares.userId, userId));
}
