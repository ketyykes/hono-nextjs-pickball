import { describe, it, expect } from "vitest";
import { CLIENT_NAMESPACES } from "./client-namespaces";

describe("CLIENT_NAMESPACES（即時看板頁）", () => {
	it("live 範圍恰為 liveBoard，其他範圍不含 liveBoard", () => {
		// 看板頁不需要同步提示與核心錯誤訊息；多列會把無關翻譯序列化進頁面
		expect(CLIENT_NAMESPACES.live).toEqual(["liveBoard"]);

		for (const [scope, namespaces] of Object.entries(CLIENT_NAMESPACES)) {
			if (scope === "live") continue;
			expect(namespaces as readonly string[], `${scope} 範圍不應含 liveBoard`).not.toContain("liveBoard");
		}
	});
});
