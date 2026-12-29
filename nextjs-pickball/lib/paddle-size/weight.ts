const GRAMS_PER_OUNCE = 28.349523125;

/** 分級的界線（公克）：不到 medium 為輕拍，超過 heavy 為重拍。與指南的重量表相同，由單元測試守住。 */
export const WEIGHT_LIMITS = { medium: 207, heavy: 238 } as const;

/** 球拍重量的合理範圍（公克），上限為指南中木質拍的重量；超出時多半是單位填錯。 */
export const PADDLE_WEIGHT_RANGE = { min: 140, max: 400 } as const;

export type WeightClass = "light" | "medium" | "heavy";

export function ouncesToGrams(ounces: number): number {
	return Math.round(ounces * GRAMS_PER_OUNCE);
}

/** 球拍標示的盎司多半到小數一位。 */
export function gramsToOunces(grams: number): number {
	return Math.round((grams / GRAMS_PER_OUNCE) * 10) / 10;
}

export function weightClassOf(grams: number): WeightClass | null {
	const isPlausible = grams >= PADDLE_WEIGHT_RANGE.min && grams <= PADDLE_WEIGHT_RANGE.max;
	if (!isPlausible) return null;
	if (grams < WEIGHT_LIMITS.medium) return "light";
	return grams > WEIGHT_LIMITS.heavy ? "heavy" : "medium";
}
