import type { LiveBoardReadResult } from "./board-api";

/** 正常輪詢間隔。 */
export const POLL_INTERVAL_MS = 10_000;

/** 連續失敗時依序等待的間隔；用完後沿用最後一個（上限 60 秒），成功即回到正常間隔。 */
export const FAILURE_BACKOFF_MS = [20_000, 40_000, 60_000] as const;

export interface LiveBoardPollerTimers {
	setTimeout: (callback: () => void, ms: number) => unknown;
	clearTimeout: (handle: unknown) => void;
}

export interface LiveBoardPollerOptions {
	read: () => Promise<LiveBoardReadResult>;
	/** 每次讀取完成後回報；輪詢器停止後到達的結果不會回報。 */
	onResult: (result: LiveBoardReadResult) => void;
	isHidden: () => boolean;
	/** 訂閱可見性變化，回傳取消訂閱函式。 */
	subscribeVisibility: (listener: () => void) => () => void;
	/** 預設用全域計時器；於呼叫時才取值，假計時器可以直接生效。 */
	timers?: LiveBoardPollerTimers;
}

export interface LiveBoardPoller {
	start: () => void;
	stop: () => void;
}

const GLOBAL_TIMERS: LiveBoardPollerTimers = {
	setTimeout: (callback, ms) => globalThis.setTimeout(callback, ms),
	clearTimeout: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export function createLiveBoardPoller({
	read,
	onResult,
	isHidden,
	subscribeVisibility,
	timers = GLOBAL_TIMERS,
}: LiveBoardPollerOptions): LiveBoardPoller {
	let timer: unknown = null;
	// 同一時間最多一個請求在途：前一個未完成不排下一個，慢回應不會疊出平行請求。
	let inFlight = false;
	let failureCount = 0;
	let running = false;
	let unsubscribe: (() => void) | null = null;

	function clearTimer(): void {
		if (timer === null) return;
		timers.clearTimeout(timer);
		timer = null;
	}

	function schedule(delay: number): void {
		timer = timers.setTimeout(() => {
			timer = null;
			void poll();
		}, delay);
	}

	async function poll(): Promise<void> {
		if (!running || inFlight) return;
		inFlight = true;
		let result: LiveBoardReadResult;
		try {
			result = await read();
		} catch {
			result = { kind: "failed" };
		}
		inFlight = false;
		// 停止後才到達的結果一律忽略，避免卸載後的幽靈回報與重排
		if (!running) return;

		onResult(result);
		if (result.kind === "unavailable") {
			stop();
			return;
		}

		if (result.kind === "ok") {
			failureCount = 0;
		} else {
			failureCount += 1;
		}
		// 頁面已隱藏就不排下一次；恢復可見時由可見性監聽立即讀取
		if (isHidden()) return;
		const delay =
			failureCount === 0
				? POLL_INTERVAL_MS
				: FAILURE_BACKOFF_MS[Math.min(failureCount, FAILURE_BACKOFF_MS.length) - 1];
		schedule(delay);
	}

	function handleVisibilityChange(): void {
		if (!running) return;
		if (isHidden()) {
			clearTimer();
			return;
		}
		// 只有暫停中（沒有計時器也沒有在途請求）才需要立即讀取；
		// 其餘情況收到重複的「可見」通知時不重複送出請求。
		if (timer === null && !inFlight) void poll();
	}

	function start(): void {
		if (running) return;
		running = true;
		unsubscribe = subscribeVisibility(handleVisibilityChange);
		if (!isHidden()) void poll();
	}

	function stop(): void {
		running = false;
		clearTimer();
		unsubscribe?.();
		unsubscribe = null;
	}

	return { start, stop };
}
