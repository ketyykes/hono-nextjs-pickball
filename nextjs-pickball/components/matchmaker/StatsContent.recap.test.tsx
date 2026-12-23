import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import { useRemoteHistory } from "@/hooks/useRemoteHistory";
import { useRosterStore } from "@/hooks/useRosterStore";
import type { UseRosterStoreResult } from "@/hooks/useRosterStore";
import { useRoundStore } from "@/hooks/useRoundStore";
import { useSession } from "@/hooks/useSession";
import { renderPlayerRecapPng } from "@/lib/matchmaker/recap-canvas";
import zhTW from "@/messages/zh-TW.json";
import { LocalStatsContent } from "./LocalStatsContent";
import { RemoteStatsContent } from "./RemoteStatsContent";

vi.mock("@/hooks/useRemoteHistory", () => ({ useRemoteHistory: vi.fn() }));
vi.mock("@/hooks/useRosterStore", () => ({ useRosterStore: vi.fn() }));
vi.mock("@/hooks/useRoundStore", () => ({ useRoundStore: vi.fn() }));
vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));
vi.mock("@/lib/matchmaker/recap-canvas", () => ({ renderPlayerRecapPng: vi.fn() }));
vi.mock("@/components/scoreboard/recording/downloadBlob", () => ({ downloadBlob: vi.fn() }));

const messages = zhTW.matchmakerStats.playerRecap;

function entryAt(matchId: string, playedAt: Date): MatchHistoryEntry {
	return {
		matchId,
		courtNumber: 1,
		playedAt: playedAt.toISOString(),
		format: "singles",
		teamA: { players: [{ id: "p1", name: "甲", ratingBefore: 3, ratingAfter: 3.1 }], rating: 3 },
		teamB: { players: [{ id: "p2", name: "乙", ratingBefore: 3, ratingAfter: 2.9 }], rating: 3 },
		scoreA: 11,
		scoreB: 7,
		winner: "teamA",
	};
}

/** 今日一場；另一場在很久以前，統計頁有資料但不屬於今日與本週 */
const today = entryAt("m1", new Date());
const old = entryAt("m2", new Date(2020, 0, 1));

beforeEach(() => {
	vi.mocked(renderPlayerRecapPng).mockReturnValue(new Promise(() => {}));
	vi.mocked(useRosterStore).mockReturnValue({ players: [], syncStatus: "local" } as unknown as UseRosterStoreResult);
	vi.mocked(useRoundStore).mockReturnValue({ history: [today, old] } as unknown as ReturnType<typeof useRoundStore>);
	vi.mocked(useSession).mockReturnValue({
		status: "ready",
		authEnabled: true,
		user: { id: "user-a", email: "a@example.com", name: "A" },
		refresh: vi.fn(),
	});
	vi.mocked(useRemoteHistory).mockImplementation(({ range }) => ({
		items: range === "today" ? [{ data: today, version: 1 }] : [],
		total: 2,
		droppedCount: 0,
		syncStatus: "synced",
	}));
});

afterEach(() => {
	cleanup();
	vi.resetAllMocks();
});

describe("統計頁的個人戰績圖入口", () => {
	it.each([
		["本機", LocalStatsContent],
		["雲端", RemoteStatsContent],
	])("%s統計頁以目前區間的紀錄製作個人戰績圖，區間內沒有紀錄時不提供", async (_mode, Content) => {
		const user = userEvent.setup();
		render(<Content />);

		await user.click(screen.getByRole("button", { name: messages.trigger }));
		await user.selectOptions(screen.getByRole("combobox", { name: messages.playerLabel }), "p1");
		expect(vi.mocked(renderPlayerRecapPng).mock.calls[0][0]).toMatchObject({ matchCount: 1, winCount: 1 });
		await user.keyboard("{Escape}");

		await user.click(screen.getByRole("radio", { name: zhTW.matchmakerHistory.range.thisWeek }));
		expect(screen.queryByRole("button", { name: messages.trigger })).toBeNull();
	});
});
