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

describe("測驗頁的報分練習入口", () => {
	it("測驗頁在球友類型測驗連結之後提供前往報分練習的連結", async () => {
		for (const [locale, messages] of [["zh-TW", zh], ["en", en]] as const) {
			setTestLocale(locale);
			render(await QuizPage({ params: Promise.resolve({ locale }) }));

			const main = screen.getByRole("main");
			const linksTo = (href: string) =>
				within(main)
					.queryAllByRole("link")
					.filter((link) => link.getAttribute("href") === href);
			const drillLinks = linksTo("/quiz/score-call");
			expect(drillLinks, locale).toHaveLength(1);
			expect(drillLinks[0].textContent, locale).toBe(messages.quiz.scoreCall.entryLink);
			expect(isBefore(linksTo("/quiz/type")[0], drillLinks[0]), locale).toBe(true);
			expect(isBefore(drillLinks[0], within(main).getByTestId("quiz-content")), locale).toBe(true);
			cleanup();
		}
	});
});
