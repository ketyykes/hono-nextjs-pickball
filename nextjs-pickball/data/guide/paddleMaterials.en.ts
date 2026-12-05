import type { PaddleMaterialRow } from "./paddleMaterials";

// 價位欄標示台灣價位，且不含幣別與金額（金額字樣由既有守門測試擋下）。
// 只以型別匯入中文模組，避免把中文資料打進英文 bundle。
export const paddleMaterialsHeadersEn = [
	"Material",
	"Weight",
	"Feel",
	"Taiwan price level",
	"Best for",
] as const;

export const paddleMaterialsEn: readonly PaddleMaterialRow[] = [
	{
		material: "Wood",
		weight: "270–400g",
		feel: "Rough, lots of vibration",
		priceStars: 1,
		suitable: "Trying the sport",
	},
	{
		material: "Fiberglass",
		weight: "200–250g",
		feel: "Flexible and springy, absorbs shock well",
		priceStars: 3,
		suitable: "Best first paddle",
		recommended: true,
	},
	{
		material: "Carbon fiber",
		weight: "200–240g",
		feel: "Stiff and crisp, large sweet spot",
		priceStars: 5,
		suitable: "Intermediate to advanced",
	},
] as const;
