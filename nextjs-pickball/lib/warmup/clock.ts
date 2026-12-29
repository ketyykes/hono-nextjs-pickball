import { MOVE_SECONDS, WARMUP_MOVES } from "@/data/warmup";

const MOVE_MS = MOVE_SECONDS * 1000;

/**
 * 暖身的計時狀態。經過的時間一律由時間點相減得出，不逐秒累加，
 * 分頁在背景被瀏覽器放慢時，回到前景仍是正確的動作與秒數。
 */
export interface WarmupClock {
	/** 上次開始之前已經累積的毫秒數 */
	accumulatedMs: number;
	/** 計時中為開始的時間點，暫停時為 null */
	startedAt: number | null;
}

export interface WarmupPosition {
	index: number;
	secondsLeft: number;
}

export const STOPPED_CLOCK: WarmupClock = { accumulatedMs: 0, startedAt: null };

export function elapsedAt({ accumulatedMs, startedAt }: WarmupClock, now: number): number {
	return startedAt === null ? accumulatedMs : accumulatedMs + (now - startedAt);
}

export function startClock(clock: WarmupClock, now: number): WarmupClock {
	return { accumulatedMs: elapsedAt(clock, now), startedAt: now };
}

export function pauseClock(clock: WarmupClock, now: number): WarmupClock {
	return { accumulatedMs: elapsedAt(clock, now), startedAt: null };
}

/** 直接到下一個動作的開頭；計時中或暫停的狀態不變。 */
export function skipMove(clock: WarmupClock, now: number): WarmupClock {
	const nextIndex = Math.floor(elapsedAt(clock, now) / MOVE_MS) + 1;
	return { accumulatedMs: nextIndex * MOVE_MS, startedAt: clock.startedAt === null ? null : now };
}

/** 目前的動作與剩餘秒數；全部做完時為 null。 */
export function positionAt(elapsedMs: number): WarmupPosition | null {
	const index = Math.floor(elapsedMs / MOVE_MS);
	if (index >= WARMUP_MOVES.length) return null;
	return { index, secondsLeft: Math.ceil((MOVE_MS - (elapsedMs % MOVE_MS)) / 1000) };
}
