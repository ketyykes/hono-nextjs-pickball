import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import HomePage from "../page";
import FaqPage, { generateMetadata } from "./page";

const LOCALES = [
	["zh-TW", zh, "https://nextjs-pickball.wedsatcoming.workers.dev/faq"],
	["en", en, "https://nextjs-pickball.wedsatcoming.workers.dev/en/faq"],
] as const;

/** 每一類依序為 [錨點, 標題的 key, 各題的 [錨點兼 key, 詳細說明的路徑]] */
const GROUPS = [
	[
		"about",
		"aboutTitle",
		[
			["what", "/tour"],
			["name", null],
			["players", "/rotation"],
			["length", null],
			["difference", "/from-other-sports"],
		],
	],
	[
		"start",
		"startTitle",
		[
			["hard", "/open-play"],
			["gear", null],
			["shoes", null],
			["paddle", "/#starter"],
			["balls", null],
			["age", "/warmup"],
		],
	],
	[
		"rules",
		"rulesTitle",
		[
			["bounce", null],
			["kitchen", "/cheatsheet"],
			["score", "/quiz/score-call"],
			["line", "/rulings"],
		],
	],
] as const;

describe("新手常見問題頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("依分類列出每一題的問題、回答與詳細說明的連結", async () => {
		for (const [locale, { faq: text }] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(await FaqPage({ params: Promise.resolve({ locale }) }));
			expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(text.heading);
			expect(screen.getByText(text.intro)).not.toBeNull();
			const jumps = within(screen.getByRole("navigation", { name: text.jumpLabel })).getAllByRole("link");
			expect(jumps.map((link) => [link.getAttribute("href"), link.textContent])).toEqual(
				GROUPS.map(([id, title]) => [`#${id}`, text[title]]),
			);

			const sections = Array.from(container.querySelectorAll("section"));
			expect(sections.map(({ id }) => id)).toEqual(GROUPS.map(([id]) => id));
			for (const [index, [, title, questions]] of GROUPS.entries()) {
				expect(sections[index].querySelector("h2")?.textContent).toBe(text[title]);
				const articles = Array.from(sections[index].querySelectorAll("article"), (article) => {
					const [link, ...extraLinks] = article.querySelectorAll("a");
					// 每題最多一個連結
					expect(extraLinks).toEqual([]);
					return [
						article.id,
						article.querySelector("h3")?.textContent,
						article.querySelector("p")?.textContent,
						link?.getAttribute("href") ?? null,
						link?.textContent ?? null,
					];
				});
				expect(articles).toEqual(
					questions.map(([id, href]) => {
						const entry: { question: string; answer: string; more?: string } = text[id];
						return [id, entry.question, entry.answer, href, entry.more ?? null];
					}),
				);
			}
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("頁面有自己的標題、描述與主要網址", async () => {
		for (const [locale, { faq: text }, url] of LOCALES) {
			setTestLocale(locale);
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title).toBe(text.metaTitle);
			expect(metadata.description).toBe(text.metaDescription);
			expect(metadata.alternates?.canonical).toBe(url);
		}
	});

	it("首頁指南開頭有前往這一頁的連結，列印時不顯示", async () => {
		for (const [locale, { faq: text }] of LOCALES) {
			setTestLocale(locale);
			const { container } = render(await HomePage({ params: Promise.resolve({ locale }) }));
			const links = container.querySelectorAll('a[href="/faq"]');
			expect(links, locale).toHaveLength(1);
			expect(links[0].textContent, locale).toBe(text.entryLink);
			expect(links[0].closest('[data-print="hide"]'), locale).not.toBeNull();
			expect(links[0].nextElementSibling?.getAttribute("href"), locale).toBe("/cheatsheet");
			cleanup();
		}
	});
});
