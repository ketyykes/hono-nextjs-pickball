import { describe, expect, it } from "vitest";
import { deletesIdleStorage, hasSeparateHomeScreenStorage } from "./idle-storage-deletion";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit";
const MAC_SAFARI = `${MAC}/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15`;

/** [名稱, User-Agent, 觸控點數] */
const DELETING = [
	["iPhone Safari", `${IPHONE} Version/26.0 Mobile/15E148 Safari/604.1`, 5],
	["iPhone Chrome", `${IPHONE} CriOS/140.0.7339.39 Mobile/15E148 Safari/604.1`, 5],
	["iPhone LINE", `${IPHONE} Version/18.6 Mobile/15E148 Safari Line/15.12.1`, 5],
	[
		"iPad",
		"Mozilla/5.0 (iPad; CPU OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
		5,
	],
	["以電腦版網站顯示的 iPad", MAC_SAFARI, 5],
	["以電腦版網站顯示的 iPad Chrome", `${MAC}/605.1.15 (KHTML, like Gecko) CriOS/140 Version/11.1.1 Safari/605.1.15`, 5],
	["macOS Safari", MAC_SAFARI, 0],
] as const;

const KEEPING = [
	["macOS Chrome", `${MAC}/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36`, 0],
	["macOS Firefox", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:143.0) Gecko/20100101 Firefox/143.0", 0],
	[
		"Android Chrome",
		"Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36",
		5,
	],
	[
		"Android WebView",
		"Mozilla/5.0 (Linux; Android 15; Pixel 9 Build/AP4A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36",
		5,
	],
	[
		"Windows Edge",
		"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0",
		10,
	],
] as const;

describe("deletesIdleStorage", () => {
	it("只有 iPhone、iPad 與 macOS 的 Safari 會刪除閒置資料", () => {
		for (const [name, userAgent, maxTouchPoints] of DELETING) {
			expect(deletesIdleStorage({ userAgent, maxTouchPoints, isHomeScreenApp: false }), name).toBe(true);
		}
		for (const [name, userAgent, maxTouchPoints] of KEEPING) {
			expect(deletesIdleStorage({ userAgent, maxTouchPoints, isHomeScreenApp: false }), name).toBe(false);
		}
	});

	it("由主畫面開啟時不會刪除", () => {
		for (const [name, userAgent, maxTouchPoints] of DELETING) {
			expect(deletesIdleStorage({ userAgent, maxTouchPoints, isHomeScreenApp: true }), name).toBe(false);
		}
	});
});

describe("hasSeparateHomeScreenStorage", () => {
	it("iPhone 與 iPad 由主畫面開啟時資料分開保存", () => {
		const onPhoneOrTablet = DELETING.filter(([name]) => name !== "macOS Safari");
		for (const [name, userAgent, maxTouchPoints] of onPhoneOrTablet) {
			expect(hasSeparateHomeScreenStorage({ userAgent, maxTouchPoints, isHomeScreenApp: true }), name).toBe(true);
			expect(hasSeparateHomeScreenStorage({ userAgent, maxTouchPoints, isHomeScreenApp: false }), name).toBe(false);
		}
		for (const [name, userAgent, maxTouchPoints] of [...KEEPING, ["macOS Safari", MAC_SAFARI, 0] as const]) {
			expect(hasSeparateHomeScreenStorage({ userAgent, maxTouchPoints, isHomeScreenApp: true }), name).toBe(false);
		}
	});
});
