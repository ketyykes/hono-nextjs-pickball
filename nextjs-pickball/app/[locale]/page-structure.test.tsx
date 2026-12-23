import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import en from "@/messages/en.json";
import type { Locale } from "@/i18n/routing";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import LiveBoardPage from "./live/page";
import LoginPage from "./login/page";
import HomePage from "./page";
import ScoreboardPage from "./scoreboard/page";
import TourPage from "./tour/page";

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push: vi.fn() }),
	usePathname: () => "/",
}));
vi.mock("@/components/scoreboard/Scoreboard", () => ({ Scoreboard: () => <div data-testid="page-body" /> }));
vi.mock("@/components/live-board/LiveBoardClient", () => ({
	LiveBoardClient: () => <div data-testid="page-body" />,
}));
// 登入表單在確認登入狀態前不輸出任何內容，標題不能放在表單裡
vi.mock("@/components/auth/LoginForm", () => ({ LoginForm: () => null }));

type LocalePage = (props: { params: Promise<{ locale: Locale }> }) => Promise<ReactElement>;

function renderScoreboardPage({ params }: { params: Promise<{ locale: Locale }> }): Promise<ReactElement> {
	return ScoreboardPage({ params, searchParams: Promise.resolve({}) });
}

/** 渲染頁面並回傳唯一的 main；數量不是一個時直接失敗 */
async function renderMain(page: LocalePage, locale: Locale = "zh-TW"): Promise<HTMLElement> {
	const { container } = render(await page({ params: Promise.resolve({ locale }) }));
	const mains = container.querySelectorAll("main");
	expect(mains).toHaveLength(1);
	return mains[0];
}

function onlyH1(main: HTMLElement): HTMLElement {
	const headings = main.ownerDocument.querySelectorAll("h1");
	expect(headings).toHaveLength(1);
	expect(main.contains(headings[0])).toBe(true);
	return headings[0];
}

function expectScreenReaderHeading(main: HTMLElement, text: string): void {
	const heading = onlyH1(main);
	expect(heading.textContent).toBe(text);
	expect(heading.className.split(" ")).toContain("sr-only");
}

describe("公開頁的 main 與 h1", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("首頁的內容放在 main 內且只有一個 h1", async () => {
		const main = await renderMain(HomePage);
		onlyH1(main);
		expect(main.querySelector("footer")).not.toBeNull();
	});

	it("計分板頁有 main 與僅供報讀器的 h1", async () => {
		const main = await renderMain(renderScoreboardPage);
		expect(main.querySelector('[data-testid="page-body"]')).not.toBeNull();
		expectScreenReaderHeading(main, "計分板");
	});

	it("登入頁有僅供報讀器的 h1", async () => {
		expectScreenReaderHeading(await renderMain(LoginPage), "登入");
	});

	it("互動體驗頁有僅供報讀器的 h1", async () => {
		const main = await renderMain(TourPage);
		expectScreenReaderHeading(main, "匹克球互動體驗");
		expect(onlyH1(main).nextElementSibling?.getAttribute("data-stage-id")).toBe("court-size");
	});

	it("即時看板頁的內容放在 main 內", async () => {
		const main = await renderMain(LiveBoardPage);
		expect(main.querySelector('[data-testid="page-body"]')).not.toBeNull();
	});

	it("英文語系的計分板、登入與互動體驗頁標題為英文", async () => {
		setTestLocale("en");
		const pages: [LocalePage, string][] = [
			[renderScoreboardPage, en.navbar.links.scoreboard],
			[LoginPage, en.account.signIn],
			[TourPage, "Interactive pickleball tour"],
		];
		for (const [page, title] of pages) {
			expectScreenReaderHeading(await renderMain(page, "en"), title);
			cleanup();
		}
	});
});
