import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { MatchmakerTabs } from "./MatchmakerTabs";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";

vi.mock("next/navigation", () => ({
	usePathname: () => "/matchmaker",
	useRouter: () => ({ push: vi.fn() }),
}));

describe("MatchmakerTabs 英文語系", () => {
	it("英文語系下區段導覽的可及名稱與五個分頁名稱為英文", () => {
		setTestLocale("en");
		render(<MatchmakerTabs />);

		const nav = screen.getByRole("navigation", { name: en.matchmakerNav.ariaLabel });
		const links = within(nav).getAllByRole("link");
		expect(links.map((link) => link.textContent)).toEqual([
			en.matchmakerNav.tabs.play,
			en.matchmakerNav.tabs.players,
			en.matchmakerNav.tabs.history,
			en.matchmakerNav.tabs.data,
			en.matchmakerNav.tabs.stats,
		]);
		expect(links[0].getAttribute("aria-current")).toBe("page");
		for (const link of links.slice(1)) {
			expect(link.getAttribute("aria-current")).toBeNull();
		}
		expect(nav.textContent ?? "").not.toMatch(CJK_PATTERN);
	});

	it("英文語系下區段導覽帶不隨語系變動的列印隱藏標記", () => {
		setTestLocale("en");
		render(<MatchmakerTabs />);

		const nav = screen.getByRole("navigation", { name: en.matchmakerNav.ariaLabel });
		expect(nav.getAttribute("data-section-nav")).toBe("matchmaker");
	});

	it("列印樣式以不隨語系變動的標記隱藏區段導覽", () => {
		// 路徑以 process.cwd() 為基準（vitest root 即 nextjs-pickball/），與 hardcodedHan.test.ts 相同
		const css = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf-8");

		expect(css).toContain('nav[data-section-nav="matchmaker"]');
		// aria-label 會隨語系變動，不可拿來當列印隱藏的選擇器
		expect(css).not.toMatch(/aria-label="[^"]*[\u4e00-\u9fff]/);
	});
});
