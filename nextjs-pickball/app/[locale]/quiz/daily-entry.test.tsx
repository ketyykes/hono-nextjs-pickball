import { describe, it, expect, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { setTestLocale } from "@/tests/i18n-mock";
import QuizPage from "./page";

// 測驗本體以 dynamic({ ssr: false }) 載入，這裡只驗頁面自己輸出的結構；替身輸出一個元素供比對位置
vi.mock("./QuizClient", () => ({ QuizClient: () => <div data-testid="quiz-content" /> }));

function isBefore(first: Node, second: Node): boolean {
	return (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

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
			const intro = within(main).getByText(messages.quiz.intro);
			const quizContent = within(main).getByTestId("quiz-content");
			expect(isBefore(heading, intro), locale).toBe(true);
			expect(isBefore(intro, links[0]), locale).toBe(true);
			expect(isBefore(links[0], quizContent), locale).toBe(true);
			cleanup();
		}
	});
});
