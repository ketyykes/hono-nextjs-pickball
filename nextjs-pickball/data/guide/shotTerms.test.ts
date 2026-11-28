import { describe, it, expect } from "vitest";
import { shotTerms } from "./shotTerms";
import { playHabits } from "./playHabits";
import { skillLevels } from "./skillLevels";

function collectStrings(value: unknown): string[] {
	if (typeof value === "string") {
		return [value];
	}
	if (Array.isArray(value)) {
		return value.flatMap(collectStrings);
	}
	if (typeof value === "object" && value !== null) {
		return Object.values(value).flatMap(collectStrings);
	}
	return [];
}

describe("shotTerms", () => {
	it("擊球術語恰為 10 則且依指定順序，每則含中文名稱與說明", () => {
		expect(shotTerms.length).toBe(10);
		expect(shotTerms.map((term) => term.english)).toEqual([
			"Volley",
			"Dink",
			"Drop Shot",
			"Lob",
			"Smash",
			"Drive",
			"Third Shot Drop",
			"Groundstroke",
			"Topspin",
			"Backspin",
		]);
		for (const term of shotTerms) {
			expect(term.chinese.trim(), `${term.english} 的中文名稱`).not.toBe("");
			expect(term.description.trim(), `${term.english} 的說明`).not.toBe("");
		}
	});

	// regression guard：三個資料檔建立後才補上，加入時即為綠燈
	// 本 it 同時掃描 shotTerms、playHabits、skillLevels 三個資料檔，改任一檔的 Kitchen 用詞都會由這裡把關
	it("Part 03 資料檔中的 Kitchen 皆以廚房（Kitchen）呈現", () => {
		const allStrings = collectStrings([shotTerms, playHabits, skillLevels]);
		let kitchenCount = 0;
		for (const text of allStrings) {
			// 不分大小寫：說明裡本來就夾著 dink、drive 等小寫英文，小寫 kitchen 是實際可能寫出的形式
			for (const match of text.matchAll(/kitchen/gi)) {
				kitchenCount += 1;
				const start = match.index;
				const end = start + match[0].length;
				expect(text.slice(Math.max(0, start - 3), end + 1), `「${text}」中的 ${match[0]}`).toBe(
					"廚房（Kitchen）",
				);
			}
		}
		// 防空轉：一筆都沒掃到代表 collectStrings 或匯入失效；
		// 若日後內容改為只寫「廚房」（spec 允許），需同步調整此斷言
		expect(kitchenCount).toBeGreaterThan(0);
	});
});
