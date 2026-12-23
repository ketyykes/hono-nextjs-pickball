import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import RotationPage from "./page";

describe("雙打輪轉表頁的賽程表入口", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("輪轉表頁尾提供前往比賽賽程表的連結", async () => {
		for (const [locale, text] of [
			["zh-TW", zh.rotation],
			["en", en.rotation],
		] as const) {
			setTestLocale(locale);
			const { container } = render(await RotationPage({ params: Promise.resolve({ locale }) }));
			const links = container.querySelectorAll('a[href="/tournament"]');
			expect(links, locale).toHaveLength(1);
			expect(links[0].textContent, locale).toBe(text.tournamentLink);
			// 列印輪轉表時不印出頁尾
			expect(links[0].closest('[data-print="hide"]'), locale).not.toBeNull();
			cleanup();
		}
	});
});
