// i18n/hardcoded-han-guide.test.ts
//
// 指南資料目錄在允許清單中的最終收窄結果：每種語系各有自己的資料模組，
// 中文模組是逐檔永久項目；英文模組與整合模組不得被允許清單涵蓋。
import { describe, it, expect } from "vitest";
import { HARDCODED_HAN_ALLOWLIST } from "./hardcoded-han-allowlist";

const GUIDE_DATA_PREFIX = "nextjs-pickball/data/guide/";

const ZH_DATA_MODULES = [
	"brands",
	"courtComparison",
	"kitchenMyths",
	"paddleMaterials",
	"paddleWeights",
	"playHabits",
	"shotTerms",
	"skillLevels",
	"tocItems",
	"twMarketPrices",
].map((name) => `${GUIDE_DATA_PREFIX}${name}.ts`);

// 與 hardcodedHan.test.ts 的涵蓋判定同一語意：以 / 結尾為目錄前綴，否則整個路徑相等
// 目錄項目（以 / 結尾）涵蓋其下所有檔案，否則只涵蓋同一路徑的單一檔案
function isCovered(filePath: string): boolean {
	return HARDCODED_HAN_ALLOWLIST.some((item) =>
		item.path.endsWith("/") ? filePath.startsWith(item.path) : filePath === item.path,
	);
}

describe("hardcodedHan 允許清單的指南資料項目", () => {
	it("指南的中文資料模組為 10 個逐檔永久允許項目", () => {
		const guideItems = HARDCODED_HAN_ALLOWLIST.filter((item) =>
			item.path.startsWith(GUIDE_DATA_PREFIX),
		);

		expect(guideItems.map((item) => item.path).sort()).toEqual([...ZH_DATA_MODULES].sort());
		for (const item of guideItems) {
			expect(item.path.endsWith("/"), `${item.path} 不得為目錄項目`).toBe(false);
			expect(item.removeIn, `${item.path} 應為永久項目`).toBeNull();
		}

		// 失敗時直接列出被誤涵蓋的路徑
		const mustNotBeCovered = [
			`${GUIDE_DATA_PREFIX}brands.en.ts`,
			`${GUIDE_DATA_PREFIX}skillLevels.en.ts`,
			`${GUIDE_DATA_PREFIX}guide-data.ts`,
		];
		expect(mustNotBeCovered.filter(isCovered)).toEqual([]);
	});

	it("允許清單沒有待 i18n-guide-tour 移除的項目", () => {
		const pending = HARDCODED_HAN_ALLOWLIST.filter((item) => item.removeIn === "i18n-guide-tour");
		expect(pending.map((item) => item.path)).toEqual([]);

		// 失敗時直接列出被誤涵蓋的路徑
		const mustNotBeCovered = [
			"nextjs-pickball/app/[locale]/page.tsx",
			"nextjs-pickball/components/guide/Hero.tsx",
			"nextjs-pickball/components/tour/stages/ClosingStage.tsx",
		];
		expect(mustNotBeCovered.filter(isCovered)).toEqual([]);
	});
});
