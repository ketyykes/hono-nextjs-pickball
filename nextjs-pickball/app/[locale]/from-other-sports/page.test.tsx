import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CourtSection } from "@/components/guide/CourtSection";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import FromOtherSportsPage, { generateMetadata } from "./page";

const LOCALES = [
	["zh-TW", zh],
	["en", en],
] as const;

/** 每種球依序為 [錨點, key, 列出的規則, 要改的習慣] */
const SPORTS = [
	[
		"badminton",
		"badminton",
		["serve", "bounce", "kitchen", "net", "scoring"],
		["bounce", "wrist", "lob", "serve"],
	],
	[
		"tennis",
		"tennis",
		["serve", "bounce", "kitchen", "net", "scoring"],
		["serve", "swing", "position", "kitchen", "power"],
	],
	[
		"table-tennis",
		"tableTennis",
		["serve", "bounce", "net", "scoring", "doubles"],
		["volley", "outBall", "overhead", "move"],
	],
] as const;

type Dictionary = Record<string, string>;

const capitalize = (word: string) => word[0].toUpperCase() + word.slice(1);

async function renderPage(locale: "zh-TW" | "en") {
	setTestLocale(locale);
	return render(await FromOtherSportsPage({ params: Promise.resolve({ locale }) }));
}

describe("從其他球類轉打匹克球頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("三種球各有規則差異表、用得上的底子與要改的習慣", async () => {
		for (const [locale, { racketSwitch: text }] of LOCALES) {
			const { container } = await renderPage(locale);

			expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(text.heading);
			expect(screen.getByText(text.intro)).not.toBeNull();
			const jumps = within(screen.getByRole("navigation", { name: text.jumpLabel })).getAllByRole("link");
			expect(jumps.map((link) => [link.getAttribute("href"), link.textContent])).toEqual(
				SPORTS.map(([id, key]) => [`#${id}`, text[key].name]),
			);

			const sections = Array.from(container.querySelectorAll("section"));
			expect(sections.map(({ id }) => id)).toEqual(SPORTS.map(([id]) => id));
			for (const [index, [, key, rules, habits]] of SPORTS.entries()) {
				const section = within(sections[index]);
				const sport: Dictionary = text[key];
				expect(section.getByRole("heading", { level: 2 }).textContent).toBe(sport.name);

				const table = section.getByRole("table", { name: text.rulesCaption.replace("{sport}", sport.name) });
				const rows = within(table)
					.getAllByRole("row")
					.map((row) => Array.from(row.children, (cell) => cell.textContent));
				expect(rows).toEqual([
					[text.ruleHeader, sport.name, text.pickleball],
					...rules.map((rule) => [
						text.rules[rule],
						sport[`rule${capitalize(rule)}`],
						(text.ours as Dictionary)[rule],
					]),
				]);

				expect(section.getAllByRole("heading", { level: 3 }).map(({ textContent }) => textContent)).toEqual([
					text.keepTitle,
					text.changeTitle,
				]);
				expect(section.getByText(sport.keep)).not.toBeNull();
				expect(
					Array.from(sections[index].querySelectorAll("dl > div"), (entry) => [
						entry.querySelector("dt")?.textContent,
						entry.querySelector("dd")?.textContent,
					]),
				).toEqual(habits.map((habit) => [sport[`${habit}Name`], sport[`${habit}Text`]]));
			}
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("頁尾連到第一次去臨打、速查表與練習菜單", async () => {
		for (const [locale, { openPlay, cheatsheet, drills }] of LOCALES) {
			const { container } = await renderPage(locale);
			const links = Array.from(container.querySelectorAll('a[href^="/"]'));
			expect(links.map((link) => [link.getAttribute("href"), link.textContent])).toEqual([
				["/open-play", openPlay.entryLink],
				["/cheatsheet", cheatsheet.entryLink],
				["/drills", drills.entryLink],
			]);
			cleanup();
		}
	});

	it("頁面有自己的標題、描述與主要網址", async () => {
		for (const [locale, title, description, url] of [
			[
				"zh-TW",
				"羽球、網球、桌球轉打匹克球：規則差異與要改的習慣 | 匹克球指南",
				zh.racketSwitch.metaDescription,
				"https://nextjs-pickball.wedsatcoming.workers.dev/from-other-sports",
			],
			[
				"en",
				"From Badminton, Tennis, or Table Tennis to Pickleball | Pickleball Guide",
				en.racketSwitch.metaDescription,
				"https://nextjs-pickball.wedsatcoming.workers.dev/en/from-other-sports",
			],
		] as const) {
			setTestLocale(locale);
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title).toBe(title);
			expect(metadata.description).toBe(description);
			expect(metadata.alternates?.canonical).toBe(url);
		}
	});

	it("首頁場地段落有前往這一頁的連結，列印時不顯示", () => {
		for (const [locale, { racketSwitch: text }] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(<CourtSection />);
			const links = container.querySelectorAll('a[href="/from-other-sports"]');
			expect(links, locale).toHaveLength(1);
			expect(links[0].textContent, locale).toBe(text.entryLink);
			expect(links[0].closest('[data-print="hide"]'), locale).not.toBeNull();
			cleanup();
		}
	});
});
