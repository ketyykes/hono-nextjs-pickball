// components/matchmaker/recap-text.test.ts
import { describe, expect, it } from "vitest";
import { createTranslator } from "next-intl";
import { SITE_ORIGIN } from "@/lib/site-origin";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { createRecapText } from "./recap-text";

const zhText = createRecapText(
	createTranslator({ locale: "zh-TW", messages: zhTW, namespace: "matchmakerHistory.recap" }),
	"zh-TW",
);
const enText = createRecapText(
	createTranslator({ locale: "en", messages: en, namespace: "matchmakerHistory.recap" }),
	"en",
);

/** 裝置時區的 2026-12-23 上午 10 點 */
const PLAYED_AT = new Date(2026, 11, 23, 10).toISOString();

describe("createRecapText", () => {
	it("中文戰報文字依翻譯檔組成", () => {
		expect(zhText.siteName).toBe(zhTW.navbar.brand);
		expect(zhText.siteUrl).toBe(new URL(SITE_ORIGIN).host);
		expect(zhText.title).toBe("球局戰報");
		expect(zhText.nameSeparator).toBe("、");
		expect([zhText.matchesLabel, zhText.playersLabel, zhText.pointsLabel]).toEqual(["總場次", "上場人數", "總得分"]);
		expect([zhText.longestWinStreak, zhText.mostPlayed, zhText.topPartners]).toEqual([
			"最長連勝",
			"出場最多",
			"最常搭檔",
		]);
		expect(zhText.closestMatch(1)).toBe("本場比分");
		expect(zhText.closestMatch(5)).toBe("最接近的一場");
		expect(zhText.wins(4)).toBe("4 連勝");
		expect(zhText.matches(5)).toBe("5 場");
		expect(zhText.tiedPlayers(3)).toBe("3 人並列");
		expect(zhText.tiedPairs(2)).toBe("2 組並列");
		expect(zhText.hiddenPlayer(2)).toBe("球員 2");
		expect(zhText.date(PLAYED_AT)).toContain("2026年12月23日");
	});

	it("英文戰報文字不含中日韓字元", () => {
		expect(enText.siteName).toBe(en.navbar.brand);
		expect(enText.closestMatch(1)).toBe("Match score");
		expect(enText.closestMatch(5)).toBe("Closest match");
		expect(enText.date(PLAYED_AT)).toBe("Wednesday, December 23, 2026");

		const strings = Object.values(enText).filter((value) => typeof value === "string");
		expect(strings).toHaveLength(10);
		const words = [
			...strings,
			enText.date(PLAYED_AT),
			enText.closestMatch(1),
			enText.closestMatch(5),
			enText.wins(4),
			enText.matches(5),
			enText.tiedPlayers(3),
			enText.tiedPairs(2),
			enText.hiddenPlayer(2),
		];
		for (const word of words) {
			expect(word).not.toBe("");
			expect(word).not.toMatch(CJK_PATTERN);
		}
	});
});
