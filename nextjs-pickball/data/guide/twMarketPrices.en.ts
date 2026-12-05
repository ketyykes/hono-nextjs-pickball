import type { MarketPriceRow } from "./twMarketPrices";

// 價位欄標示台灣價位；幣別只放在翻譯檔的段落標題，這裡不出現任何金額或幣別字樣。
// 只以型別匯入中文模組，避免把中文資料打進英文 bundle。
export const twMarketHeadersEn = ["Tier", "Taiwan price level", "Example products"] as const;

export const twMarketPricesEn: readonly MarketPriceRow[] = [
	{
		tier: "Wood / most basic",
		priceStars: 1,
		example: "INFMARC wooden paddle",
	},
	{
		tier: "Entry level (fiberglass / composite)",
		priceStars: 3,
		example: "HEAD Kickstarter, INFMARC MARC001",
		recommended: true,
	},
	{
		tier: "Intermediate (carbon fiber)",
		priceStars: 5,
		example: "HEAD Radical PRO, JOOLA entry-level models",
	},
	{
		tier: "Advanced / tournament",
		priceStars: 7,
		example: "HEAD Gravity Tour, adidas Adipower PRO",
	},
	{
		tier: "Premium / top tier",
		priceStars: 10,
		example: "MON CARBONE designer series",
	},
	{
		tier: "Beginner two-paddle set",
		priceStars: 4,
		example: "HEICK starter set, HEAD Pack Spark",
		recommended: true,
	},
] as const;
