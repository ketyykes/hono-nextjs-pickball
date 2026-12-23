import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Player } from "@pickball/core/matchmaker/types";
import { contrastRatio } from "@/lib/matchmaker/colors";
import zh from "@/messages/zh-TW.json";
import { themeColor } from "@/tests/helpers/theme-colors";
import { MatchmakerTabs } from "./MatchmakerTabs";
import { PlayerCard } from "./PlayerCard";
import { RollCallDialog } from "./RollCallDialog";

const rollCall = zh.players.rollCall;

vi.mock("next/navigation", () => ({
	usePathname: () => "/matchmaker",
	useRouter: () => ({ push: vi.fn() }),
}));

// 底色由使用者自選，深淺各取一組：前者配白字，後者配深字
const CARD_COLORS = [
	{ colorFrom: "#0E6B63", colorTo: "#134E4A" },
	{ colorFrom: "#FDE68A", colorTo: "#FEF3C7" },
] as const;

function buildPlayer(colors: Pick<Player, "colorFrom" | "colorTo">): Player {
	return {
		id: "p1",
		name: "Alex",
		gender: "female",
		rating: 3.25,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-08-23T00:00:00.000Z",
		...colors,
	};
}

describe("對戰分配的焦點框", () => {
	it("參賽者卡片按鈕的焦點框與卡片底色之間有白色間隔", () => {
		for (const colors of CARD_COLORS) {
			const card = render(
				<PlayerCard
					player={buildPlayer(colors)}
					onEdit={vi.fn()}
					onToggleActive={vi.fn()}
					onDeleteRequest={vi.fn()}
				/>,
			);

			const buttons = within(card.container).getAllByRole("button");
			expect(buttons).toHaveLength(3);
			for (const button of buttons) {
				const name = `${colors.colorFrom} ${button.textContent}`;
				expect(button.classList, name).toContain("focus-visible:ring-offset-2");
				expect(button.classList, name).toContain("focus-visible:ring-offset-background");
				expect(button.classList, name).toContain("focus-visible:ring-[3px]");
			}
			card.unmount();
		}
		expect(contrastRatio(themeColor("ring"), themeColor("background"))).toBeGreaterThanOrEqual(3);
	});

	it("貼上接龍對話框的捲動區保留焦點框的空間", async () => {
		const user = userEvent.setup();
		render(<RollCallDialog players={[]} onApply={vi.fn()} />);
		await user.click(screen.getByRole("button", { name: rollCall.trigger }));

		const dialog = await screen.findByRole("dialog");
		const scroller = within(dialog).getByLabelText(rollCall.textLabel).closest(".overflow-y-auto");
		// DialogContent 自己也可捲動，要量的是內層容器
		expect(scroller).not.toBeNull();
		expect(scroller).not.toBe(dialog);
		expect(scroller?.classList).toContain("-m-1");
		expect(scroller?.classList).toContain("p-1");
	});

	it("分頁列的焦點框畫在連結內側，不被導覽列蓋住", () => {
		render(<MatchmakerTabs />);

		const links = screen.getAllByRole("link");
		expect(links).toHaveLength(5);
		for (const link of links) {
			expect(Array.from(link.classList), link.textContent ?? "").toContain("-outline-offset-2");
		}
	});
});
