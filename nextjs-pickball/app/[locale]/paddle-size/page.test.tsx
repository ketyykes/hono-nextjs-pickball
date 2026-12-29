import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SpecsSection } from "@/components/guide/SpecsSection";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import PaddleSizePage, { generateMetadata } from "./page";

const LOCALES = [
	["zh-TW", zh, "https://nextjs-pickball.wedsatcoming.workers.dev/paddle-size"],
	["en", en, "https://nextjs-pickball.wedsatcoming.workers.dev/en/paddle-size"],
] as const;

describe("握把與重量換算頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("有量法、對照表與前往指南規格段落的連結", async () => {
		for (const [locale, { paddleSize: text }] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(await PaddleSizePage({ params: Promise.resolve({ locale }) }));
			expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(text.heading);
			expect(screen.getByText(text.gripHow)).not.toBeNull();
			expect(screen.getByText(text.heightNote)).not.toBeNull();
			const rows = within(screen.getByRole("table", { name: text.gripTable }))
				.getAllByRole("row")
				.map((row) => Array.from(row.children, (cell) => cell.textContent));
			expect(rows).toEqual([
				[text.sizeHeader, text.handHeader, text.heightHeader],
				...(locale === "en"
					? [
							["4 in", "Under 10.8 cm", text.heightSmall],
							["4.25 in", "10.8 to 11.3 cm", text.heightMedium],
							["4.5 in", "11.4 cm or more", text.heightLarge],
						]
					: [
							["4 吋", "不到 10.8 公分", text.heightSmall],
							["4.25 吋", "10.8 到 11.3 公分", text.heightMedium],
							["4.5 吋", "11.4 公分以上", text.heightLarge],
						]),
			]);
			expect(screen.getByRole("link", { name: text.specsLink }).getAttribute("href")).toBe("/#specs");
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("頁面有自己的標題、描述與主要網址", async () => {
		for (const [locale, { paddleSize: text }, url] of LOCALES) {
			setTestLocale(locale);
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title).toBe(text.metaTitle);
			expect(metadata.description).toBe(text.metaDescription);
			expect(metadata.alternates?.canonical).toBe(url);
		}
	});

	it("首頁規格段落有前往這一頁的連結，列印時不顯示", () => {
		for (const [locale, { paddleSize: text }] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(<SpecsSection />);
			const links = container.querySelectorAll('a[href="/paddle-size"]');
			expect(links, locale).toHaveLength(1);
			expect(links[0].textContent, locale).toBe(text.entryLink);
			expect(links[0].closest('[data-print="hide"]'), locale).not.toBeNull();
			cleanup();
		}
	});
});
