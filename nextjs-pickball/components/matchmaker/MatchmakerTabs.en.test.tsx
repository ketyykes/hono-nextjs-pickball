import { describe, expect, it, vi } from "vitest";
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
});
