import { describe, expect, it } from "vitest";
import { challengeHash, parseChallenge } from "./challenge";

describe("同題挑戰的網址片段", () => {
	it("種子與題數寫成網址片段後可以讀回", () => {
		// 格式已隨連結流傳，不可改
		expect(challengeHash({ seed: 72, score: 4 })).toBe("#c=20-4");
		for (const challenge of [
			{ seed: 0, score: 0 },
			{ seed: 2 ** 32 - 1, score: 1204 },
		]) {
			expect(parseChallenge(challengeHash(challenge))).toEqual(challenge);
		}
	});

	it("格式不符時當作沒有挑戰", () => {
		const invalid = ["", "#", "#c=", "#c=20", "#c=20-", "#c=-4", "#c=20--4", "#c=20-x", "#c=20-4x", "#c=1z141z4-4", "#c=20-10000", "#scoring"];
		for (const hash of invalid) expect(parseChallenge(hash), hash).toBeNull();
	});
});
