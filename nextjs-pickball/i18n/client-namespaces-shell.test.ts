import { describe, expect, it } from "vitest";
import { CLIENT_NAMESPACES } from "./client-namespaces";

describe("文件外殼的 client namespace", () => {
	it("shell 範圍恰為 navbar、account、localFallback 與 errorPage，其他範圍不含 errorPage", () => {
		const { shell, ...others } = CLIENT_NAMESPACES;
		expect(shell).toEqual(["navbar", "account", "localFallback", "errorPage"]);

		// 錯誤頁渲染在各頁自己的 provider 之外，登記在別的範圍沒有作用
		expect(Object.keys(others).length).toBeGreaterThan(0);
		for (const [scope, namespaces] of Object.entries(others)) {
			expect(namespaces as readonly string[], scope).not.toContain("errorPage");
		}
	});
});
