// 雙語系完成後的允許清單最終狀態：只剩逐檔永久項目，並以完整清單比對釘住，
// 避免有人加入上層目錄項目而因其下仍有含漢字的檔案而永遠不會被判過期。
import { describe, it, expect } from "vitest";
import { HARDCODED_HAN_ALLOWLIST } from "./hardcoded-han-allowlist";

const FINAL_PATHS = [
	"nextjs-pickball/data/guide/brands.ts",
	"nextjs-pickball/data/guide/courtComparison.ts",
	"nextjs-pickball/data/guide/kitchenMyths.ts",
	"nextjs-pickball/data/guide/paddleMaterials.ts",
	"nextjs-pickball/data/guide/paddleWeights.ts",
	"nextjs-pickball/data/guide/playHabits.ts",
	"nextjs-pickball/data/guide/shotTerms.ts",
	"nextjs-pickball/data/guide/skillLevels.ts",
	"nextjs-pickball/data/guide/tocItems.ts",
	"nextjs-pickball/data/guide/twMarketPrices.ts",
	"nextjs-pickball/data/quiz/questions.ts",
	"nextjs-pickball/i18n/locale-names.ts",
	"nextjs-pickball/lib/matchmaker/csv-vocabulary.zh-TW.ts",
	"nextjs-pickball/lib/matchmaker/round-storage.ts",
	"nextjs-pickball/lib/matchmaker/scoreboard-binding.ts",
	"nextjs-pickball/lib/matchmaker/storage.ts",
	"nextjs-pickball/lib/scoreboard/match-slots.ts",
	"nextjs-pickball/lib/scoreboard/missing-player.ts",
	"nextjs-pickball/lib/scoreboard/storage.ts",
	"packages/pickball-core/src/api/history.ts",
	"packages/pickball-core/src/api/import.ts",
	"packages/pickball-core/src/api/players.ts",
	"packages/pickball-core/src/matchmaker/allocation.ts",
	"packages/pickball-core/src/matchmaker/labels.ts",
	"packages/pickball-core/src/matchmaker/rating.ts",
	"packages/pickball-core/src/matchmaker/round-types.ts",
	"packages/pickball-core/src/matchmaker/round.ts",
	"packages/pickball-core/src/matchmaker/transfer-types.ts",
];

describe("hardcodedHan 允許清單的最終狀態", () => {
	it("允許清單只剩永久項目且與最終清單完全相同", () => {
		expect(HARDCODED_HAN_ALLOWLIST.filter((item) => item.removeIn !== null)).toEqual([]);
		expect(HARDCODED_HAN_ALLOWLIST.filter((item) => item.path.endsWith("/"))).toEqual([]);
		expect(HARDCODED_HAN_ALLOWLIST.map((item) => item.path).sort()).toEqual([...FINAL_PATHS].sort());
	});
});
