import { describe, it, expect } from "vitest";
import { CLIENT_NAMESPACES } from "./client-namespaces";

describe("CLIENT_NAMESPACES", () => {
	it("matchmaker 範圍含 sync、errors 與對戰分配各頁的 namespace，其他範圍不含 errors", () => {
		expect(CLIENT_NAMESPACES.matchmaker).toEqual([
			"sync",
			"errors",
			"matchmakerNav",
			"matchmakerLabels",
			"matchStage",
			"roundStore",
			"players",
			"matchmakerHistory",
			"matchmakerStats",
			"matchmakerData",
			"matchmakerExport",
			"ui",
		]);

		// 巢狀 provider 整包取代上層，errors 多列會序列化進不需要的頁面
		const otherScopes = Object.entries(CLIENT_NAMESPACES).filter(([scope]) => scope !== "matchmaker");
		expect(otherScopes.length).toBeGreaterThan(0);
		for (const [scope, namespaces] of otherScopes) {
			const list: readonly string[] = namespaces;
			expect(list, `${scope} 範圍不應含 errors`).not.toContain("errors");
		}
	});
});
