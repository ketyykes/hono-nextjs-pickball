import { cleanup, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import PlayerTypeQuizPage, { generateMetadata } from "./page";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

describe("球友類型測驗頁", () => {
	it("測驗頁以 main 包住標題、說明、趣味說明與第一題", async () => {
		for (const [locale, messages] of [["zh-TW", zh], ["en", en]] as const) {
			setTestLocale(locale);
			const { container } = render(await PlayerTypeQuizPage({ params: Promise.resolve({ locale }) }));

			const mains = screen.getAllByRole("main");
			expect(mains, locale).toHaveLength(1);
			const main = within(mains[0]);
			const { typeQuiz } = messages;
			expect(main.getByRole("heading", { level: 1 }).textContent, locale).toBe(typeQuiz.heading);
			expect(main.getByText(typeQuiz.intro), locale).toBeTruthy();
			expect(main.getByText(typeQuiz.disclaimer), locale).toBeTruthy();
			expect(main.getByRole("heading", { level: 2 }).textContent, locale).toBe(typeQuiz.q1.prompt);
			expect(main.getAllByRole("button").map((button) => button.textContent), locale).toEqual([
				typeQuiz.q1.a,
				typeQuiz.q1.b,
				typeQuiz.q1.c,
			]);
			if (locale === "en") {
				expect(container.textContent).not.toMatch(CJK_PATTERN);
			}
			cleanup();
		}
	});

	it("測驗頁的標題、描述與主要網址依語系產生且開放索引", async () => {
		// 標題與網址寫死完整字串，翻譯或網址來源寫錯時才抓得到
		const expected = {
			"zh-TW": {
				title: "你是哪一型球友？ | 匹克球指南",
				description: zh.typeQuiz.metaDescription,
				canonical: "https://nextjs-pickball.wedsatcoming.workers.dev/quiz/type",
			},
			en: {
				title: "What's Your Pickleball Type? | Pickleball Guide",
				description: en.typeQuiz.metaDescription,
				canonical: "https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/type",
			},
		} as const;

		for (const locale of ["zh-TW", "en"] as const) {
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title, locale).toBe(expected[locale].title);
			expect(metadata.description, locale).toBe(expected[locale].description);
			expect(metadata.alternates, locale).toEqual({ canonical: expected[locale].canonical });
			expect("robots" in metadata, locale).toBe(false);
			expect("openGraph" in metadata, locale).toBe(false);
		}
	});
});
