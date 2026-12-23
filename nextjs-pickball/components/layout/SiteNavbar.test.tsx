import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, within } from "@testing-library/react";

vi.mock("@/hooks/useScrolledPast", () => ({
	useScrolledPast: vi.fn(() => false),
}));

// AccountEntry 讀 session store，happy-dom 下會真的 fetch；以 loading 隔離，既有斷言不受影響。
vi.mock("@/hooks/useSession", () => ({
	useSession: () => ({ status: "loading", refresh: async () => {} }),
}));

vi.mock("next/navigation", () => ({
	usePathname: vi.fn(() => "/"),
}));

import { SiteNavbar } from "./SiteNavbar";

async function capturedThreshold(): Promise<() => number> {
	const { useScrolledPast } = await import("@/hooks/useScrolledPast");
	const mock = useScrolledPast as unknown as {
		mock: { calls: [unknown][] };
	};
	const arg = mock.mock.calls.at(-1)?.[0];
	if (typeof arg !== "function") {
		throw new Error("useScrolledPast 未收到 function threshold");
	}
	return arg as () => number;
}

describe("SiteNavbar", () => {
	beforeEach(() => {
		window.innerHeight = 800;
	});

	afterEach(() => {
		document.documentElement.style.removeProperty("--site-nav-h");
		// clearAllMocks 只清 calls，不清 mockReturnValue 覆寫；resetAllMocks 會把
		// usePathname／useScrolledPast 還原成 vi.mock 當初給的 () => "/"、() => false，
		// 避免某測試覆寫的 pathname 洩漏到後續測試。
		vi.resetAllMocks();
	});

	it("捲離 Hero 的門檻讀取 --site-nav-h 而非硬寫數值", async () => {
		// 刻意設成非預設值：若實作硬寫 56，門檻會是 744 而非 700。
		document.documentElement.style.setProperty("--site-nav-h", "100px");

		render(<SiteNavbar />);
		const threshold = await capturedThreshold();

		expect(threshold()).toBe(700);
	});

	it("--site-nav-h 為預設 3.5rem 時門檻為 viewport 高度減 56", async () => {
		document.documentElement.style.setProperty("--site-nav-h", "3.5rem");

		render(<SiteNavbar />);
		const threshold = await capturedThreshold();

		expect(threshold()).toBe(744);
	});

	it("導航列不包含內部診斷路由 /health", () => {
		render(<SiteNavbar />);

		const links = screen.getAllByRole("link");
		const hrefs = links.map((link) => link.getAttribute("href"));

		expect(hrefs).not.toContain("/health");
	});

	it("Navbar 顯示對戰分配連結且指向 /matchmaker", () => {
		render(<SiteNavbar />);

		const link = screen.getByRole("link", { name: "對戰分配" });

		expect(link.getAttribute("href")).toBe("/matchmaker");
	});

	it("路由為 /matchmaker 時對戰分配連結套用 active 樣式", async () => {
		const { usePathname } = await import("next/navigation");
		(
			usePathname as unknown as { mockReturnValue: (v: string) => void }
		).mockReturnValue("/matchmaker");

		render(<SiteNavbar />);

		// twMerge 會讓 active 連結的 base "text-muted-foreground" 被同組的
		// "text-slate-900" 蓋掉，因此以精確 token 比對區分 active／muted，
		// 不能用 substring（"text-slate-900" 是 "hover:text-slate-900" 的子字串）。
		const activeClasses = screen
			.getByRole("link", { name: "對戰分配" })
			.className.split(/\s+/);
		expect(activeClasses).toContain("text-slate-900");
		expect(activeClasses).not.toContain("text-muted-foreground");

		for (const label of ["首頁", "完整體驗", "計分板", "測驗"]) {
			const mutedClasses = screen
				.getByRole("link", { name: label })
				.className.split(/\s+/);
			expect(mutedClasses).toContain("text-muted-foreground");
			expect(mutedClasses).not.toContain("text-slate-900");
		}
	});

	it("路由非 /matchmaker 時對戰分配連結不套用 active 樣式", async () => {
		const { usePathname } = await import("next/navigation");
		(
			usePathname as unknown as { mockReturnValue: (v: string) => void }
		).mockReturnValue("/matchmakerx");

		render(<SiteNavbar />);

		// 前綴相似但非子路由的路徑不得被誤判為 active：若 active 判定誤用
		// pathname.startsWith(link.href)，/matchmakerx 會讓「對戰分配」亮起。
		const link = screen.getByRole("link", { name: "對戰分配" });
		const classes = link.className.split(/\s+/);
		expect(classes).toContain("text-muted-foreground");
		expect(classes).not.toContain("text-slate-900");
		expect(link.getAttribute("aria-current")).toBeNull();
	});

	it.each([
		"/matchmaker/players",
		"/matchmaker/history",
		"/matchmaker/stats",
		"/matchmaker/data",
	])("路由為 %s 時對戰分配連結帶 aria-current 並套用 active 樣式", async (pathname) => {
		const { usePathname } = await import("next/navigation");
		(
			usePathname as unknown as { mockReturnValue: (v: string) => void }
		).mockReturnValue(pathname);

		render(<SiteNavbar />);

		// 精確 token 比對：text-slate-900 是 hover:text-slate-900 的子字串。
		const active = screen.getByRole("link", { name: "對戰分配" });
		const activeClasses = active.className.split(/\s+/);
		expect(active.getAttribute("aria-current")).toBe("page");
		expect(activeClasses).toContain("text-slate-900");
		expect(activeClasses).not.toContain("text-muted-foreground");

		for (const label of ["首頁", "完整體驗", "計分板", "測驗"]) {
			const muted = screen.getByRole("link", { name: label });
			const mutedClasses = muted.className.split(/\s+/);
			expect(muted.getAttribute("aria-current")).toBeNull();
			expect(mutedClasses).toContain("text-muted-foreground");
		}
	});

	it("完全相等時只有 active 連結帶 aria-current=page", async () => {
		const { usePathname } = await import("next/navigation");
		(
			usePathname as unknown as { mockReturnValue: (v: string) => void }
		).mockReturnValue("/quiz");

		const { container } = render(<SiteNavbar />);

		const marked = container.querySelectorAll("header [aria-current]");
		expect(marked).toHaveLength(1);
		const quiz = screen.getByRole("link", { name: "測驗" });
		expect(marked[0]).toBe(quiz);
		expect(quiz.getAttribute("aria-current")).toBe("page");

		const nav = screen.getByRole("navigation");
		const logo = screen
			.getAllByRole("link")
			.find((link) => link.getAttribute("href") === "/" && !nav.contains(link));
		expect(logo).toBeTruthy();
		expect(logo!.getAttribute("aria-current")).toBeNull();
	});

	it("logo 與所有導航連結皆套用 whitespace-nowrap", () => {
		render(<SiteNavbar />);

		// spec 明文：whitespace-nowrap 是窄螢幕不換行的核心保險絲，390px 下餘裕
		// 已從 90px 縮到約 28px，390px 斷點本身的 E2E 高度量測在餘裕為正時測不出
		// 少了這個 class（不會換行），因此在單元層直接驗 class 是否存在。
		const links = screen.getAllByRole("link");
		expect(links.length).toBeGreaterThan(0);
		for (const link of links) {
			expect(link.className.split(/\s+/)).toContain("whitespace-nowrap");
		}
	});

	it("窄螢幕下導航連結內距與容器間距依斷點遞減", () => {
		const { container } = render(<SiteNavbar />);

		// 帳號入口在窄螢幕也顯示，空間靠連結內距與容器間距逐階讓出；
		// 以精確 token 比對，避免 px-1 與 max-[375px]:px-1 之類的子字串互相誤判。
		const navLinks = within(screen.getByRole("navigation")).getAllByRole("link");
		expect(navLinks).toHaveLength(5);
		for (const link of navLinks) {
			const tokens = link.className.split(/\s+/);
			expect(tokens).toContain("px-1");
			expect(tokens).toContain("max-[375px]:px-0.5");
			expect(tokens).toContain("sm:px-3");
			expect(tokens).not.toContain("px-1.5");
			expect(tokens).not.toContain("px-2");
			expect(tokens).not.toContain("max-[375px]:px-1");
		}

		const wrapper = container.querySelector("header > div");
		expect(wrapper).not.toBeNull();
		const wrapperTokens = (wrapper?.className ?? "").split(/\s+/);
		expect(wrapperTokens).toContain("gap-1");
		expect(wrapperTokens).toContain("sm:gap-6");
		expect(wrapperTokens).not.toContain("gap-3");
		// 餘裕估算以這組容器內距為基準，>= sm 的 px-6 不可變動。
		expect(wrapperTokens).toContain("px-4");
		expect(wrapperTokens).toContain("max-[375px]:px-3");
		expect(wrapperTokens).toContain("sm:px-6");
	});

	it("logo 以 LogoMark 符號呈現而非 emoji", () => {
		render(<SiteNavbar />);

		const nav = screen.getByRole("navigation");
		const logo = screen
			.getAllByRole("link")
			.find((link) => link.getAttribute("href") === "/" && !nav.contains(link));

		expect(logo).toBeTruthy();
		expect(logo!.querySelectorAll("svg").length).toBe(1);
		expect(logo!.textContent).not.toContain("\u{1F3D3}");
		expect(logo!.textContent).toContain("匹克球指南");
	});

	// 品牌文字在窄螢幕以 display: none 隱藏；happy-dom 不計算 Tailwind 樣式，所以直接看屬性
	it("標誌連結以品牌名稱作為無障礙名稱", () => {
		render(<SiteNavbar />);

		const nav = screen.getByRole("navigation");
		const logo = screen.getAllByRole("link").find((link) => !nav.contains(link));

		expect(logo?.getAttribute("href")).toBe("/");
		expect(logo?.getAttribute("aria-label")).toBe("匹克球指南");
		expect(logo?.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
	});
});
