import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LiveBoardReadResult } from "./board-api";
import { createLiveBoardPoller } from "./poller";

const OK: LiveBoardReadResult = {
	kind: "ok",
	board: { expiresAt: "2026-12-12T12:00:00.000Z", players: [], round: null, nextUp: [] },
};
const FAILED: LiveBoardReadResult = { kind: "failed" };
const UNAVAILABLE: LiveBoardReadResult = { kind: "unavailable" };

/** 可控的頁面可見性替身：不碰真的 document。 */
function createVisibility() {
	let hidden = false;
	const listeners = new Set<() => void>();
	return {
		isHidden: () => hidden,
		subscribe: (listener: () => void) => {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		setHidden(next: boolean) {
			hidden = next;
			for (const listener of [...listeners]) listener();
		},
	};
}

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
});

describe("poller", () => {
	it("看板每 10 秒輪詢一次，頁面隱藏時暫停、恢復可見時立即讀取", async () => {
		const read = vi.fn<() => Promise<LiveBoardReadResult>>().mockResolvedValue(OK);
		const visibility = createVisibility();
		const poller = createLiveBoardPoller({
			read,
			onResult: vi.fn(),
			isHidden: visibility.isHidden,
			subscribeVisibility: visibility.subscribe,
		});

		poller.start();
		await vi.advanceTimersByTimeAsync(0);
		expect(read).toHaveBeenCalledTimes(1);

		await vi.advanceTimersByTimeAsync(30_000);
		expect(read).toHaveBeenCalledTimes(4);

		visibility.setHidden(true);
		await vi.advanceTimersByTimeAsync(60_000);
		expect(read).toHaveBeenCalledTimes(4);

		visibility.setHidden(false);
		await vi.advanceTimersByTimeAsync(0);
		expect(read).toHaveBeenCalledTimes(5);

		await vi.advanceTimersByTimeAsync(9_999);
		expect(read).toHaveBeenCalledTimes(5);
		await vi.advanceTimersByTimeAsync(1);
		expect(read).toHaveBeenCalledTimes(6);

		poller.stop();
	});

	it("讀取失敗時依 20、40、60 秒退避並在成功後回到 10 秒，連結無法使用時停止輪詢", async () => {
		const results = [FAILED, FAILED, FAILED, FAILED, OK, UNAVAILABLE];
		const readTimes: number[] = [];
		const read = vi.fn<() => Promise<LiveBoardReadResult>>(() => {
			readTimes.push(Date.now());
			return Promise.resolve(results[readTimes.length - 1] ?? OK);
		});
		const visibility = createVisibility();
		const poller = createLiveBoardPoller({
			read,
			onResult: vi.fn(),
			isHidden: visibility.isHidden,
			subscribeVisibility: visibility.subscribe,
		});

		poller.start();
		await vi.advanceTimersByTimeAsync(4 * 60_000);

		expect(read).toHaveBeenCalledTimes(6);
		const gaps = readTimes.slice(1).map((time, index) => (time - readTimes[index]) / 1000);
		expect(gaps).toEqual([20, 40, 60, 60, 10]);

		await vi.advanceTimersByTimeAsync(10 * 60_000);
		expect(read).toHaveBeenCalledTimes(6);

		poller.stop();
	});
});
