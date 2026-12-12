import { describe, expect, it } from "vitest";
import { liveBoardUrl, parseShareToken } from "./share-url";

// 43 字元 base64url，與後端產生的分享碼格式相同（假值，非真實分享碼）
const TOKEN = "abc_DEF-0123456789abcdefghijklmnopqrstuvwxy";

describe("share-url", () => {
	it("看板網址把分享碼放在 fragment，解析時拒絕格式不符的分享碼", () => {
		expect(TOKEN).toHaveLength(43);

		expect(liveBoardUrl("https://example.test", "/live", TOKEN)).toBe(`https://example.test/live#${TOKEN}`);
		expect(liveBoardUrl("https://example.test", "/en/live", TOKEN)).toBe(`https://example.test/en/live#${TOKEN}`);

		expect(parseShareToken(`#${TOKEN}`)).toBe(TOKEN);
		expect(parseShareToken("")).toBeNull();
		expect(parseShareToken("#")).toBeNull();
		expect(parseShareToken(`#${TOKEN.slice(0, 42)}`)).toBeNull();
		expect(parseShareToken(`#${TOKEN}x`)).toBeNull();
	});
});
