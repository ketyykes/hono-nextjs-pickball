import { describe, it, expect } from "vitest";
import { CLIENT_NAMESPACES } from "./client-namespaces";

describe("CLIENT_NAMESPACES（首頁與互動體驗頁）", () => {
	it("guide namespace 不登記在任何範圍", () => {
		// guide 是 server 專用的長篇散文，登記後會整份序列化進頁面 HTML
		for (const [scope, namespaces] of Object.entries(CLIENT_NAMESPACES)) {
			const list: readonly string[] = namespaces;
			expect(list, `${scope} 範圍不應含 guide`).not.toContain("guide");
		}
	});

	it("首頁範圍恰為 home、互動體驗範圍恰為 tour，兩者都不含 guide", () => {
		const scopes: Record<string, readonly string[] | undefined> = CLIENT_NAMESPACES;
		expect(scopes.home).toEqual(["home"]);
		expect(scopes.tour).toEqual(["tour"]);
		expect(scopes.home).not.toContain("guide");
		expect(scopes.tour).not.toContain("guide");
	});
});
