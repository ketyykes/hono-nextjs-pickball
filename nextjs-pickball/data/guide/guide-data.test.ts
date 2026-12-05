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
		expect(zh.tocItems, "zh.tocItems").toBe(tocItems);
		expect(zh.courtComparison.headers, "zh.courtComparison.headers").toBe(courtComparisonHeaders);
		expect(zh.courtComparison.rows, "zh.courtComparison.rows").toBe(courtComparisonRows);
		expect(zh.kitchenMyths, "zh.kitchenMyths").toBe(kitchenMyths);
		expect(zh.paddleMaterials.headers, "zh.paddleMaterials.headers").toBe(paddleMaterialsHeaders);
		expect(zh.paddleMaterials.rows, "zh.paddleMaterials.rows").toBe(paddleMaterials);
		expect(zh.paddleWeights.headers, "zh.paddleWeights.headers").toBe(paddleWeightsHeaders);
		expect(zh.paddleWeights.rows, "zh.paddleWeights.rows").toBe(paddleWeights);
		expect(zh.brands, "zh.brands").toBe(brands);
		expect(zh.twMarket.headers, "zh.twMarket.headers").toBe(twMarketHeaders);
		expect(zh.twMarket.rows, "zh.twMarket.rows").toBe(twMarketPrices);
		expect(zh.shotTerms, "zh.shotTerms").toBe(shotTerms);
		expect(zh.playHabits, "zh.playHabits").toBe(playHabits);
		expect(zh.skillLevels, "zh.skillLevels").toBe(skillLevels);

		const en = getGuideData("en");
		expect(en.tocItems, "en.tocItems").toBe(tocItemsEn);
		expect(en.courtComparison.headers, "en.courtComparison.headers").toBe(courtComparisonHeadersEn);
		expect(en.courtComparison.rows, "en.courtComparison.rows").toBe(courtComparisonRowsEn);
		expect(en.kitchenMyths, "en.kitchenMyths").toBe(kitchenMythsEn);
		expect(en.paddleMaterials.headers, "en.paddleMaterials.headers").toBe(paddleMaterialsHeadersEn);
		expect(en.paddleMaterials.rows, "en.paddleMaterials.rows").toBe(paddleMaterialsEn);
		expect(en.paddleWeights.headers, "en.paddleWeights.headers").toBe(paddleWeightsHeadersEn);
		expect(en.paddleWeights.rows, "en.paddleWeights.rows").toBe(paddleWeightsEn);
		expect(en.brands, "en.brands").toBe(brandsEn);
		expect(en.twMarket.headers, "en.twMarket.headers").toBe(twMarketHeadersEn);
		expect(en.twMarket.rows, "en.twMarket.rows").toBe(twMarketPricesEn);
		expect(en.shotTerms, "en.shotTerms").toBe(shotTermsEn);
		expect(en.playHabits, "en.playHabits").toBe(playHabitsEn);
		expect(en.skillLevels, "en.skillLevels").toBe(skillLevelsEn);

		// 同一語系重複呼叫要回傳同一個物件，不得每次複製
		expect(getGuideData("en"), "再次取得的 en").toBe(en);
		expect(getGuideData("zh-TW"), "再次取得的 zh-TW").toBe(zh);
	});
});
