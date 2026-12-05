/** 負責移除允許項目的後續 change id */
export type I18nChangeId =
	| "i18n-site-shell"
	| "core-error-codes"
	| "i18n-scoreboard"
	| "i18n-matchmaker-play"
	| "i18n-matchmaker-data"
	| "i18n-guide-tour"
	| "i18n-quiz"
	| "i18n-launch";

export interface HardcodedHanAllowance {
	/** repo root 相對路徑；以 / 結尾為目錄前綴，否則為單一檔案 */
	readonly path: string;
	/** 負責移除本項的 change；null 代表永久保留 */
	readonly removeIn: I18nChangeId | null;
	/** 為何仍含漢字（永久項必須說明為何不翻譯） */
	readonly reason: string;
}

// 只減不增，以涵蓋範圍判定：各 change 翻譯完成後刪除對應項目；不得擴大涵蓋範圍或放寬既有項目。
// 把目錄項目換成其範圍內的逐檔項目屬於收窄；核心套件刻意保留中文訊息，其項目為逐檔永久項目。
export const HARDCODED_HAN_ALLOWLIST: readonly HardcodedHanAllowance[] = [
	{
		path: "nextjs-pickball/app/[locale]/page.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Home page copy is not translated yet",
	},
	{
		path: "nextjs-pickball/app/[locale]/quiz/page.tsx",
		removeIn: "i18n-quiz",
		reason: "Quiz page copy is not translated yet",
	},
	{
		path: "nextjs-pickball/lib/scoreboard/storage.ts",
		removeIn: null,
		reason: "Developer console warnings, not shown in the UI",
	},
	{
		path: "nextjs-pickball/lib/scoreboard/match-slots.ts",
		removeIn: null,
		reason: "Developer console warnings, not shown in the UI",
	},
	{
		path: "nextjs-pickball/lib/scoreboard/missing-player.ts",
		removeIn: null,
		reason: "Persisted sentinel stored in LocalStorage and D1 match slots; translated at render time",
	},
	{
		path: "nextjs-pickball/lib/matchmaker/round-storage.ts",
		removeIn: null,
		reason: "Developer-facing console.warn diagnostics for corrupted localStorage data; never displayed",
	},
	{
		path: "nextjs-pickball/lib/matchmaker/storage.ts",
		removeIn: null,
		reason: "Developer-facing console.warn diagnostics for corrupted localStorage data; never displayed",
	},
	{
		path: "nextjs-pickball/lib/matchmaker/scoreboard-binding.ts",
		removeIn: null,
		reason: "zh-TW lock reason required by the round-lifecycle spec as isTargetScoreLocked output; the UI shows matchStage.controls.targetScoreLocked",
	},
	{
		path: "nextjs-pickball/lib/matchmaker/csv-vocabulary.zh-TW.ts",
		removeIn: null,
		reason: "File-format vocabulary of the zh-TW CSV; import must recognize Chinese headers and gender spellings under any UI locale, so it is data rather than UI copy, like labels.ts as a zh-TW reference",
	},
	{
		path: "nextjs-pickball/components/guide/BrandsSection.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/Conclusion.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/CourtDiagram.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/CourtSection.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/FoulsSection.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/Hero.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/HeroTourCta.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/KitchenSection.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/MaterialsSection.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/PlayHabitsSection.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/ScoringSection.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/ServeSection.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/ShotTermsSection.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/SkillLevelsSection.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/SpecsSection.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/StarterSection.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/TocBar.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/TwMarketSection.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/shared/MythRow.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/guide/shared/PriceStars.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Guide component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/tour/TourProgressRail.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Tour component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/tour/TourSkipButton.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Tour component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/tour/stages/ClosingStage.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Tour component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/tour/stages/CourtSizeStage.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Tour component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/tour/stages/KitchenViolationStage.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Tour component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/tour/stages/MaterialsSpectrumStage.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Tour component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/tour/stages/PlayerGrowthStage.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Tour component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/components/tour/stages/TwoBounceStage.tsx",
		removeIn: "i18n-guide-tour",
		reason: "Tour component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/data/guide/brands.ts",
		removeIn: null,
		reason: "zh-TW guide data module; each locale has its own module (English: brands.en.ts)",
	},
	{
		path: "nextjs-pickball/data/guide/courtComparison.ts",
		removeIn: null,
		reason: "zh-TW guide data module; each locale has its own module (English: courtComparison.en.ts)",
	},
	{
		path: "nextjs-pickball/data/guide/kitchenMyths.ts",
		removeIn: null,
		reason: "zh-TW guide data module; each locale has its own module (English: kitchenMyths.en.ts)",
	},
	{
		path: "nextjs-pickball/data/guide/paddleMaterials.ts",
		removeIn: null,
		reason: "zh-TW guide data module; each locale has its own module (English: paddleMaterials.en.ts)",
	},
	{
		path: "nextjs-pickball/data/guide/paddleWeights.ts",
		removeIn: null,
		reason: "zh-TW guide data module; each locale has its own module (English: paddleWeights.en.ts)",
	},
	{
		path: "nextjs-pickball/data/guide/playHabits.ts",
		removeIn: null,
		reason: "zh-TW guide data module; each locale has its own module (English: playHabits.en.ts)",
	},
	{
		path: "nextjs-pickball/data/guide/shotTerms.ts",
		removeIn: null,
		reason: "zh-TW guide data module; each locale has its own module (English: shotTerms.en.ts)",
	},
	{
		path: "nextjs-pickball/data/guide/skillLevels.ts",
		removeIn: null,
		reason: "zh-TW guide data module; each locale has its own module (English: skillLevels.en.ts)",
	},
	{
		path: "nextjs-pickball/data/guide/tocItems.ts",
		removeIn: null,
		reason: "zh-TW guide data module; each locale has its own module (English: tocItems.en.ts)",
	},
	{
		path: "nextjs-pickball/data/guide/twMarketPrices.ts",
		removeIn: null,
		reason: "zh-TW guide data module; each locale has its own module (English: twMarketPrices.en.ts)",
	},
	{
		path: "nextjs-pickball/components/quiz/",
		removeIn: "i18n-quiz",
		reason: "Quiz component copy is not translated yet",
	},
	{
		path: "nextjs-pickball/data/quiz/",
		removeIn: "i18n-quiz",
		reason: "Quiz question data is not bilingual yet",
	},
	{
		path: "packages/pickball-core/src/api/import.ts",
		removeIn: null,
		reason: "Developer-facing zod refine messages; the API responds with INVALID_BODY only and never returns these texts",
	},
	{
		path: "packages/pickball-core/src/api/history.ts",
		removeIn: null,
		reason: "Developer-facing zod refine messages; the API responds with INVALID_BODY only and never returns these texts",
	},
	{
		path: "packages/pickball-core/src/api/players.ts",
		removeIn: null,
		reason: "Developer-facing zod refine messages; the API responds with INVALID_BODY only and never returns these texts",
	},
	{
		path: "packages/pickball-core/src/matchmaker/round-types.ts",
		removeIn: null,
		reason: "Developer-facing RoundSchema refine messages used to detect corrupted data; never displayed",
	},
	{
		path: "packages/pickball-core/src/matchmaker/allocation.ts",
		removeIn: null,
		reason: "Invariant error caught by round.ts and reported as round.invalidCourtCount; never displayed",
	},
	{
		path: "packages/pickball-core/src/matchmaker/rating.ts",
		removeIn: null,
		reason: "Invariant errors caught by submitScore and reported as score.scoringFailed; never displayed",
	},
	{
		path: "packages/pickball-core/src/matchmaker/round.ts",
		removeIn: null,
		reason: "Core keeps zh-TW failure messages (decision D5); the UI translates them through errorCode",
	},
	{
		path: "packages/pickball-core/src/matchmaker/transfer-types.ts",
		removeIn: null,
		reason: "Core keeps zh-TW transfer messages (decision D5); the UI translates them through TRANSFER_ERROR_CODE",
	},
	{
		path: "packages/pickball-core/src/matchmaker/labels.ts",
		removeIn: null,
		reason: "zh-TW reference labels: existing tests import them as anchors and core messages embed FORMAT_LABEL; UI labels come from messages",
	},
];
