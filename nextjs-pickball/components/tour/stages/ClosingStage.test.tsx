import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { ClosingStage } from "./ClosingStage";

const push = vi.fn();

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push }),
	usePathname: () => "/tour",
}));

// 把過場類型寫進 data 屬性，才驗得到 transitionTypes
vi.mock("next/link", () => ({
	default: ({
		transitionTypes,
		...props
	}: AnchorHTMLAttributes<HTMLAnchorElement> & { transitionTypes?: string[] }) => (
		<a {...props} data-transition={transitionTypes?.join(" ")} />
	),
}));

const zh = zhMessages.tour;
const en = enMessages.tour;

describe("互動體驗結尾", () => {
	afterEach(() => {
		resetTestLocale();
		push.mockClear();
	});

	it("結尾在返回按鈕之後提供測驗入口", () => {
		render(<ClosingStage />);

		const links = screen.getAllByRole("link");
		expect(links).toHaveLength(1);
		expect([links[0].textContent, links[0].getAttribute("href"), links[0].getAttribute("data-transition")]).toEqual(
			[zh.quizLink, "/quiz", "nav-forward"],
		);
		expect(links[0].previousElementSibling).toBe(screen.getByRole("button", { name: zh.backToGuide }));
	});

	it("測驗入口的外觀不隨系統深色模式改變", () => {
		render(<ClosingStage />);

		// globals.css 已讓 dark: 不跟隨系統；這裡另外守住入口本身不帶改變外框與底色的 dark: 樣式
		const darkStyles = Array.from(screen.getByRole("link").classList).filter((name) =>
			/^dark:(?:hover:)?(?:bg|border|text)-/.test(name),
		);
		expect(darkStyles).toEqual([]);
	});

	it("返回按鈕仍以返回過場回到首頁", () => {
		render(<ClosingStage />);

		fireEvent.click(screen.getByRole("button", { name: zh.backToGuide }));

		expect(push).toHaveBeenCalledTimes(1);
		expect(push).toHaveBeenCalledWith("/", { transitionTypes: ["nav-back"] });
	});

	it("英文語系的測驗入口為英文", () => {
		setTestLocale("en");
		render(<ClosingStage />);

		const [link] = screen.getAllByRole("link");
		expect(link.textContent).toBe(en.quizLink);
		expect(link.textContent).not.toMatch(CJK_PATTERN);
	});
});
