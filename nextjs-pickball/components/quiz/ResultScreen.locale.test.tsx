import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ResultScreen } from "./ResultScreen";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";

function renderResult(correctCount: number) {
	return render(<ResultScreen correctCount={correctCount} total={10} onRestart={vi.fn()} />);
}

describe("ResultScreen 語系", () => {
	it("英文語系下結果頁的鼓勵文字、按鈕與答對題數標籤為英文且單複數正確", () => {
		setTestLocale("en");
		const cases: [number, string, string][] = [
			[9, en.quiz.result.encouragementHigh, "correct answers"],
			[6, en.quiz.result.encouragementMedium, "correct answers"],
			[1, en.quiz.result.encouragementLow, "correct answer"],
		];
		for (const [correctCount, encouragement, scoreLabel] of cases) {
			const { container, unmount } = renderResult(correctCount);
			expect(screen.getByText(encouragement, { exact: true }), `${correctCount} 題的鼓勵文字`).toBeTruthy();
			expect(screen.getByText(scoreLabel, { exact: true }), `${correctCount} 題的標籤`).toBeTruthy();
			expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
			expect(screen.getByRole("link", { name: "Back to the guide" })).toBeTruthy();
			expect(container.textContent).not.toMatch(CJK_PATTERN);
			unmount();
		}
	});

	// regression guard：中文 plural 只有 other，翻譯化之前標籤就是「答對題數」，這個 it 在實作前即綠
	it("中文語系下答對題數標籤不隨答對數改變", () => {
		for (const correctCount of [9, 6, 1]) {
			const { unmount } = renderResult(correctCount);
			expect(screen.getByText("答對題數", { exact: true }), `${correctCount} 題的標籤`).toBeTruthy();
			expect(screen.getByRole("button", { name: "再試一次" })).toBeTruthy();
			expect(screen.getByRole("link", { name: "回到指南" })).toBeTruthy();
			unmount();
		}
	});
});
