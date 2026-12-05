import { describe, it, expect } from "vitest";
import { getGuideData } from "./guide-data";
import { tocItems } from "./tocItems";
import { courtComparisonHeaders, courtComparisonRows } from "./courtComparison";
import { kitchenMyths } from "./kitchenMyths";
import { paddleMaterialsHeaders, paddleMaterials } from "./paddleMaterials";
import { paddleWeightsHeaders, paddleWeights } from "./paddleWeights";
import { brands } from "./brands";
import { twMarketHeaders, twMarketPrices } from "./twMarketPrices";
import { shotTerms } from "./shotTerms";
import { playHabits } from "./playHabits";
import { skillLevels } from "./skillLevels";
import { tocItemsEn } from "./tocItems.en";
import { courtComparisonHeadersEn, courtComparisonRowsEn } from "./courtComparison.en";
import { kitchenMythsEn } from "./kitchenMyths.en";
import { paddleMaterialsHeadersEn, paddleMaterialsEn } from "./paddleMaterials.en";
import { paddleWeightsHeadersEn, paddleWeightsEn } from "./paddleWeights.en";
import { brandsEn } from "./brands.en";
import { twMarketHeadersEn, twMarketPricesEn } from "./twMarketPrices.en";
import { shotTermsEn } from "./shotTerms.en";
import { playHabitsEn } from "./playHabits.en";
import { skillLevelsEn } from "./skillLevels.en";

describe("getGuideData", () => {
	it("依語系回傳對應語系的指南資料", () => {
		const zh = getGuideData("zh-TW");
		expect(zh.tocItems).toBe(tocItems);
		expect(zh.courtComparison.headers).toBe(courtComparisonHeaders);
		expect(zh.courtComparison.rows).toBe(courtComparisonRows);
		expect(zh.kitchenMyths).toBe(kitchenMyths);
		expect(zh.paddleMaterials.headers).toBe(paddleMaterialsHeaders);
		expect(zh.paddleMaterials.rows).toBe(paddleMaterials);
		expect(zh.paddleWeights.headers).toBe(paddleWeightsHeaders);
		expect(zh.paddleWeights.rows).toBe(paddleWeights);
		expect(zh.brands).toBe(brands);
		expect(zh.twMarket.headers).toBe(twMarketHeaders);
		expect(zh.twMarket.rows).toBe(twMarketPrices);
		expect(zh.shotTerms).toBe(shotTerms);
		expect(zh.playHabits).toBe(playHabits);
		expect(zh.skillLevels).toBe(skillLevels);

		const en = getGuideData("en");
		expect(en.tocItems).toBe(tocItemsEn);
		expect(en.courtComparison.headers).toBe(courtComparisonHeadersEn);
		expect(en.courtComparison.rows).toBe(courtComparisonRowsEn);
		expect(en.kitchenMyths).toBe(kitchenMythsEn);
		expect(en.paddleMaterials.headers).toBe(paddleMaterialsHeadersEn);
		expect(en.paddleMaterials.rows).toBe(paddleMaterialsEn);
		expect(en.paddleWeights.headers).toBe(paddleWeightsHeadersEn);
		expect(en.paddleWeights.rows).toBe(paddleWeightsEn);
		expect(en.brands).toBe(brandsEn);
		expect(en.twMarket.headers).toBe(twMarketHeadersEn);
		expect(en.twMarket.rows).toBe(twMarketPricesEn);
		expect(en.shotTerms).toBe(shotTermsEn);
		expect(en.playHabits).toBe(playHabitsEn);
		expect(en.skillLevels).toBe(skillLevelsEn);

		// 同一語系重複呼叫要回傳同一個物件，不得每次複製
		expect(getGuideData("en")).toBe(en);
		expect(getGuideData("zh-TW")).toBe(zh);
	});
});
