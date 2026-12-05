import type { ComparisonRow } from "./courtComparison";

// 數值與單位沿用中文版，不換算。只以型別匯入中文模組，避免把中文資料打進英文 bundle。
export const courtComparisonHeadersEn = [
	"Comparison",
	"Pickleball",
	"Tennis (doubles)",
	"Badminton (doubles)",
] as const;

export const courtComparisonRowsEn: readonly ComparisonRow[] = [
	{ label: "Court length", values: ["13.41 m", "23.77 m", "13.41 m"] },
	{ label: "Court width", values: ["6.10 m", "10.97 m", "6.10 m"] },
	{ label: "Net height (center)", values: ["86 cm", "91 cm", "152 cm"] },
	{ label: "Court area", values: ["81.75 m²", "260.87 m²", "81.75 m²"] },
] as const;
