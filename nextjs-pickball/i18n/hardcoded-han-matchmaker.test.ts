// i18n/hardcoded-han-matchmaker.test.ts
//
// 固定對戰頁與參賽者頁在允許清單中的收窄結果：這些檔案已全部翻譯，不得再被任何項目涵蓋；
// matchmaker 的兩個目錄項目已拆成逐檔項目，避免日後有人把目錄項目加回去，讓整個目錄重新免檢。
import { describe, it, expect } from "vitest";
import { HARDCODED_HAN_ALLOWLIST } from "./hardcoded-han-allowlist";

const TRANSLATED_PATHS = [
	"nextjs-pickball/app/[locale]/matchmaker/page.tsx",
	"nextjs-pickball/app/[locale]/matchmaker/players/page.tsx",
	"nextjs-pickball/hooks/useRoundStore.ts",
	"nextjs-pickball/hooks/useRemoteRoundStore.ts",
	"nextjs-pickball/lib/matchmaker/section-nav.ts",
	...[
		"MatchStage",
		"CourtCard",
		"RoundControls",
		"RoundTimerBanner",
		"RestingPanel",
		"ScoreEntry",
		"MatchmakerTabs",
		"EmptyStage",
		"EmptyMatches",
		"EmptyRoster",
		"PlayerForm",
		"PlayerList",
		"PlayerCard",
		"PlayerTile",
		"ResetRosterDialog",
	].map((name) => `nextjs-pickball/components/matchmaker/${name}.tsx`),
];

const PERMANENT_LIB_PATHS = [
	"nextjs-pickball/lib/matchmaker/round-storage.ts",
	"nextjs-pickball/lib/matchmaker/storage.ts",
];

// 與 hardcodedHan.test.ts 的 covers 同一語意：以 / 結尾為目錄前綴，否則為同路徑的單一檔案
function covers(allowedPath: string, filePath: string): boolean {
	if (allowedPath.endsWith("/")) {
		return filePath.startsWith(allowedPath);
	}
	return allowedPath === filePath;
}

describe("hardcodedHan 允許清單的對戰分配項目", () => {
	it("允許清單沒有涵蓋對戰頁與參賽者頁範圍的檔案", () => {
		expect(TRANSLATED_PATHS).toHaveLength(20);

		const violations: string[] = [];
		for (const filePath of TRANSLATED_PATHS) {
			for (const item of HARDCODED_HAN_ALLOWLIST) {
				if (covers(item.path, filePath)) {
					violations.push(`${filePath} 被允許項目 ${item.path} 涵蓋`);
				}
			}
		}

		expect(violations).toEqual([]);
	});

	it("matchmaker 目錄項目已收窄、round-storage 與 storage 為永久逐檔項目且 scoreboard-binding 不在清單內", () => {
		const directoryItems = HARDCODED_HAN_ALLOWLIST.filter(
			(item) =>
				item.path === "nextjs-pickball/components/matchmaker/" ||
				item.path === "nextjs-pickball/lib/matchmaker/",
		);
		expect(directoryItems).toEqual([]);

		for (const path of PERMANENT_LIB_PATHS) {
			const items = HARDCODED_HAN_ALLOWLIST.filter((item) => item.path === path);
			expect(items, `${path} 應恰有一個允許項目`).toHaveLength(1);
			expect(items[0].removeIn, `${path} 應為永久項目`).toBeNull();
		}

		const scoreboardBindingItems = HARDCODED_HAN_ALLOWLIST.filter(
			(item) => item.path === "nextjs-pickball/lib/matchmaker/scoreboard-binding.ts",
		);
		expect(scoreboardBindingItems).toEqual([]);
	});
});
