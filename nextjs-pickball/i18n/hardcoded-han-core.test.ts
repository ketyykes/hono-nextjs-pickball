// i18n/hardcoded-han-core.test.ts
//
// 固定核心套件在允許清單中的收窄結果：核心保留中文訊息是定案，
// 所以只允許逐檔、永久的項目，避免整個核心目錄被永久免檢。
import { describe, it, expect } from "vitest";
import { HARDCODED_HAN_ALLOWLIST } from "./hardcoded-han-allowlist";

const CORE_SRC_PREFIX = "packages/pickball-core/src/";

const EXPECTED_CORE_PATHS = [
	"packages/pickball-core/src/api/import.ts",
	"packages/pickball-core/src/api/history.ts",
	"packages/pickball-core/src/api/players.ts",
	"packages/pickball-core/src/matchmaker/round-types.ts",
	"packages/pickball-core/src/matchmaker/allocation.ts",
	"packages/pickball-core/src/matchmaker/rating.ts",
	"packages/pickball-core/src/matchmaker/round.ts",
	"packages/pickball-core/src/matchmaker/transfer-types.ts",
	"packages/pickball-core/src/matchmaker/labels.ts",
];

describe("hardcodedHan 允許清單的核心套件項目", () => {
	it("核心套件的允許項目為 9 個逐檔永久項目且沒有待 core-error-codes 移除的項目", () => {
		// 涵蓋核心 src 的上層目錄項目也要納入，否則加上 packages/ 之類的項目會讓整個核心重新永久免檢
		const coreItems = HARDCODED_HAN_ALLOWLIST.filter(
			(item) => item.path.startsWith(CORE_SRC_PREFIX) || CORE_SRC_PREFIX.startsWith(item.path),
		);

		expect(coreItems.map((item) => item.path).sort()).toEqual([...EXPECTED_CORE_PATHS].sort());
		expect(coreItems.filter((item) => item.path.endsWith("/"))).toEqual([]);
		expect(coreItems.filter((item) => item.removeIn !== null)).toEqual([]);
		expect(HARDCODED_HAN_ALLOWLIST.filter((item) => item.removeIn === "core-error-codes")).toEqual(
			[],
		);
	});
});
