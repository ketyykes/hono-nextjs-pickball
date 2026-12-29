import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import RulingsPage, { generateMetadata } from "./page";

const RULEBOOK_URL = "https://usapickleball.org/wp-content/uploads/usa-pickleball-official-rulebook-2027.pdf";

/** 每組依序列出 [錨點, 中文答案, 條號]；答案與條號對照過規則書原文，改動前要重新核對 */
const GROUPS = [
	[
		["line-unclear", "算界內。", "8.D, 8.E, 8.F"],
		["who-calls", "球落在哪一邊，就由那一邊的人喊。", "8.A"],
		["partners-disagree", "算界內。", "8.I"],
		["ask-opponent", "可以。對手說得明確，就照對手的判定。", "8.J"],
		["out-in-air", "不算，繼續打。", "8.G.1, 8.G.3, 8.G.4"],
	],
	[
		["paddle-hand", "發球以外，打到手掌、手背或手指就繼續打。", "7.E.4, 7.E.5, 10.C.3"],
		["double-hit", "同一個人、同一方向的連續動作，就算數。", "10.D"],
		["around-post", "算數，只要落在對方場內。", "13.C, 13.D, 13.E"],
	],
	[
		["kitchen-dispute", "重打這一球。", "9.B.3"],
		["stray-ball", "影響到打球，而且在球還在進行時喊停，就重打。", "9.C"],
		["cracked-ball", "先打完。大家都同意裂開影響了這一球，才重打。", "10.G"],
		["no-score-call", "不算。對方回發球前，任何球員都可以喊停，報分後重打。", "6.C.1, 6.G"],
		["let-serve", "不用，落在正確的發球區就繼續打。", "7.E"],
	],
] as const;

type ItemKey = {
	[Key in keyof typeof zh.rulings]: (typeof zh.rulings)[Key] extends { question: string } ? Key : never;
}[keyof typeof zh.rulings];

function itemKey(id: string): ItemKey {
	return id.replace(/-(\w)/g, (_match, letter: string) => letter.toUpperCase()) as ItemKey;
}

describe("常見爭議頁", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("依分類列出每條爭議的答案、理由與規則條號", async () => {
		for (const [locale, text] of [
			["zh-TW", zh.rulings],
			["en", en.rulings],
		] as const) {
			setTestLocale(locale);
			const { container } = render(await RulingsPage({ params: Promise.resolve({ locale }) }));

			expect(screen.getAllByRole("heading", { level: 1 }).map((heading) => heading.textContent)).toEqual([text.heading]);
			expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
				text.linesTitle,
				text.contactTitle,
				text.replayTitle,
			]);
			expect(screen.getByText(text.intro)).not.toBeNull();
			// 測試環境計算名稱時會在 span 前補空白，兩邊都去掉空白再比
			const rulebookName = text.rulebookLink.replace(/<\/?srOnly>|\s/g, "");
			const rulebookLink = screen.getByRole("link", { name: (name) => name.replace(/\s/g, "") === rulebookName });
			expect(rulebookLink.getAttribute("href")).toBe(RULEBOOK_URL);

			const sections = Array.from(container.querySelectorAll("section"));
			expect(sections.map((section) => Array.from(section.querySelectorAll("article"), ({ id }) => id))).toEqual(
				GROUPS.map((group) => group.map(([id]) => id)),
			);
			// 頁首的分類連結依序指向三個區塊
			const jumps = within(screen.getByRole("navigation", { name: text.jumpLabel })).getAllByRole("link");
			expect(jumps.map((link) => link.getAttribute("href"))).toEqual(sections.map(({ id }) => `#${id}`));

			for (const [id, zhAnswer, rule] of GROUPS.flat()) {
				const article = container.querySelector<HTMLElement>(`article[id="${id}"]`)!;
				const { question, answer, reason } = text[itemKey(id)];
				expect(within(article).getByRole("heading", { level: 3 }).textContent, id).toBe(question);
				if (locale === "zh-TW") expect(answer, id).toBe(zhAnswer);
				const ruleText = text.rule.replace("{rule}", rule);
				// 狀態列沒有訊息時是空的，不列入
				const lines = Array.from(article.querySelectorAll("p"), (line) => line.textContent).filter(Boolean);
				expect(lines, id).toEqual([answer, reason, ruleText]);
				expect(
					within(article).getByRole("button", { name: text.shareLabel.replace("{question}", question) }),
					id,
				).not.toBeNull();
			}
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("頁面有自己的標題、描述與主要網址", async () => {
		for (const [locale, title, description, url] of [
			[
				"zh-TW",
				"這球怎麼判？匹克球常見爭議 | 匹克球指南",
				zh.rulings.metaDescription,
				"https://nextjs-pickball.wedsatcoming.workers.dev/rulings",
			],
			[
				"en",
				"How to Call It: Common Pickleball Disputes | Pickleball Guide",
				en.rulings.metaDescription,
				"https://nextjs-pickball.wedsatcoming.workers.dev/en/rulings",
			],
		] as const) {
			setTestLocale(locale);
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title).toBe(title);
			expect(metadata.description).toBe(description);
			expect(metadata.alternates?.canonical).toBe(url);
		}
	});
});
