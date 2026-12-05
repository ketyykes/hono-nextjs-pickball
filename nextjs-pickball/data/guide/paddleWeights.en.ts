import type { PaddleWeightRow } from "./paddleWeights";

// 只以型別匯入中文模組，避免把中文資料打進英文 bundle。
export const paddleWeightsHeadersEn = [
	"Weight class",
	"Range",
	"Characteristics",
	"Best for",
] as const;

export const paddleWeightsEn: readonly PaddleWeightRow[] = [
	{
		tier: "Lightweight",
		range: "< 207g",
		feature: "Quick and maneuverable with good control, but less power",
		target: "Players with joint problems",
	},
	{
		tier: "Midweight",
		range: "207–238g",
		feature: "A balance of power and control",
		target: "Most beginners",
		recommended: true,
	},
	{
		tier: "Heavyweight",
		range: "> 238g",
		feature: "Powerful but slower to maneuver",
		target: "Power players",
	},
] as const;
