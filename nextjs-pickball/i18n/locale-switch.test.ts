import { describe, it, expect } from "vitest";
import { localeSwitchHref, switchTargetLocale } from "@/i18n/locale-switch";

describe("localeSwitchHref", () => {
	it("中文網址切換到英文時加上 /en 前綴並保留查詢字串與錨點", () => {
		expect(localeSwitchHref("/", "en")).toBe("/en");
		expect(localeSwitchHref("/scoreboard?match=m1#top", "en")).toBe("/en/scoreboard?match=m1#top");
		expect(localeSwitchHref("/?x=1", "en")).toBe("/en?x=1");
		expect(localeSwitchHref("/#levels", "en")).toBe("/en#levels");
		expect(localeSwitchHref("/english", "en")).toBe("/en/english");
	});

	it("英文網址切換到中文時去掉 /en 前綴並保留查詢字串與錨點", () => {
		expect(localeSwitchHref("/en", "zh-TW")).toBe("/");
		expect(localeSwitchHref("/en/matchmaker/players?x=1#a", "zh-TW")).toBe("/matchmaker/players?x=1#a");
		expect(localeSwitchHref("/en?x=1#a", "zh-TW")).toBe("/?x=1#a");
		expect(localeSwitchHref("/en/no-such-page", "zh-TW")).toBe("/no-such-page");
		for (const path of ["/en", "/en/matchmaker/players?x=1#a", "/en?x=1#a", "/en/no-such-page"]) {
			expect(localeSwitchHref(path, "zh-TW").startsWith("/zh-TW")).toBe(false);
		}
	});
});

describe("switchTargetLocale", () => {
	it("切換目標為另一個語系", () => {
		expect(switchTargetLocale("zh-TW")).toBe("en");
		expect(switchTargetLocale("en")).toBe("zh-TW");
	});
});
