import { describe, expect, it } from "vitest";

import { tocItems } from "@/data/guide/tocItems";
import { tocItemsEn } from "@/data/guide/tocItems.en";
import {
	PLAYER_TYPE_PROFILES,
	PLAYER_TYPE_SLUGS,
	PLAYER_TYPES,
	playerTypeFromSlug,
	resolvePlayerType,
	TYPE_QUESTIONS,
	type PlayerType,
} from "./player-type";

const QUESTION_COUNT = 8;
const OPTION_COUNT = 3;
const TOTAL_COMBINATIONS = 6561;

function emptyCounts(): Record<PlayerType, number> {
	return { slowCooker: 0, blowtorch: 0, pizzaTosser: 0, secretSauce: 0, dishwasher: 0, headChef: 0 };
}

/** 第 index 種作答：把 index 視為 8 位的三進位數，每一位是一題所選的選項。 */
function answersAt(index: number): number[] {
	return Array.from({ length: QUESTION_COUNT }, (_, position) => Math.floor(index / OPTION_COUNT ** position) % OPTION_COUNT);
}

describe("球友類型", () => {
	it("每題的三個選項涵蓋六型各一次，每一型主要與次要傾向各四次", () => {
		const primaryCounts = emptyCounts();
		const secondaryCounts = emptyCounts();

		expect(TYPE_QUESTIONS).toHaveLength(QUESTION_COUNT);
		for (const { key, options } of TYPE_QUESTIONS) {
			expect(options, key).toHaveLength(OPTION_COUNT);
			expect([...options.flat()].sort(), key).toEqual([...PLAYER_TYPES].sort());
			for (const [primary, secondary] of options) {
				primaryCounts[primary] += 1;
				secondaryCounts[secondary] += 1;
			}
		}

		for (const type of PLAYER_TYPES) {
			expect(primaryCounts[type], `${type} 主要`).toBe(4);
			expect(secondaryCounts[type], `${type} 次要`).toBe(4);
		}
	});

	it("窮舉所有作答時六型都會出現且占比介於 12% 與 22%", () => {
		const counts = emptyCounts();
		for (let index = 0; index < TOTAL_COMBINATIONS; index++) {
			counts[resolvePlayerType(answersAt(index))] += 1;
		}

		for (const type of PLAYER_TYPES) {
			const share = counts[type] / TOTAL_COMBINATIONS;
			expect(share, type).toBeGreaterThanOrEqual(0.12);
			expect(share, type).toBeLessThanOrEqual(0.22);
		}
	});

	it("主要傾向得兩分、次要傾向得一分，總分最高者為結果", () => {
		expect(resolvePlayerType([1, 1, 1, 1, 1, 1, 1, 1])).toBe("headChef");
		expect(resolvePlayerType([2, 2, 2, 2, 2, 2, 2, 2])).toBe("dishwasher");
	});

	it("同分時由最後一題往前比，留下得分較高的型別", () => {
		// blowtorch 與 pizzaTosser 同為 7 分，第 8 題只有後者得分
		expect(resolvePlayerType([0, 0, 0, 0, 0, 0, 0, 0])).toBe("pizzaTosser");
		// slowCooker 與 secretSauce 同為 5 分，第 8 題都沒得分，第 7 題只有後者得分
		expect(resolvePlayerType([1, 0, 0, 1, 0, 0, 0, 0])).toBe("secretSauce");
	});

	it("網址代號與型別互相對應，未知代號回傳 null", () => {
		// 代號寫死：連結已被分享出去，改名會讓舊連結失效
		expect(PLAYER_TYPES.map((type) => PLAYER_TYPE_SLUGS[type])).toEqual([
			"slow-cooker",
			"blowtorch",
			"pizza-tosser",
			"secret-sauce",
			"dishwasher",
			"head-chef",
		]);
		for (const type of PLAYER_TYPES) {
			expect(playerTypeFromSlug(PLAYER_TYPE_SLUGS[type])).toBe(type);
		}
		for (const slug of ["no-such-type", "", "toString"]) {
			expect(playerTypeFromSlug(slug), slug).toBeNull();
		}
	});

	it("最佳搭檔兩兩互為搭檔，指南段落存在於兩語系目錄", () => {
		const zhIds = tocItems.map((item) => item.id);
		const enIds = tocItemsEn.map((item) => item.id);

		for (const type of PLAYER_TYPES) {
			const { partner, guideAnchor } = PLAYER_TYPE_PROFILES[type];
			expect(partner, type).not.toBe(type);
			expect(PLAYER_TYPE_PROFILES[partner].partner, type).toBe(type);
			expect(zhIds, type).toContain(guideAnchor);
			expect(enIds, type).toContain(guideAnchor);
		}
	});
});
