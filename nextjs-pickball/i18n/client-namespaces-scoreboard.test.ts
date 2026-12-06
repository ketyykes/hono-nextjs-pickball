import { describe, it, expect } from "vitest";
import { CLIENT_NAMESPACES } from "./client-namespaces";

describe("CLIENT_NAMESPACES 的計分板範圍", () => {
	it("scoreboard 範圍恰為 sync、scoreboard、recording 與 ui，其他範圍不含 scoreboard 與 recording", () => {
		expect(CLIENT_NAMESPACES.scoreboard).toEqual(["sync", "scoreboard", "recording", "ui"]);

		// 巢狀 provider 整包取代上層，這兩個 namespace 多列會序列化進不需要的頁面；走訪實際登記的範圍，日後新增範圍自動納入
		const otherScopes = Object.entries(CLIENT_NAMESPACES).filter(([scope]) => scope !== "scoreboard");
		expect(otherScopes.length).toBeGreaterThan(0);
		for (const [scope, namespaces] of otherScopes) {
			const list: readonly string[] = namespaces;
			expect(list, `${scope} 範圍不應含 scoreboard`).not.toContain("scoreboard");
			expect(list, `${scope} 範圍不應含 recording`).not.toContain("recording");
		}
	});
});
