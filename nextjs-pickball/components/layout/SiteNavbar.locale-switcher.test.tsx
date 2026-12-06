import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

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

function brandSpanClassTokens(container: HTMLElement): string[] {
	const logo = container.querySelector("header > div > a");
	const brand = logo?.querySelector("span");
	return (brand?.className ?? "").split(/\s+/);
}

describe("SiteNavbar 語系切換鈕與窄螢幕版面", () => {
	it("語系切換鈕位於帳號入口之後且在導航連結區塊之外", () => {
		const { container } = render(<SiteNavbar />);

		const wrapper = container.querySelector("header > div");
		const nav = screen.getByRole("navigation");
		const switcher = wrapper?.lastElementChild;
		expect(switcher?.hasAttribute("data-locale-switcher")).toBe(true);
		expect(switcher?.previousElementSibling).toBe(nav.nextElementSibling);
		expect(switcher?.previousElementSibling).not.toBe(nav);
		expect(nav.querySelector("[data-locale-switcher]")).toBeNull();
		expect(nav.querySelectorAll("a")).toHaveLength(5);
	});

	it("窄螢幕下導航連結之間不留間距", () => {
		render(<SiteNavbar />);

		const tokens = screen.getByRole("navigation").className.split(/\s+/);
		expect(tokens).toContain("gap-0");
		expect(tokens).toContain("sm:gap-1");
		expect(tokens).not.toContain("gap-0.5");
	});

	it("logo 文字在中文語系自 md、英文語系自 lg 起顯示", () => {
		const zh = render(<SiteNavbar />);
		const zhTokens = brandSpanClassTokens(zh.container);
		expect(zhTokens).toContain("hidden");
		expect(zhTokens).toContain("md:inline");
		expect(zhTokens).not.toContain("sm:inline");
		zh.unmount();

		setTestLocale("en");
		const en = render(<SiteNavbar />);
		const enTokens = brandSpanClassTokens(en.container);
		expect(enTokens).toContain("hidden");
		expect(enTokens).toContain("lg:inline");
		expect(enTokens).not.toContain("sm:inline");
		expect(enTokens).not.toContain("md:inline");
	});
});
