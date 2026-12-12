import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ResultScreen } from "./ResultScreen";
import zh from "@/messages/zh-TW.json";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";

describe("ResultScreen 只重考錯題", () => {
	it("提供重考動作時顯示只重考錯題按鈕，按下即呼叫；未提供時不顯示", () => {
		const withoutRetryWrong = render(<ResultScreen correctCount={7} total={10} onRestart={vi.fn()} />);
		const buttonsBefore = screen.getAllByRole("button");
		expect(buttonsBefore).toHaveLength(1);
		expect(buttonsBefore[0].textContent).toBe(zh.quiz.result.retry);
		expect(screen.getByRole("link", { name: zh.quiz.result.backToGuide })).toBeTruthy();
		withoutRetryWrong.unmount();

		const onRetryWrong = vi.fn();
		render(<ResultScreen correctCount={7} total={10} onRestart={vi.fn()} onRetryWrong={onRetryWrong} />);
		const buttonsAfter = screen.getAllByRole("button");
		expect(buttonsAfter).toHaveLength(2);
		expect(buttonsAfter[0].textContent).toBe(zh.quiz.result.retry);
		expect(buttonsAfter[1].textContent).toBe(zh.quiz.result.retryWrong);
		expect(screen.getByRole("link", { name: zh.quiz.result.backToGuide })).toBeTruthy();

		fireEvent.click(buttonsAfter[1]);
		expect(onRetryWrong).toHaveBeenCalledTimes(1);
	});

	it("英文語系下只重考錯題按鈕為英文", () => {
		setTestLocale("en");
		const { container } = render(
			<ResultScreen correctCount={7} total={10} onRestart={vi.fn()} onRetryWrong={vi.fn()} />,
		);
		// 先以文字清單比對：翻譯值缺漏時 name 為 undefined，getByRole 會退化成「任一按鈕」而誤判通過。
		expect(screen.getAllByRole("button").map((button) => button.textContent)).toContain(en.quiz.result.retryWrong);
		expect(screen.getByRole("button", { name: en.quiz.result.retryWrong })).toBeTruthy();
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});
});
