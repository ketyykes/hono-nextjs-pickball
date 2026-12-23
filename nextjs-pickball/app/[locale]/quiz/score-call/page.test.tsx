import { describe, it, expect, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import ScoreCallPage, { generateMetadata } from "./page";

// 練習本體以 dynamic({ ssr: false }) 載入，這裡只驗頁面自己輸出的結構
vi.mock("./ScoreCallClient", () => ({ ScoreCallClient: () => null }));

describe("報分練習頁", () => {
	it("報分練習頁以 main 包住標題、玩法與計分方式說明", async () => {
		for (const [locale, messages] of [["zh-TW", zh], ["en", en]] as const) {
			setTestLocale(locale);
			render(await ScoreCallPage({ params: Promise.resolve({ locale }) }));

			const mains = screen.getAllByRole("main");
			expect(mains, locale).toHaveLength(1);
			const main = within(mains[0]);
			expect(main.getByRole("heading", { level: 1 }).textContent, locale).toBe(messages.quiz.scoreCall.heading);
			expect(main.getByText(messages.quiz.scoreCall.intro), locale).toBeDefined();
			expect(main.getByText(messages.quiz.scoreCall.recordNote), locale).toBeDefined();
			if (locale === "en") expect(mains[0].textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("報分練習頁的標題、描述與主要網址依語系產生且開放索引", async () => {
		// 期望值寫死完整字串，翻譯或網址來源寫錯時才抓得到
		const expected = {
			"zh-TW": {
				title: "報分練習 | 匹克球指南",
				description: zh.quiz.scoreCall.metaDescription,
				canonical: "https://nextjs-pickball.wedsatcoming.workers.dev/quiz/score-call",
			},
			en: {
				title: "Score-Calling Practice | Pickleball Guide",
				description: en.quiz.scoreCall.metaDescription,
				canonical: "https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/score-call",
			},
		} as const;

		for (const locale of ["zh-TW", "en"] as const) {
			const metadata = await generateMetadata({ params: Promise.resolve({ locale }) });
			expect(metadata.title, locale).toBe(expected[locale].title);
			expect(metadata.description, locale).toBe(expected[locale].description);
			expect(metadata.alternates, locale).toEqual({ canonical: expected[locale].canonical });
			expect("robots" in metadata, locale).toBe(false);
			expect("openGraph" in metadata, locale).toBe(false);
			if (locale === "en") {
				expect(`${metadata.title as string} ${metadata.description ?? ""}`).not.toMatch(CJK_PATTERN);
			}
		}
	});
});
