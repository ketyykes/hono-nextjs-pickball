import { describe, it, expect, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { setTestLocale } from "@/tests/i18n-mock";
import QuizPage from "./page";

// 測驗本體以 dynamic({ ssr: false }) 載入，這裡只驗頁面自己輸出的結構
vi.mock("./QuizClient", () => ({ QuizClient: () => null }));

describe("測驗頁的每日挑戰入口", () => {
	it("測驗頁在標題說明之後提供前往每日挑戰的連結", async () => {
		for (const [locale, messages] of [["zh-TW", zh], ["en", en]] as const) {
			setTestLocale(locale);
			render(await QuizPage({ params: Promise.resolve({ locale }) }));

			const main = screen.getByRole("main");
			const links = within(main)
				.queryAllByRole("link")
				.filter((link) => link.getAttribute("href") === "/quiz/daily");
			expect(links, locale).toHaveLength(1);
			expect(links[0].textContent, locale).toBe(messages.quiz.daily.entryLink);
			const heading = within(main).getByRole("heading", { level: 1 });
			expect(heading.compareDocumentPosition(links[0]) & Node.DOCUMENT_POSITION_FOLLOWING, locale).toBeTruthy();
			cleanup();
		}
	});
});
