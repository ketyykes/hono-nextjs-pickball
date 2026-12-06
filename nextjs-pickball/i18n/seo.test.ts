import { describe, it, expect } from "vitest";
import { openGraphFor } from "@/i18n/seo";

describe("openGraphFor", () => {
	it("中文語系的 Open Graph 語系為 zh_TW 並宣告英文替代語系", () => {
		expect(openGraphFor("zh-TW")).toEqual({ locale: "zh_TW", alternateLocale: ["en_US"] });
	});

	it("英文語系的 Open Graph 語系為 en_US 並宣告中文替代語系", () => {
		expect(openGraphFor("en")).toEqual({ locale: "en_US", alternateLocale: ["zh_TW"] });
	});
});
