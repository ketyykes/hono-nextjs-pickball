import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import { matchmakerSectionTabs } from "./section-nav";

describe("matchmakerSectionTabs 的翻譯 key", () => {
	it("matchmakerSectionTabs 回傳 matchmakerNav 的 key 且兩個翻譯檔皆有", () => {
		const tabs = matchmakerSectionTabs("/matchmaker");

		expect(tabs.map((tab) => tab.labelKey)).toEqual(["play", "players", "history", "data", "stats"]);
		for (const tab of tabs) {
			expect(Object.keys(zhTW.matchmakerNav.tabs), `zh-TW 缺 matchmakerNav.tabs.${tab.labelKey}`).toContain(
				tab.labelKey,
			);
			expect(Object.keys(en.matchmakerNav.tabs), `en 缺 matchmakerNav.tabs.${tab.labelKey}`).toContain(
				tab.labelKey,
			);
			expect("label" in tab, `${tab.href} 不應帶 label`).toBe(false);
		}
	});
});
