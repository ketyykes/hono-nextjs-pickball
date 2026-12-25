import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { Conclusion } from "./Conclusion";

// 把過場類型寫進 data 屬性，才驗得到 transitionTypes
vi.mock("next/link", () => ({
	default: ({
		transitionTypes,
		...props
	}: AnchorHTMLAttributes<HTMLAnchorElement> & { transitionTypes?: string[] }) => (
		<a {...props} data-transition={transitionTypes?.join(" ")} />
	),
}));

const zh = zhMessages.guide.conclusion;
const en = enMessages.guide.conclusion;

describe("首頁結語的下一步入口", () => {
	afterEach(() => {
		resetTestLocale();
	});

	it("結語在三張卡之後依序提供測驗、計分板、對戰分配與工具總覽的入口", () => {
		render(<Conclusion />);

		const links = screen.getAllByRole("link");
		expect(
			links.map((link) => [link.textContent, link.getAttribute("href"), link.getAttribute("data-transition")]),
		).toEqual([
			[zh.quizLink, "/quiz", "nav-forward"],
			[zh.scoreboardLink, "/scoreboard", "nav-forward"],
			[zh.matchmakerLink, "/matchmaker", "nav-forward"],
			["看全部工具", "/tools", "nav-forward"],
		]);
		const lastCardTitle = screen.getByText(zh.kitchenTitle, { exact: true });
		expect(lastCardTitle.compareDocumentPosition(links[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
	});

	it("英文語系的結語入口為英文", () => {
		setTestLocale("en");
		render(<Conclusion />);

		const texts = screen.getAllByRole("link").map((link) => link.textContent);
		expect(texts).toEqual([en.quizLink, en.scoreboardLink, en.matchmakerLink, "See all tools"]);
		for (const text of texts) {
			expect(text).not.toMatch(CJK_PATTERN);
		}
	});
});
