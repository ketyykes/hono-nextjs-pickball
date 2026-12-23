import { describe, expect, it } from "vitest";
import { createTranslator } from "next-intl";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { createPlayerRecapText } from "./player-recap-text";

const zhText = createPlayerRecapText(
	createTranslator({ locale: "zh-TW", messages: zhTW, namespace: "matchmakerStats.playerRecap" }),
	createTranslator({ locale: "zh-TW", messages: zhTW, namespace: "matchmakerHistory.recap" }),
	"zh-TW",
);
const enText = createPlayerRecapText(
	createTranslator({ locale: "en", messages: en, namespace: "matchmakerStats.playerRecap" }),
	createTranslator({ locale: "en", messages: en, namespace: "matchmakerHistory.recap" }),
	"en",
);

/** 裝置時區的時間 */
const MORNING = new Date(2025, 8, 28, 10).toISOString();
const EVENING = new Date(2025, 8, 28, 20).toISOString();
const NEXT_YEAR = new Date(2026, 10, 23, 10).toISOString();

describe("createPlayerRecapText", () => {
	it("同一天只寫一個日期，跨日寫第一場與最後一場", () => {
		expect(zhText.dateRange(MORNING, EVENING)).toBe("2025年9月28日");
		expect(zhText.dateRange(MORNING, NEXT_YEAR)).toBe("2025年9月28日 – 2026年11月23日");
		// 月份用縮寫：全名的跨年日期會超出圖片寬度
		expect(enText.dateRange(MORNING, EVENING)).toBe("Sep 28, 2025");
		expect(enText.dateRange(MORNING, NEXT_YEAR)).toBe("Sep 28, 2025 – Nov 23, 2026");
	});

	it("標題與總計為個人戰績的文字，英文不含中日韓字元", () => {
		expect([zhText.title, zhText.matchesLabel, zhText.winsLabel, zhText.pointsLabel]).toEqual([
			"個人戰績",
			"出場",
			"勝場",
			"隊伍得分",
		]);
		expect([zhText.closestWin(1), zhText.closestWin(4)]).toEqual(["獲勝的一場", "贏得最驚險的一場"]);
		expect([enText.closestWin(1), enText.closestWin(4)]).toEqual(["Match won", "Closest win"]);

		const strings = Object.values(enText).filter((value) => typeof value === "string");
		for (const word of [...strings, enText.closestWin(1), enText.wins(2), enText.hiddenPlayer(1)]) {
			expect(word).not.toMatch(CJK_PATTERN);
		}
	});
});
