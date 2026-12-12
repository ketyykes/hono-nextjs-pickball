import { describe, expect, it } from "vitest";
import { generateShareToken, hashShareToken } from "../src/live-board/token";
// 官方要求：import main 模組，src/ 改動時測試才會自動重跑。
import "../src/index";

describe("看板分享碼", () => {
	it("分享碼為 43 字元 base64url 且每次產生皆不同", () => {
		const tokens = Array.from({ length: 100 }, () => generateShareToken());

		for (const token of tokens) {
			expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
		}
		expect(new Set(tokens).size).toBe(100);
	});

	it("分享碼的雜湊為 64 字元小寫十六進位且相同輸入得相同結果", async () => {
		const token = generateShareToken();
		const other = generateShareToken();

		const first = await hashShareToken(token);
		const second = await hashShareToken(token);
		const otherHash = await hashShareToken(other);

		expect(first).toMatch(/^[0-9a-f]{64}$/);
		expect(second).toBe(first);
		expect(otherHash).toMatch(/^[0-9a-f]{64}$/);
		expect(otherHash).not.toBe(first);
		expect(first).not.toBe(token);
	});
});
