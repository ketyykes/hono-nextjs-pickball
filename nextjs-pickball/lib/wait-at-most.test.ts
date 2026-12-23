import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { waitAtMost } from "./wait-at-most";

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
});

describe("waitAtMost", () => {
	it("一直沒有完成時，到時間上限即繼續", async () => {
		const onDone = vi.fn();
		void waitAtMost(new Promise(() => {}), 5000).then(onDone);

		await vi.advanceTimersByTimeAsync(4999);
		expect(onDone).not.toHaveBeenCalled();
		await vi.advanceTimersByTimeAsync(1);
		expect(onDone).toHaveBeenCalledTimes(1);
	});

	it("提早完成時立即繼續且不留下計時器", async () => {
		await waitAtMost(Promise.resolve("done"), 5000);

		expect(vi.getTimerCount()).toBe(0);
	});
});
