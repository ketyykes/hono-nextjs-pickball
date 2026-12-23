import { cleanup, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { setTestLocale } from "@/tests/i18n-mock";
import QuizPage from "./page";

// 測驗本體以 dynamic({ ssr: false }) 載入，這裡只驗頁面自己輸出的結構；替身輸出一個元素供比對位置
vi.mock("./QuizClient", () => ({ QuizClient: () => <div data-testid="quiz-content" /> }));

function isBefore(first: Node, second: Node): boolean {
	return (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

describe("測驗頁的球友類型測驗入口", () => {
	it("測驗頁在每日挑戰連結之後提供前往球友類型測驗的連結", async () => {
		for (const [locale, messages] of [["zh-TW", zh], ["en", en]] as const) {
			setTestLocale(locale);
			render(await QuizPage({ params: Promise.resolve({ locale }) }));

			const main = within(screen.getByRole("main"));
			const links = main.getAllByRole("link");
			const typeLinks = links.filter((link) => link.getAttribute("href") === "/quiz/type");
			const dailyLinks = links.filter((link) => link.getAttribute("href") === "/quiz/daily");
			expect(typeLinks, locale).toHaveLength(1);
			expect(typeLinks[0].textContent, locale).toBe(messages.quiz.type.entryLink);
			expect(dailyLinks, locale).toHaveLength(1);
			expect(isBefore(dailyLinks[0], typeLinks[0]), locale).toBe(true);
			expect(isBefore(typeLinks[0], main.getByTestId("quiz-content")), locale).toBe(true);
			cleanup();
		}
	});
});
