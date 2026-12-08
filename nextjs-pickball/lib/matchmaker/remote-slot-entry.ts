import type { ScoreboardState } from "@pickball/core/scoreboard/types";
import { fetchRemoteSlot, putRemoteSlot } from "@/lib/sync/round-api";
import type { RequestResult } from "@/lib/sync/api-client";
import { alignSetupSlot } from "./scoreboard-binding";

export type RemoteSlotEntryResult = "ready" | "unauthorized" | "failed";

/**
 * 雲端模式進入計分板前確保分槽存在，且尚未開打的分槽採用本輪目前的設定。
 *
 * 409 之後一律重新 GET，不以對戰頁手上的 matchSlot 判斷：那份資料是頁面載入時的
 * 快照，且不含版本號，無法用於樂觀鎖寫入。
 */
export async function ensureRemoteMatchSlot(
	userId: string,
	seed: ScoreboardState & { matchId: string },
): Promise<RemoteSlotEntryResult> {
	const created = await putRemoteSlot(userId, seed.matchId, seed, 0);
	if (created.kind === "ok") return "ready";
	if (created.kind !== "conflict") return failureResult(created.kind);

	const current = await fetchRemoteSlot(userId, seed.matchId);
	if (current.kind !== "ok") return failureResult(current.kind);
	if (current.value === undefined) return "failed";

	// 分槽已不存在（場次已完成或被重排）：照舊導向，由計分板頁說明失效
	const { data, version } = current.value;
	if (data === null) return "ready";

	const aligned = alignSetupSlot(data, seed);
	if (aligned === null) return "ready";

	const written = await putRemoteSlot(userId, seed.matchId, aligned, version);
	if (written.kind === "ok") return "ready";
	// 對齊寫入遇到 409 代表另一台裝置剛寫入該槽（多半是開打了）：
	// 導向後計分板頁會載入最新狀態，不該擋住主持人
	if (written.kind === "conflict") return "ready";
	return failureResult(written.kind);
}

// 非成功結果的對應：未授權要讓呼叫端刷新 session，其餘（含被拒絕）一律視為失敗
function failureResult(kind: RequestResult<unknown>["kind"]): RemoteSlotEntryResult {
	return kind === "unauthorized" ? "unauthorized" : "failed";
}
