import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import DrillsPage from "../drills/page";
import WarmupPage, { generateMetadata } from "./page";

const LOCALES = [
	["zh-TW", zh],
	["en", en],
] as const;

const MOVES = [
	"jog",
	"highKnees",
	"buttKicks",
	"straightKicks",
	"sideBends",
	"heelRaises",
	"sideLunges",
	"lunges",
	"armCircles",
	"wrists",
] as const;

describe("暖身頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("列出每個動作的名稱與做法、注意事項與來源", async () => {
		for (const [locale, { warmup: text }] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(await WarmupPage({ params: Promise.resolve({ locale }) }));
			expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(text.heading);
			expect(screen.getByText(text.caution)).not.toBeNull();
			expect(screen.getByText(text.source)).not.toBeNull();
			expect(
				Array.from(container.querySelectorAll("ol > li"), (item) => [
					item.querySelector("h3")?.textContent,
					item.querySelector("p")?.textContent,
				]),
			).toEqual(MOVES.map((move) => [text[move].name, text[move].text]));
			expect(container.querySelector('a[href^="https://pickleball.com/"]')).not.toBeNull();
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("頁面有自己的標題、描述與主要網址", async () => {
		for (const [locale, { warmup: text }, url] of [
			["zh-TW", zh, "https://nextjs-pickball.wedsatcoming.workers.dev/warmup"],
			["en", en, "https://nextjs-pickball.wedsatcoming.workers.dev/en/warmup"],
		] as const) {
			setTestLocale(locale);
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title).toBe(text.metaTitle);
			expect(metadata.description).toBe(text.metaDescription);
			expect(metadata.alternates?.canonical).toBe(url);
		}
	});

	it("練習菜單頁有前往這一頁的連結", async () => {
		for (const [locale, { warmup: text }] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(await DrillsPage({ params: Promise.resolve({ locale }) }));
			const links = container.querySelectorAll('a[href="/warmup"]');
			expect(links, locale).toHaveLength(1);
			expect(links[0].textContent, locale).toBe(text.entryLink);
			cleanup();
		}
	});
});
