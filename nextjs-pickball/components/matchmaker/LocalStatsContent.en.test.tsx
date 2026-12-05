import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import type { Player } from "@pickball/core/matchmaker/types";
import { useRosterStore } from "@/hooks/useRosterStore";
import type { UseRosterStoreResult } from "@/hooks/useRosterStore";
import { useRoundStore } from "@/hooks/useRoundStore";
import enMessages from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { LocalStatsContent } from "./LocalStatsContent";

vi.mock("@/hooks/useRosterStore", () => ({ useRosterStore: vi.fn() }));
vi.mock("@/hooks/useRoundStore", () => ({ useRoundStore: vi.fn() }));

function buildPlayer(id: string, name: string): Player {
	return {
		id,
		name,
		gender: "male",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-08-23T00:00:00.000Z",
	};
}

function todayEntry(): MatchHistoryEntry {
	const now = new Date();
	return {
		matchId: "m1",
		courtNumber: 1,
		playedAt: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 0, 0).toISOString(),
		format: "singles",
		teamA: { players: [{ id: "p1", name: "Amy", ratingBefore: 3, ratingAfter: 3.1 }], rating: 3 },
		teamB: { players: [{ id: "p2", name: "Ben", ratingBefore: 3, ratingAfter: 2.9 }], rating: 3 },
		scoreA: 11,
		scoreB: 7,
		winner: "teamA",
	};
}

function mockStores(history: MatchHistoryEntry[]): void {
	vi.mocked(useRosterStore).mockReturnValue({
		players: [buildPlayer("p1", "Amy"), buildPlayer("p2", "Ben")],
		droppedCount: 0,
		addPlayer: vi.fn(),
		updatePlayer: vi.fn(),
		removePlayer: vi.fn(),
		togglePlayerActive: vi.fn(),
		resetRoster: vi.fn(),
		syncStatus: "local",
		applyRemotePlayers: vi.fn(),
		reloadRemotePlayers: vi.fn(),
	} as unknown as UseRosterStoreResult);
	vi.mocked(useRoundStore).mockReturnValue({ history } as unknown as ReturnType<typeof useRoundStore>);
}

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

describe("LocalStatsContent 英文語系", () => {
	it("英文語系的統計頁標題、說明與區間篩選為英文", () => {
		setTestLocale("en");
		mockStores([todayEntry()]);
		const { container } = render(<LocalStatsContent />);

		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Player stats");
		expect(screen.getByText(enMessages.matchmakerStats.page.description)).not.toBeNull();
		expect(screen.getByRole("radiogroup", { name: "History period" })).not.toBeNull();
		expect(screen.getAllByRole("radio").map((radio) => radio.textContent)).toEqual([
			"Today",
			"This week",
			"This month",
			"Last month",
			"Earlier",
		]);
		expect(screen.getByRole("table", { name: "Player leaderboard" })).not.toBeNull();
		expect(container.textContent?.replace(/Amy|Ben/g, "")).not.toMatch(CJK_PATTERN);

		// 完全沒有歷史：引導型空狀態，不顯示表格與篩選
		cleanup();
		mockStores([]);
		const { container: emptyContainer } = render(<LocalStatsContent />);
		expect(screen.getByTestId("empty-history").textContent).toContain("No match records yet");
		expect(screen.queryByRole("table")).toBeNull();
		expect(emptyContainer.textContent).not.toMatch(CJK_PATTERN);
	});

	// regression guard：加入即綠。統計頁的中文標題與說明沒有其他測試斷言
	it("中文語系的統計頁標題與說明逐字不變", () => {
		setTestLocale("zh-TW");
		mockStores([todayEntry()]);
		render(<LocalStatsContent />);

		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("球員統計");
		expect(screen.getByText("依區間排名每位球員的表現與強度消長。")).not.toBeNull();
		expect(screen.getByRole("radiogroup", { name: "歷史區間" })).not.toBeNull();
	});
});
