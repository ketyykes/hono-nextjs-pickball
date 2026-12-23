import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";

import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";

vi.mock("@/hooks/useScrolledPast", () => ({
	useScrolledPast: vi.fn(() => false),
}));

// AccountEntry 讀 session store，happy-dom 下會真的 fetch；以 loading 隔離。
vi.mock("@/hooks/useSession", () => ({
	useSession: () => ({ status: "loading", refresh: async () => {} }),
}));

vi.mock("next/navigation", () => ({
	usePathname: vi.fn(() => "/"),
}));

import { SiteNavbar } from "./SiteNavbar";

const EN_LABELS = ["Home", "Tour", "Scoreboard", "Quiz", "Matchmaker"];
const EN_ONLY_CLASSES = ["max-sm:text-xs", "max-sm:tracking-tight"];

describe("SiteNavbar 語系", () => {
	it("英文語系的 navbar 顯示英文品牌與五個英文連結", () => {
		setTestLocale("en");
		const { container } = render(<SiteNavbar />);

		const navLinks = within(screen.getByRole("navigation")).getAllByRole("link");
		expect(navLinks.map((link) => link.textContent)).toEqual(EN_LABELS);
		for (const link of navLinks) {
			const tokens = link.className.split(/\s+/);
			for (const expected of EN_ONLY_CLASSES) {
				expect(tokens).toContain(expected);
			}
		}

		const nav = screen.getByRole("navigation");
		const logo = screen
			.getAllByRole("link")
			.find((link) => !nav.contains(link));
		expect(logo?.textContent).toBe("Pickleball Guide");

		// 語系切換鈕上的「繁體中文」是唯一允許的漢字，比對前先移除。
		const header = container.querySelector("header")?.cloneNode(true) as HTMLElement;
		header.querySelector("[data-locale-switcher]")?.remove();
		expect(header.textContent ?? "").not.toMatch(CJK_PATTERN);
	});

	// regression guard：變更前沒有任何英文專用 class，加入即綠；守的是中文 class 0 變動。
	it("中文語系的導航連結不套用英文專用的窄螢幕字級", () => {
		render(<SiteNavbar />);

		const navLinks = within(screen.getByRole("navigation")).getAllByRole("link");
		expect(navLinks).toHaveLength(5);
		for (const link of navLinks) {
			const tokens = link.className.split(/\s+/);
			for (const unexpected of EN_ONLY_CLASSES) {
				expect(tokens).not.toContain(unexpected);
			}
		}
	});

	it("英文語系的標誌連結以英文品牌名稱作為無障礙名稱", () => {
		setTestLocale("en");
		render(<SiteNavbar />);

		const nav = screen.getByRole("navigation");
		const logo = screen.getAllByRole("link").find((link) => !nav.contains(link));

		expect(logo?.getAttribute("aria-label")).toBe("Pickleball Guide");
	});
});
