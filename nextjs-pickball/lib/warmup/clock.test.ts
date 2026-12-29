import { describe, expect, it } from "vitest";
import { MOVE_SECONDS, WARMUP_MOVES } from "@/data/warmup";
import { elapsedAt, goToMove, pauseClock, positionAt, startClock, STOPPED_CLOCK } from "./clock";

const MOVE_MS = MOVE_SECONDS * 1000;
const T0 = 1_000_000;

describe("暖身計時", () => {
	it("開始前停在第一個動作的完整秒數", () => {
		expect(elapsedAt(STOPPED_CLOCK, T0)).toBe(0);
		expect(positionAt(0)).toEqual({ index: 0, secondsLeft: MOVE_SECONDS });
	});

	it("時間到自動換下一個動作", () => {
		const clock = startClock(STOPPED_CLOCK, T0);
		// 剩不到一秒仍顯示 1，換動作的那一刻才變
		expect(positionAt(elapsedAt(clock, T0 + MOVE_MS - 1))).toEqual({ index: 0, secondsLeft: 1 });
		expect(positionAt(elapsedAt(clock, T0 + MOVE_MS))).toEqual({ index: 1, secondsLeft: MOVE_SECONDS });
	});

	it("暫停期間不計時，繼續後接著算", () => {
		const paused = pauseClock(startClock(STOPPED_CLOCK, T0), T0 + 5_000);
		expect(elapsedAt(paused, T0 + 60_000)).toBe(5_000);
		const resumed = startClock(paused, T0 + 60_000);
		expect(elapsedAt(resumed, T0 + 62_000)).toBe(7_000);
	});

	it("跳過時從指定動作的開頭算起，並保留計時或暫停的狀態", () => {
		const running = goToMove(startClock(STOPPED_CLOCK, T0), 1, T0 + 12_000);
		expect(elapsedAt(running, T0 + 12_000)).toBe(MOVE_MS);
		expect(elapsedAt(running, T0 + 13_000)).toBe(MOVE_MS + 1_000);

		const paused = goToMove(pauseClock(startClock(STOPPED_CLOCK, T0), T0 + 12_000), 1, T0 + 20_000);
		expect(elapsedAt(paused, T0 + 99_000)).toBe(MOVE_MS);
	});

	it("系統時間調到開始之前時，不會算出負的時間", () => {
		expect(elapsedAt(startClock(STOPPED_CLOCK, T0), T0 - 60_000)).toBe(0);
	});

	it("全部做完後沒有目前的動作", () => {
		const total = WARMUP_MOVES.length * MOVE_MS;
		expect(positionAt(total - 1)).toEqual({ index: WARMUP_MOVES.length - 1, secondsLeft: 1 });
		expect(positionAt(total)).toBeNull();
		// 手機在背景放了很久才回來
		expect(positionAt(total * 10)).toBeNull();
	});
});
