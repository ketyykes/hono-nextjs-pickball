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

	// regression guard：以下行為在輪詢器實作時就已成立，這裡補上釘住的測試
	describe("在途請求與停止的邊界", () => {
		/** 每次 read 回傳一個由測試決定何時完成的 Promise。 */
		function createDeferredRead() {
			const resolvers: Array<(result: LiveBoardReadResult) => void> = [];
			const read = vi.fn<() => Promise<LiveBoardReadResult>>(
				() => new Promise<LiveBoardReadResult>((resolve) => resolvers.push(resolve)),
			);
			return { read, resolveNext: (result: LiveBoardReadResult) => resolvers.shift()?.(result) };
		}

		it("請求在途時不會再送出請求，完成後才排下一次", async () => {
			const { read, resolveNext } = createDeferredRead();
			const visibility = createVisibility();
			const poller = createLiveBoardPoller({
				read,
				onResult: vi.fn(),
				isHidden: visibility.isHidden,
				subscribeVisibility: visibility.subscribe,
			});

			poller.start();
			await vi.advanceTimersByTimeAsync(0);
			// 慢回應拖過好幾個輪詢間隔：始終只有一個請求
			await vi.advanceTimersByTimeAsync(35_000);
			expect(read).toHaveBeenCalledTimes(1);

			resolveNext(OK);
			await vi.advanceTimersByTimeAsync(0);
			expect(read).toHaveBeenCalledTimes(1);
			await vi.advanceTimersByTimeAsync(10_000);
			expect(read).toHaveBeenCalledTimes(2);
			poller.stop();
		});

		it("停止後才到達的結果不回報也不重排", async () => {
			const { read, resolveNext } = createDeferredRead();
			const onResult = vi.fn();
			const visibility = createVisibility();
			const poller = createLiveBoardPoller({
				read,
				onResult,
				isHidden: visibility.isHidden,
				subscribeVisibility: visibility.subscribe,
			});

			poller.start();
			await vi.advanceTimersByTimeAsync(0);
			poller.stop();
			resolveNext(OK);
			await vi.advanceTimersByTimeAsync(60_000);

			expect(onResult).not.toHaveBeenCalled();
			expect(read).toHaveBeenCalledTimes(1);
		});

		it("在途期間隱藏又回來不疊請求；結果在隱藏時到達則恢復可見時立即讀一次", async () => {
			const { read, resolveNext } = createDeferredRead();
			const onResult = vi.fn();
			const visibility = createVisibility();
			const poller = createLiveBoardPoller({
				read,
				onResult,
				isHidden: visibility.isHidden,
				subscribeVisibility: visibility.subscribe,
			});

			poller.start();
			await vi.advanceTimersByTimeAsync(0);

			// 隱藏後在請求仍在途時回來：不疊請求
			visibility.setHidden(true);
			visibility.setHidden(false);
			await vi.advanceTimersByTimeAsync(0);
			expect(read).toHaveBeenCalledTimes(1);

			// 再次隱藏，結果在隱藏時才到：不排下一次
			visibility.setHidden(true);
			resolveNext(OK);
			await vi.advanceTimersByTimeAsync(60_000);
			expect(onResult).toHaveBeenCalledTimes(1);
			expect(read).toHaveBeenCalledTimes(1);

			// 恢復可見：立即讀一次，重複的可見通知不再多送
			visibility.setHidden(false);
			visibility.setHidden(false);
			await vi.advanceTimersByTimeAsync(0);
			expect(read).toHaveBeenCalledTimes(2);
			poller.stop();
		});

		it("read 拋出例外時歸為讀取失敗並照退避排下一次", async () => {
			const read = vi
				.fn<() => Promise<LiveBoardReadResult>>()
				.mockRejectedValueOnce(new Error("network down"))
				.mockResolvedValue(OK);
			const onResult = vi.fn();
			const visibility = createVisibility();
			const poller = createLiveBoardPoller({
				read,
				onResult,
				isHidden: visibility.isHidden,
				subscribeVisibility: visibility.subscribe,
			});

			poller.start();
			await vi.advanceTimersByTimeAsync(0);
			expect(onResult).toHaveBeenCalledWith(FAILED);

			await vi.advanceTimersByTimeAsync(19_999);
			expect(read).toHaveBeenCalledTimes(1);
			await vi.advanceTimersByTimeAsync(1);
			expect(read).toHaveBeenCalledTimes(2);
			poller.stop();
		});
	});
});
