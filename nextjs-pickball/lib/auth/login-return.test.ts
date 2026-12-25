// lib/auth/login-return.test.ts
import { describe, expect, it } from "vitest";
import { matchmakerSectionTabs } from "@/lib/matchmaker/section-nav";
import { loginHref, loginReturnPath } from "./login-return";

const searchOf = (href: string) => new URL(href, "http://localhost").search;

describe("登入後回到原頁", () => {
	it("對戰分配頁的登入網址可還原成原頁", () => {
		const pages = matchmakerSectionTabs("/").map(({ href }) => href);
		expect(pages).toHaveLength(5);
		for (const page of pages) {
			expect(loginHref(page)).toBe(`/login?from=${page}`);
			expect(loginReturnPath(searchOf(loginHref(page)))).toBe(page);
			// Google 登入失敗時，後端會在網址後加上 error
			expect(loginReturnPath(`${searchOf(loginHref(page))}&error=access_denied`)).toBe(page);
		}
	});

	it("不在清單內的來源一律回首頁", () => {
		for (const pathname of ["/", "/quiz", "/scoreboard", "/login", "/matchmaker/unknown"]) {
			expect(loginHref(pathname), pathname).toBe("/login");
		}
		const rejected = [
			"",
			"?from=",
			"?from=https://example.com/matchmaker",
			"?from=//example.com",
			"?from=/%5Cexample.com",
			"?from=javascript:alert(1)",
			"?from=/en/matchmaker",
			"?from=/matchmaker/",
			"?from=/matchmaker?next=//example.com",
			"?from=/matchmaker/unknown",
			"?from=/quiz",
		];
		for (const search of rejected) expect(loginReturnPath(search), search).toBe("/");
	});
});
