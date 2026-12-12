import { describe, expect, it } from "vitest";
import { remainingTime } from "./expiry";

const NOW = Date.parse("2026-12-12T01:00:00.000Z");
const HOUR = 60 * 60 * 1000;
const MINUTE = 60 * 1000;
const SECOND = 1000;

function remainingAfter(ms: number) {
	return remainingTime(new Date(NOW + ms).toISOString(), NOW);
}

describe("expiry", () => {
	it("剩餘時間以分鐘無條件捨去，已過期時為 0", () => {
		expect(remainingAfter(11 * HOUR + 59 * MINUTE + 59 * SECOND)).toEqual({
			hours: 11,
			minutes: 59,
			expired: false,
		});
		expect(remainingAfter(59 * SECOND)).toEqual({ hours: 0, minutes: 0, expired: true });
		expect(remainingAfter(0)).toEqual({ hours: 0, minutes: 0, expired: true });
		expect(remainingAfter(-5 * MINUTE)).toEqual({ hours: 0, minutes: 0, expired: true });
	});
});
