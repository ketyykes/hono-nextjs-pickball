// i18n/hardcoded-han-scoreboard.test.ts
//
// 固定計分板在允許清單中的收窄結果：元件已全部翻譯，lib 只剩三個永久的逐檔項目，
// 避免日後有人把目錄項目加回去，讓整個目錄重新永久免檢。
import { describe, it, expect } from "vitest";
import { HARDCODED_HAN_ALLOWLIST } from "./hardcoded-han-allowlist";

const COMPONENTS_PREFIX = "nextjs-pickball/components/scoreboard/";
const LIB_PREFIX = "nextjs-pickball/lib/scoreboard/";

const EXPECTED_LIB_PATHS = [
	"nextjs-pickball/lib/scoreboard/storage.ts",
	"nextjs-pickball/lib/scoreboard/match-slots.ts",
	"nextjs-pickball/lib/scoreboard/missing-player.ts",
];

// 與 hardcodedHan.test.ts 的 covers 同一語意：以 / 結尾為目錄前綴，否則為單一檔案；
// 因此 nextjs-pickball/ 之類的上層目錄項目也算涵蓋該目錄。
function coversPrefix(allowedPath: string, prefix: string): boolean {
	if (allowedPath.endsWith("/")) {
		return prefix.startsWith(allowedPath) || allowedPath.startsWith(prefix);
	}
	return allowedPath.startsWith(prefix);
}

describe("hardcodedHan 允許清單的計分板項目", () => {
	it("計分板的允許項目只剩 3 個逐檔永久項目且沒有待 i18n-scoreboard 移除的項目", () => {
		const componentItems = HARDCODED_HAN_ALLOWLIST.filter((item) =>
			coversPrefix(item.path, COMPONENTS_PREFIX),
		);
		const libItems = HARDCODED_HAN_ALLOWLIST.filter((item) =>
			coversPrefix(item.path, LIB_PREFIX),
		);

		expect(HARDCODED_HAN_ALLOWLIST.filter((item) => item.removeIn === "i18n-scoreboard")).toEqual(
			[],
		);
		expect(componentItems).toEqual([]);
		expect(libItems.map((item) => item.path).sort()).toEqual([...EXPECTED_LIB_PATHS].sort());
		expect(libItems.filter((item) => item.path.endsWith("/"))).toEqual([]);
		expect(libItems.filter((item) => item.removeIn !== null)).toEqual([]);
	});
});
