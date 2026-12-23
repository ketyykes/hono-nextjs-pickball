import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import QuizDailyPage, { generateMetadata } from "./page";

// 挑戰本體以 dynamic({ ssr: false }) 載入，這裡只驗頁面自己輸出的結構
vi.mock("./DailyQuizClient", () => ({ DailyQuizClient: () => null }));

describe("每日挑戰頁", () => {
	it("每日挑戰頁以 main 包住標題、換題說明與紀錄保存說明", async () => {
		render(await QuizDailyPage({ params: Promise.resolve({ locale: "zh-TW" }) }));

		const mains = screen.getAllByRole("main");
		expect(mains).toHaveLength(1);
		const main = within(mains[0]);
		expect(main.getByRole("heading", { level: 1 }).textContent).toBe(zh.quiz.daily.heading);
		expect(main.getByText(zh.quiz.daily.intro)).toBeDefined();
		expect(main.getByText(zh.quiz.daily.recordNote)).toBeDefined();
	});

	it("每日挑戰頁的標題與描述依語系產生且開放索引", async () => {
		// 期望值寫死完整字串，翻譯或網址來源寫錯時才抓得到
		const expected = {
			"zh-TW": {
				title: "每日規則挑戰 | 匹克球指南",
				description: zh.quiz.daily.metaDescription,
				canonical: "https://nextjs-pickball.wedsatcoming.workers.dev/quiz/daily",
			},
			en: {
				title: "Daily Rules Challenge | Pickleball Guide",
				description: en.quiz.daily.metaDescription,
				canonical: "https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/daily",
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
