// i18n/hardcoded-han-matchmaker-data.test.ts
//
// 固定對戰分配區段在允許清單中的最終收窄結果：待移除項目已清空，只剩有理由的逐檔永久項目；
// 不列舉其他棒的永久項目，讓它們日後增減不影響本檔。
import { describe, it, expect } from "vitest";
import { HARDCODED_HAN_ALLOWLIST } from "./hardcoded-han-allowlist";

const MATCHMAKER_PREFIXES = [
	"nextjs-pickball/components/matchmaker/",
	"nextjs-pickball/lib/matchmaker/",
	"nextjs-pickball/app/[locale]/matchmaker/",
];

const CSV_VOCABULARY_PATH = "nextjs-pickball/lib/matchmaker/csv-vocabulary.zh-TW.ts";

// 項目落在前綴之內，或是前綴的上層目錄（涵蓋整個前綴）
function touchesMatchmaker(allowedPath: string): boolean {
	return MATCHMAKER_PREFIXES.some(
		(prefix) =>
			allowedPath.startsWith(prefix) || (allowedPath.endsWith("/") && prefix.startsWith(allowedPath)),
	);
}

describe("hardcodedHan 允許清單的對戰分配資料項目", () => {
	it("對戰分配區段沒有待本棒移除的允許項目且 CSV 中文詞彙為永久逐檔項目", () => {
		const pending = HARDCODED_HAN_ALLOWLIST.filter(
			(item) => item.removeIn === "i18n-matchmaker-data",
		);
		expect(pending).toEqual([]);

		const matchmakerItems = HARDCODED_HAN_ALLOWLIST.filter((item) =>
			touchesMatchmaker(item.path),
		);
		for (const item of matchmakerItems) {
			expect(item.path.endsWith("/"), `${item.path} 不得為目錄項目`).toBe(false);
			expect(item.removeIn, `${item.path} 應為永久項目`).toBeNull();
		}

		const csvItem = matchmakerItems.find((item) => item.path === CSV_VOCABULARY_PATH);
		expect(csvItem, "應有 CSV 中文詞彙的永久項目").toBeDefined();
		expect(csvItem?.reason.trim()).not.toBe("");
	});
});
