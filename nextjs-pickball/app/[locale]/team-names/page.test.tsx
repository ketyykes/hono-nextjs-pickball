import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import TeamDrawPage from "../tournament/draw/page";
import TeamNamesPage, { generateMetadata } from "./page";

const LOCALES = [
	["zh-TW", zh, "https://nextjs-pickball.wedsatcoming.workers.dev/team-names"],
	["en", en, "https://nextjs-pickball.wedsatcoming.workers.dev/en/team-names"],
] as const;
const GROUPS = [
	["fun", "funTitle"],
	["bold", "boldTitle"],
	["cute", "cuteTitle"],
	["pair", "pairTitle"],
] as const;

describe("隊名靈感頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("依四種風格列出 48 個不重複的隊名，抽到的也在清單內", async () => {
		for (const [locale, { teamNames: text }] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(await TeamNamesPage({ params: Promise.resolve({ locale }) }));
			expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(text.heading);
			const jumps = within(screen.getByRole("navigation", { name: text.jumpLabel })).getAllByRole("link");
			expect(jumps.map((link) => [link.getAttribute("href"), link.textContent])).toEqual(
				GROUPS.map(([id, title]) => [`#${id}`, text[title]]),
			);

			expect(Array.from(container.querySelectorAll("section[id]"), ({ id }) => id)).toEqual(GROUPS.map(([id]) => id));
			const names = GROUPS.flatMap(([id, title]) => {
				const section = container.querySelector(`section#${id}`)!;
				expect(section.querySelector("h2")?.textContent).toBe(text[title]);
				const listed = Array.from(section.querySelectorAll("li"), (item) => item.textContent);
				expect(listed).toEqual(Object.values(text[id]));
				return listed;
			});
			expect(names).toHaveLength(48);
			expect(new Set(names).size).toBe(48);

			fireEvent.click(screen.getByRole("button", { name: text.draw }));
			expect(names).toContain(screen.getByTestId("drawn-name").textContent);
			expect(container.querySelector('a[href="/tournament/draw"]')?.textContent).toBe(text.drawLink);
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("頁面有自己的標題、描述與主要網址", async () => {
		for (const [locale, { teamNames: text }, url] of LOCALES) {
			setTestLocale(locale);
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title).toBe(text.metaTitle);
			expect(metadata.description).toBe(text.metaDescription);
			expect(metadata.alternates?.canonical).toBe(url);
		}
	});

	it("隊伍抽籤頁有前往這一頁的連結", async () => {
		for (const [locale, { teamNames: text }] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(await TeamDrawPage({ params: Promise.resolve({ locale }) }));
			const links = container.querySelectorAll('a[href="/team-names"]');
			expect(links, locale).toHaveLength(1);
			expect(links[0].textContent, locale).toBe(text.entryLink);
			cleanup();
		}
	});
});
