import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { RULEBOOK_URL } from "@/data/rulings";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import RulingsPage from "../rulings/page";
import RuleChangesPage, { generateMetadata } from "./page";

const LOCALES = [
	["zh-TW", zh],
	["en", en],
] as const;

/** 每組依序列出 [錨點, 翻譯檔的 key, 2027 年版條號] */
const GROUPS = [
	[
		"playTitle",
		[
			["slow-serve", "slowServe", "6.D, 22.B.10"],
			["no-score", "noScore", "6.G"],
			["wrong-position", "wrongPosition", "5.C.1"],
			["deadline", "deadline", "8.J, 9.B.2, 9.B.3.a"],
			["own-fault", "ownFault", "9.B.2"],
			["partner-paddle", "partnerPaddle", "12.A"],
			["blow-ball", "blowBall", "10.C.6"],
			["hidden-release", "hiddenRelease", "7.B.3.a"],
			["hinder", "hinder", "9.C"],
			["starting-server", "startingServer", "21.F.3, 24.A"],
		],
	],
	[
		"officiatedTitle",
		[
			["coaching", "coaching", "20.G"],
			["opponent-fault", "opponentFault", "9.B.3, 17.D.8"],
		],
	],
] as const;

describe("規則變更頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("每一條都並列去年與今年的規定，附條號", async () => {
		for (const [locale, messages] of LOCALES) {
			const text = messages.ruleChanges;
			setTestLocale(locale);
			const { container } = render(await RuleChangesPage({ params: Promise.resolve({ locale }) }));

			expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(text.heading);
			expect(screen.getByText(text.intro)).not.toBeNull();
			const sections = Array.from(container.querySelectorAll("section"));
			expect(sections).toHaveLength(GROUPS.length);
			for (const [index, [title, items]] of GROUPS.entries()) {
				expect(sections[index].querySelector("h2")?.textContent).toBe(text[title]);
				const articles = Array.from(sections[index].querySelectorAll("article"));
				expect(
					articles.map((article) => [
						article.id,
						article.querySelector("h3")?.textContent,
						Array.from(article.querySelectorAll("dt, dd"), (part) => part.textContent),
						within(article).getByText(/^(規則|Rule) /).textContent,
					]),
				).toEqual(
					items.map(([id, key, rule]) => [
						id,
						text[key].name,
						[text.before, text[key].before, text.after, text[key].after],
						messages.rulings.rule.replace("{rule}", rule),
					]),
				);
			}
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("連到官方規則書與常見爭議頁，爭議頁也連回來", async () => {
		for (const [locale, messages] of LOCALES) {
			setTestLocale(locale);
			const { container, unmount } = render(await RuleChangesPage({ params: Promise.resolve({ locale }) }));
			expect(container.querySelector(`a[href="${RULEBOOK_URL}"]`)?.getAttribute("rel")).toBe("noopener noreferrer");
			expect(container.querySelector('a[href="/rulings"]')?.textContent).toContain(messages.ruleChanges.rulingsLink);
			unmount();

			const rulings = render(await RulingsPage({ params: Promise.resolve({ locale }) }));
			const links = Array.from(rulings.container.querySelectorAll('a[href="/rule-changes"]'), (link) => link.textContent);
			expect(links, locale).toEqual([messages.ruleChanges.entryLink]);
			cleanup();
		}
	});

	it("頁面有自己的標題、描述與主要網址", async () => {
		for (const [locale, title, url] of [
			[
				"zh-TW",
				"2027 匹克球規則改了什麼？和 2026 年逐條對照 | 匹克球指南",
				"https://nextjs-pickball.wedsatcoming.workers.dev/rule-changes",
			],
			[
				"en",
				"2027 Pickleball Rule Changes, Side by Side with 2026 | Pickleball Guide",
				"https://nextjs-pickball.wedsatcoming.workers.dev/en/rule-changes",
			],
		] as const) {
			setTestLocale(locale);
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title).toBe(title);
			expect(metadata.description).toBe((locale === "en" ? en : zh).ruleChanges.metaDescription);
			expect(metadata.alternates?.canonical).toBe(url);
		}
	});
});
