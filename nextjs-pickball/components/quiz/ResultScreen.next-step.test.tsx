import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { ResultScreen } from "./ResultScreen";

// 把過場類型寫進 data 屬性，才驗得到 transitionTypes
vi.mock("next/link", () => ({
	default: ({
		transitionTypes,
		...props
	}: AnchorHTMLAttributes<HTMLAnchorElement> & { transitionTypes?: string[] }) => (
		<a {...props} data-transition={transitionTypes?.join(" ")} />
	),
}));

const zh = zhMessages.quiz.result;
const en = enMessages.quiz.result;

describe("測驗結果頁的下一步入口", () => {
	afterEach(() => {
		resetTestLocale();
	});

	it("結果頁在回到指南之前提供開計分板入口", () => {
		const cases = [
			{ onRetryWrong: undefined, buttonCount: 1 },
			{ onRetryWrong: vi.fn(), buttonCount: 2 },
		];
		for (const { onRetryWrong, buttonCount } of cases) {
			const { unmount } = render(
				<ResultScreen correctCount={8} total={10} onRestart={vi.fn()} onRetryWrong={onRetryWrong} />,
			);

			const links = screen.getAllByRole("link");
			expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
				[zh.openScoreboard, "/scoreboard"],
				[zh.backToGuide, "/"],
			]);
			expect(links[0].getAttribute("data-transition")).toBe("nav-forward");
			expect(screen.getAllByRole("button")).toHaveLength(buttonCount);
			unmount();
		}
	});

	it("英文語系的開計分板入口為英文", () => {
		setTestLocale("en");
		render(<ResultScreen correctCount={8} total={10} onRestart={vi.fn()} />);

		const [first] = screen.getAllByRole("link");
		expect(first.textContent).toBe(en.openScoreboard);
		expect(first.textContent).not.toMatch(CJK_PATTERN);
	});
});
