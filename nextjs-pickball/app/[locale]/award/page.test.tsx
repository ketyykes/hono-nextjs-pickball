import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import TournamentPage from "../tournament/page";
import AwardPage, { generateMetadata } from "./page";

const LOCALES = [
	["zh-TW", zh, "https://nextjs-pickball.wedsatcoming.workers.dev/award"],
	["en", en, "https://nextjs-pickball.wedsatcoming.workers.dev/en/award"],
] as const;

describe("獎狀產生器頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("說明名字不會傳出去並顯示獎狀預覽", async () => {
		for (const [locale, { award: text }] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(await AwardPage({ params: Promise.resolve({ locale }) }));
			expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(text.heading);
			expect(screen.getByText(text.intro)).not.toBeNull();
			expect(screen.getByRole("region", { name: text.previewLabel })).not.toBeNull();
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("頁面有自己的標題、描述與主要網址", async () => {
		for (const [locale, { award: text }, url] of LOCALES) {
			setTestLocale(locale);
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title).toBe(text.metaTitle);
			expect(metadata.description).toBe(text.metaDescription);
			expect(metadata.alternates?.canonical).toBe(url);
		}
	});

	it("賽程表頁有前往這一頁的連結，列印時不顯示", async () => {
		for (const [locale, { award: text }] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(await TournamentPage({ params: Promise.resolve({ locale }) }));
			const links = container.querySelectorAll('a[href="/award"]');
			expect(links, locale).toHaveLength(1);
			expect(links[0].textContent, locale).toBe(text.entryLink);
			expect(links[0].closest('[data-print="hide"]'), locale).not.toBeNull();
			cleanup();
		}
	});
});
