import { describe, it, expect } from "vitest";
import { robotsForLocale } from "@/i18n/seo";

describe("robotsForLocale", () => {
	it("英文語系在上線前回傳 noindex 與 nofollow", () => {
		expect(robotsForLocale("en")).toEqual({ index: false, follow: false });
	});

	it("預設語系不設定 robots", () => {
		expect(robotsForLocale("zh-TW")).toBeUndefined();
	});
});
