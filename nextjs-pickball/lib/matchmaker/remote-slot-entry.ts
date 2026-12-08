import type { ScoreboardState } from "@pickball/core/scoreboard/types";

export type RemoteSlotEntryResult = "ready" | "unauthorized" | "failed";

export function ensureRemoteMatchSlot(
	userId: string,
	seed: ScoreboardState & { matchId: string },
): Promise<RemoteSlotEntryResult> {
	void userId;
	void seed;
	return Promise.reject(new Error("not implemented"));
}
