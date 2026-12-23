import { describe, expect, it } from "vitest";
import { detectInAppBrowser } from "./in-app-browser";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const ANDROID = "Mozilla/5.0 (Linux; Android 16; Pixel 9";
const CHROME = "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0";

describe("detectInAppBrowser", () => {
	it.each([
		["LINE iOS", `${IPHONE} Version/18.6 Mobile/15E148 Safari Line/15.12.1`, "line"],
		// Android 的 LINE 同時帶有 WebView 標記，必須先判斷 LINE
		["LINE Android", `${ANDROID}; wv) Version/4.0 ${CHROME} Mobile Safari/537.36 Line/15.12.1/IAB`, "line"],
		["Messenger", `${IPHONE} Mobile/15E148 [FBAN/MessengerForiOS;FBAV/500.0.0.1;]`, "other"],
		["Facebook iOS", `${IPHONE} Mobile/15E148 Safari/604.1 [FBAN/FBIOS;FBAV/575.0.0.30.70;FBBV/1]`, "other"],
		["Facebook Android", `${ANDROID}) ${CHROME} Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/575.1.0.55.73;]`, "other"],
		["Instagram", `${IPHONE} Mobile/23F84 Instagram 444.0.0.31.65 (iPhone18,3; iOS 26_5_2) Safari/604.1`, "other"],
		["Android WebView", `${ANDROID}; wv) Version/4.0 ${CHROME} Mobile Safari/537.36`, "other"],
		["iPhone Safari", `${IPHONE} Version/18.6 Mobile/15E148 Safari/604.1`, null],
		["Android Chrome", `${ANDROID}) ${CHROME} Mobile Safari/537.36`, null],
		["桌面 Chrome", `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${CHROME} Safari/537.36`, null],
		["空字串", "", null],
	])("辨識 LINE 與其他內嵌瀏覽器，一般瀏覽器不誤判：%s", (_name, userAgent, expected) => {
		expect(detectInAppBrowser(userAgent)).toBe(expected);
	});
});
