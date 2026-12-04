import { describe, it, expect } from "vitest";
import { htmlLangOf } from "@/i18n/html-lang";

describe("htmlLangOf", () => {
	it("zh-TW 對應 html lang zh-Hant，en 對應 en", () => {
		expect(htmlLangOf("zh-TW")).toBe("zh-Hant");
		expect(htmlLangOf("en")).toBe("en");
	});
});
