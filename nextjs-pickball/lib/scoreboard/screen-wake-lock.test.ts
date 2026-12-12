import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { holdScreenWakeLock } from "./screen-wake-lock";

// ---- 環境替身：visibilityState 與 Wake Lock ----

let visibility: "visible" | "hidden" = "visible";

function setVisibility(next: "visible" | "hidden"): void {
	visibility = next;
	document.dispatchEvent(new Event("visibilitychange"));
}

interface FakeSentinel {
	release: ReturnType<typeof vi.fn>;
	addEventListener: ReturnType<typeof vi.fn>;
	removeEventListener: ReturnType<typeof vi.fn>;
}

function createSentinel(): FakeSentinel {
	return { release: vi.fn(async () => {}), addEventListener: vi.fn(), removeEventListener: vi.fn() };
}

/** 換上帶有假 wakeLock 的 navigator；request 由各測試自行決定回傳。 */
function stubWakeLock(request: ReturnType<typeof vi.fn>): void {
	vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { wakeLock: { request } }));
}

/** 取出替身 sentinel 以 addEventListener 註冊的 release 監聽並直接呼叫，模擬瀏覽器自行釋放。 */
function fireRelease(sentinel: FakeSentinel): void {
	const registered = sentinel.addEventListener.mock.calls.find(([type]) => type === "release");
	if (!registered) throw new Error("sentinel 尚未註冊 release 監聽");
	(registered[1] as () => void)();
}

/** 讓申請流程的微任務與 promise 後續都跑完。 */
async function flush(): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 0));
}

beforeEach(() => {
	visibility = "visible";
	Object.defineProperty(document, "visibilityState", {
		configurable: true,
		get: () => visibility,
	});
});

afterEach(() => {
	vi.unstubAllGlobals();
	Reflect.deleteProperty(document, "visibilityState");
});

describe("holdScreenWakeLock", () => {
	it("頁面可見時以 screen 申請螢幕常亮，停止時釋放自己的 sentinel", async () => {
		const sentinel = createSentinel();
		const request = vi.fn(async () => sentinel);
		stubWakeLock(request);

		const stop = holdScreenWakeLock();
		await flush();

		expect(request).toHaveBeenCalledTimes(1);
		expect(request).toHaveBeenCalledWith("screen");
		expect(sentinel.release).not.toHaveBeenCalled();

		stop();

		expect(sentinel.release).toHaveBeenCalledTimes(1);
	});

	it("頁面隱藏時不申請，回到可見時才申請", async () => {
		visibility = "hidden";
		const request = vi.fn(async () => createSentinel());
		stubWakeLock(request);

		const stop = holdScreenWakeLock();
		await flush();
		expect(request).not.toHaveBeenCalled();

		setVisibility("visible");
		await flush();
		expect(request).toHaveBeenCalledTimes(1);

		stop();
	});

	it("瀏覽器自行釋放後回到可見時重新申請，停止後不再申請", async () => {
		const first = createSentinel();
		const second = createSentinel();
		const request = vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(second);
		stubWakeLock(request);

		const stop = holdScreenWakeLock();
		await flush();
		expect(request).toHaveBeenCalledTimes(1);

		// 頁面進入背景：瀏覽器先釋放 sentinel，再通知頁面隱藏
		fireRelease(first);
		setVisibility("hidden");
		await flush();
		expect(request).toHaveBeenCalledTimes(1);

		setVisibility("visible");
		await flush();
		expect(request).toHaveBeenCalledTimes(2);

		stop();
		setVisibility("hidden");
		setVisibility("visible");
		await flush();
		expect(request).toHaveBeenCalledTimes(2);
	});

	it("申請尚未完成就停止時，晚到的 sentinel 立即釋放", async () => {
		const sentinel = createSentinel();
		let resolveRequest: (value: FakeSentinel) => void = () => {};
		const request = vi.fn(
			() =>
				new Promise<FakeSentinel>((resolve) => {
					resolveRequest = resolve;
				}),
		);
		stubWakeLock(request);

		const stop = holdScreenWakeLock();
		stop();
		expect(sentinel.release).not.toHaveBeenCalled();

		resolveRequest(sentinel);
		await flush();

		expect(sentinel.release).toHaveBeenCalledTimes(1);
	});

	it("不支援螢幕常亮時靜默略過", async () => {
		// 換上不含 wakeLock 的 navigator（happy-dom 預設情境）
		vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { wakeLock: undefined }));

		let stop: () => void = () => {};
		expect(() => {
			stop = holdScreenWakeLock();
		}).not.toThrow();
		expect(() => setVisibility("hidden")).not.toThrow();
		expect(() => setVisibility("visible")).not.toThrow();
		await flush();
		expect(() => stop()).not.toThrow();
	});

	it("申請或釋放被拒時靜默略過，回到可見時再試", async () => {
		const unhandled = vi.fn();
		process.on("unhandledRejection", unhandled);
		try {
			const sentinel = createSentinel();
			sentinel.release = vi.fn(() => Promise.reject(new DOMException("release failed", "AbortError")));
			const request = vi
				.fn()
				.mockRejectedValueOnce(new DOMException("denied", "NotAllowedError"))
				.mockResolvedValueOnce(sentinel);
			stubWakeLock(request);

			let stop: () => void = () => {};
			expect(() => {
				stop = holdScreenWakeLock();
			}).not.toThrow();
			await flush();
			expect(request).toHaveBeenCalledTimes(1);

			expect(() => setVisibility("hidden")).not.toThrow();
			expect(() => setVisibility("visible")).not.toThrow();
			await flush();
			expect(request).toHaveBeenCalledTimes(2);

			expect(() => stop()).not.toThrow();
			expect(sentinel.release).toHaveBeenCalledTimes(1);

			// 多跑一個 macrotask，讓任何漏接的 rejection 有機會浮現
			await flush();
			expect(unhandled).not.toHaveBeenCalled();
		} finally {
			process.off("unhandledRejection", unhandled);
		}
	});

	it("兩個持有者各自持有 sentinel，停止其中一個不釋放另一個", async () => {
		const sentinelA = createSentinel();
		const sentinelB = createSentinel();
		const request = vi.fn().mockResolvedValueOnce(sentinelA).mockResolvedValueOnce(sentinelB);
		stubWakeLock(request);

		const stopA = holdScreenWakeLock();
		const stopB = holdScreenWakeLock();
		await flush();
		expect(request).toHaveBeenCalledTimes(2);

		stopA();
		expect(sentinelA.release).toHaveBeenCalledTimes(1);
		expect(sentinelB.release).not.toHaveBeenCalled();

		stopB();
		expect(sentinelB.release).toHaveBeenCalledTimes(1);
	});
});
