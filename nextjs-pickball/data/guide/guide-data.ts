// 只在 server 端（server component、page）呼叫。
// 這裡以值匯入兩個語系的全部資料；若被 client 元件匯入，兩語系的長文會一起打進 client bundle。
// client 元件需要的資料請由 server 端選好後以 props 傳入（目錄列是唯一例外，直接匯入 tocItems）。
import type { Locale } from "@/i18n/routing";
import { brands, type BrandCardData } from "./brands";
import { brandsEn } from "./brands.en";
import {
	courtComparisonHeaders,
	courtComparisonRows,
	type ComparisonRow,
} from "./courtComparison";
import { courtComparisonHeadersEn, courtComparisonRowsEn } from "./courtComparison.en";
import { kitchenMyths, type MythFactPair } from "./kitchenMyths";
import { kitchenMythsEn } from "./kitchenMyths.en";
import {
	paddleMaterials,
	paddleMaterialsHeaders,
	type PaddleMaterialRow,
} from "./paddleMaterials";
import { paddleMaterialsEn, paddleMaterialsHeadersEn } from "./paddleMaterials.en";
import { paddleWeights, paddleWeightsHeaders, type PaddleWeightRow } from "./paddleWeights";
import { paddleWeightsEn, paddleWeightsHeadersEn } from "./paddleWeights.en";
import { playHabits, type PlayHabits } from "./playHabits";
import { playHabitsEn } from "./playHabits.en";
import { shotTerms, type ShotTerm } from "./shotTerms";
import { shotTermsEn } from "./shotTerms.en";
import { skillLevels, type SkillLevel } from "./skillLevels";
import { skillLevelsEn } from "./skillLevels.en";
import { tocItems, type TocItem } from "./tocItems";
import { tocItemsEn } from "./tocItems.en";
import { twMarketHeaders, twMarketPrices, type MarketPriceRow } from "./twMarketPrices";
import { twMarketHeadersEn, twMarketPricesEn } from "./twMarketPrices.en";

export interface GuideData {
	tocItems: readonly TocItem[];
	courtComparison: { headers: readonly string[]; rows: readonly ComparisonRow[] };
	kitchenMyths: readonly MythFactPair[];
	paddleMaterials: { headers: readonly string[]; rows: readonly PaddleMaterialRow[] };
	paddleWeights: { headers: readonly string[]; rows: readonly PaddleWeightRow[] };
	brands: readonly BrandCardData[];
	twMarket: { headers: readonly string[]; rows: readonly MarketPriceRow[] };
	// 兩語系的聯集：英文版沒有中文名稱欄位，段落以 `"chinese" in term` 判斷是否顯示中文名稱列，
	// 收窄後 term.chinese 才會是 string 而不是 unknown
	shotTerms: readonly (ShotTerm | Omit<ShotTerm, "chinese">)[];
	playHabits: PlayHabits;
	skillLevels: readonly SkillLevel[];
}

// 模組載入時組好一次，之後回傳同一個物件參照，不複製、不轉換。
// 以 Record<Locale, …> 宣告，日後新增語系時 tsc 會直接指出缺漏。
const GUIDE_DATA: Record<Locale, GuideData> = {
	"zh-TW": {
		tocItems,
		courtComparison: { headers: courtComparisonHeaders, rows: courtComparisonRows },
		kitchenMyths,
		paddleMaterials: { headers: paddleMaterialsHeaders, rows: paddleMaterials },
		paddleWeights: { headers: paddleWeightsHeaders, rows: paddleWeights },
		brands,
		twMarket: { headers: twMarketHeaders, rows: twMarketPrices },
		shotTerms,
		playHabits,
		skillLevels,
	},
	en: {
		tocItems: tocItemsEn,
		courtComparison: { headers: courtComparisonHeadersEn, rows: courtComparisonRowsEn },
		kitchenMyths: kitchenMythsEn,
		paddleMaterials: { headers: paddleMaterialsHeadersEn, rows: paddleMaterialsEn },
		paddleWeights: { headers: paddleWeightsHeadersEn, rows: paddleWeightsEn },
		brands: brandsEn,
		twMarket: { headers: twMarketHeadersEn, rows: twMarketPricesEn },
		shotTerms: shotTermsEn,
		playHabits: playHabitsEn,
		skillLevels: skillLevelsEn,
	},
};

export function getGuideData(locale: Locale): GuideData {
	return GUIDE_DATA[locale];
}
