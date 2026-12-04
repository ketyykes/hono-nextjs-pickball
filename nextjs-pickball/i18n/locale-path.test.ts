import { describe, it, expect } from "vitest";
import { splitLocalePrefix } from "@/i18n/locale-path";

describe("splitLocalePrefix", () => {
	it("帶 /en 前綴的站內路徑拆出 en 語系與去前綴路徑", () => {
		expect(splitLocalePrefix("/en/matchmaker?x=1#a")).toEqual({ locale: "en", href: "/matchmaker?x=1#a" });
		expect(splitLocalePrefix("/en")).toEqual({ locale: "en", href: "/" });
		expect(splitLocalePrefix("/en?x=1")).toEqual({ locale: "en", href: "/?x=1" });
		expect(splitLocalePrefix("/en#a")).toEqual({ locale: "en", href: "/#a" });
	});

	it("不帶前綴的路徑視為預設語系且路徑不變", () => {
		expect(splitLocalePrefix("/matchmaker")).toEqual({ locale: "zh-TW", href: "/matchmaker" });
		expect(splitLocalePrefix("/english")).toEqual({ locale: "zh-TW", href: "/english" });
		expect(splitLocalePrefix("/")).toEqual({ locale: "zh-TW", href: "/" });
	});
});
