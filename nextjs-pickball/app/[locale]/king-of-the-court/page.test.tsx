import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import RotationPage from "../rotation/page";
import KingOfTheCourtPage, { generateMetadata } from "./page";

const LOCALES = [
	["zh-TW", zh],
	["en", en],
] as const;

async function renderPage(locale: "zh-TW" | "en") {
	setTestLocale(locale);
	return render(await KingOfTheCourtPage({ params: Promise.resolve({ locale }) }));
}

describe("升降場玩法頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("依序說明步驟、換場地的方向與常見狀況", async () => {
		for (const [locale, { kingCourt: text }] of LOCALES) {
			const { container } = await renderPage(locale);

			expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(text.heading);
			expect(screen.getByText(text.intro)).not.toBeNull();
			expect(screen.getAllByRole("heading", { level: 2 }).map(({ textContent }) => textContent)).toEqual([
				text.stepsTitle,
				text.moveTitle,
				text.casesTitle,
			]);
			expect(Array.from(container.querySelectorAll("ol > li"), ({ textContent }) => textContent)).toEqual([
				text.stepOrder,
				text.stepStart,
				text.stepTime,
				text.stepMove,
				text.stepSplit,
				text.stepEnd,
			]);
			// 每面場都是兩個人來、兩個人走，換完仍是 4 個人
			const table = screen.getByRole("table", { name: text.moveTitle });
			expect(
				within(table)
					.getAllByRole("row")
					.map((row) => Array.from(row.children, ({ textContent }) => textContent)),
			).toEqual([
				[text.courtHeader, text.winnersHeader, text.losersHeader],
				[text.top, text.stay, text.down],
				[text.middle, text.up, text.down],
				[text.bottom, text.up, text.stay],
			]);
			expect(screen.getByText(text.moveNote)).not.toBeNull();
			expect(Array.from(container.querySelectorAll("dt, dd"), ({ textContent }) => textContent)).toEqual([
				text.extraName,
				text.extraText,
				text.fixedName,
				text.fixedText,
				text.stayName,
				text.stayText,
			]);
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("連到輪轉表與賽程表，輪轉表頁也連回來", async () => {
		for (const [locale, messages] of LOCALES) {
			const { container, unmount } = await renderPage(locale);
			expect(container.querySelector('a[href="/rotation"]')?.textContent).toContain(messages.kingCourt.rotationLink);
			expect(container.querySelector('a[href="/tournament"]')?.textContent).toContain(messages.rotation.tournamentLink);
			unmount();

			const rotation = render(await RotationPage({ params: Promise.resolve({ locale }) }));
			const links = rotation.container.querySelectorAll('a[href="/king-of-the-court"]');
			expect(links, locale).toHaveLength(1);
			expect(links[0].textContent, locale).toContain(messages.kingCourt.entryLink);
			expect(links[0].closest('[data-print="hide"]'), locale).not.toBeNull();
			cleanup();
		}
	});

	it("頁面有自己的標題、描述與主要網址", async () => {
		for (const [locale, title, url] of [
			[
				"zh-TW",
				"升降場怎麼打？King of the Court 玩法 | 匹克球指南",
				"https://nextjs-pickball.wedsatcoming.workers.dev/king-of-the-court",
			],
			[
				"en",
				"King of the Court: How to Run It for Pickleball | Pickleball Guide",
				"https://nextjs-pickball.wedsatcoming.workers.dev/en/king-of-the-court",
			],
		] as const) {
			setTestLocale(locale);
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title).toBe(title);
			expect(metadata.description).toBe((locale === "en" ? en : zh).kingCourt.metaDescription);
			expect(metadata.alternates?.canonical).toBe(url);
		}
	});
});
