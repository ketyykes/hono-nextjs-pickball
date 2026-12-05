import type { BrandCardData } from "./brands";

// 品牌名只留拉丁字母部分，產地的國旗與中文版相同（成對國旗不屬中日韓字元）。
// 只以型別匯入中文模組，避免把中文資料打進英文 bundle。
export const brandsEn: readonly BrandCardData[] = [
	{
		name: "Selkirk",
		origin: "🇺🇸 Idaho, USA",
		description:
			"A leading pickleball brand known for control and touch; its InfiniGrit face technology delivers excellent spin.",
		priceStars: 8,
	},
	{
		name: "JOOLA",
		origin: "🇺🇸 USA (originally a German table tennis brand)",
		description:
			"Sponsor of world No. 1 Ben Johns; its carbon friction surface is considered among the best for spin.",
		priceStars: 7,
	},
	{
		name: "HEAD",
		origin: "🇦🇹 Austria (official distributor in Taiwan)",
		description:
			"The global tennis brand's move into pickleball, and the international brand that is easiest to find in Taiwan, with the widest selection.",
		priceStars: 5,
	},
	{
		name: "Onix",
		origin: "🇺🇸 California, USA",
		description:
			"One of the oldest pickleball brands; its classic Z5 Graphite is one of the world's best-selling beginner-to-intermediate paddles.",
		priceStars: 3,
	},
	{
		name: "JNICE",
		origin: "🇹🇼 Taiwanese brand",
		description:
			"A well-known badminton brand that moved into pickleball, with a full lineup in four tiers: Play / Game / Tour / Pro.",
		priceStars: 4,
	},
	{
		name: "MARC",
		origin: "🇹🇼 Local Taiwanese brand",
		description:
			"Paddles from wood to carbon fiber, plus nets, court line markers and other accessories, as well as coaching and events.",
		priceStars: 2,
	},
] as const;
