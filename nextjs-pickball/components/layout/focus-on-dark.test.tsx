import { afterEach, describe, expect, it, vi } from "vitest";
import { render, within } from "@testing-library/react";

vi.mock("@/hooks/useScrolledPast", () => ({
	useScrolledPast: vi.fn(() => false),
}));

vi.mock("@/hooks/useScrollSpy", () => ({
	useScrollSpy: vi.fn(() => null),
}));

// AccountEntry 讀 session store，happy-dom 下會真的 fetch；以 loading 隔離
vi.mock("@/hooks/useSession", () => ({
	useSession: () => ({ status: "loading", refresh: async () => {} }),
}));

vi.mock("next/navigation", () => ({
	usePathname: vi.fn(() => "/"),
	useRouter: vi.fn(() => ({ push: vi.fn() })),
}));

import { Conclusion } from "@/components/guide/Conclusion";
import { Hero } from "@/components/guide/Hero";
import { TocBar } from "@/components/guide/TocBar";
import { SiteNavbar } from "@/components/layout/SiteNavbar";
import { TourShell } from "@/components/tour/TourShell";
import { tocItems } from "@/data/guide/tocItems";
import { useScrolledPast } from "@/hooks/useScrolledPast";
import zh from "@/messages/zh-TW.json";
import { setupIntersectionObserverMock } from "@/tests/helpers/intersectionObserver";

const FOCUS_ON_DARK = "focus-on-dark";

function find(container: HTMLElement, selector: string): Element {
	const element = container.querySelector(selector);
	if (!element) throw new Error(`找不到 ${selector}`);
	return element;
}

describe("深色底區塊的焦點框", () => {
	afterEach(() => {
		vi.resetAllMocks();
		vi.unstubAllGlobals();
	});

	it("首屏、結語與互動體驗使用白色焦點框", () => {
		setupIntersectionObserverMock();
		const hero = render(<Hero />);
		const conclusion = render(<Conclusion />);
		const tour = render(<TourShell>{null}</TourShell>);

		expect(find(hero.container, "section").classList).toContain(FOCUS_ON_DARK);
		expect(find(conclusion.container, "section").classList).toContain(FOCUS_ON_DARK);
		expect(find(tour.container, "main").classList).toContain(FOCUS_ON_DARK);
		// 「跳過」在 main 之外，要自己帶
		expect(within(tour.container).getByRole("button", { name: zh.tour.skip }).classList).toContain(
			FOCUS_ON_DARK,
		);
	});

	it("導覽列與目錄列只在首屏範圍內使用白色焦點框", () => {
		for (const pastHero of [false, true]) {
			vi.mocked(useScrolledPast).mockReturnValue(pastHero);
			const navbar = render(<SiteNavbar />);
			const toc = render(<TocBar />);

			for (const bar of [find(navbar.container, "header"), find(toc.container, "nav")]) {
				expect(bar.classList.contains(FOCUS_ON_DARK), `${bar.tagName} 捲離首屏：${pastHero}`).toBe(!pastHero);
			}
			// 橫向捲動容器會裁掉外側的框，所以畫在連結內側
			const links = within(toc.container).getAllByRole("link");
			expect(links).toHaveLength(tocItems.length);
			for (const link of links) {
				expect(link.classList).toContain("-outline-offset-2");
			}
			navbar.unmount();
			toc.unmount();
		}
	});
});
