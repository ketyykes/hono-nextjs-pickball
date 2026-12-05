import type { TocItem } from "./tocItems";

// id 與中文版逐筆相同（錨點不隨語系變），只有標籤翻譯。只以型別匯入中文模組，避免把中文資料打進英文 bundle。
export const tocItemsEn: readonly TocItem[] = [
	{ id: "court", label: "Court" },
	{ id: "serve", label: "Serve" },
	{ id: "scoring", label: "Scoring" },
	{ id: "fouls", label: "Faults" },
	{ id: "kitchen", label: "Kitchen" },
	{ id: "materials", label: "Materials" },
	{ id: "specs", label: "Specs" },
	{ id: "brands", label: "Brands" },
	{ id: "tw-market", label: "Taiwan Market" },
	{ id: "starter", label: "Starter Sets" },
	{ id: "shots", label: "Shot Terms" },
	{ id: "habits", label: "Good Habits" },
	{ id: "levels", label: "Skill Levels" },
] as const;
