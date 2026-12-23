// components/matchmaker/RemoteHistoryView.recap.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import { useRemoteHistory } from "@/hooks/useRemoteHistory";
import type { UseRemoteHistoryResult } from "@/hooks/useRemoteHistory";
import { useSession } from "@/hooks/useSession";
import { renderRecapPng } from "@/lib/matchmaker/recap-canvas";
import zhTW from "@/messages/zh-TW.json";
import { RemoteHistoryView } from "./RemoteHistoryView";

vi.mock("@/hooks/useRemoteHistory", () => ({ useRemoteHistory: vi.fn() }));
vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));
vi.mock("@/lib/matchmaker/recap-canvas", () => ({ renderRecapPng: vi.fn() }));
vi.mock("@/components/scoreboard/recording/downloadBlob", () => ({ downloadBlob: vi.fn() }));

const history = zhTW.matchmakerHistory;

function buildEntry(matchId: string): MatchHistoryEntry {
	return {
		matchId,
		courtNumber: 1,
		playedAt: "2026-03-18T01:00:00.000Z",
		format: "singles",
		teamA: { players: [{ id: "p1", name: "甲", ratingBefore: 3, ratingAfter: 3.1 }], rating: 3 },
		teamB: { players: [{ id: "p2", name: "乙", ratingBefore: 3, ratingAfter: 2.9 }], rating: 3 },
		scoreA: 11,
		scoreB: 7,
		winner: "teamA",
	};
}

function mockHistory(overrides: Partial<UseRemoteHistoryResult>): void {
	vi.mocked(useRemoteHistory).mockReturnValue({
		items: [],
		total: 0,
		droppedCount: 0,
		syncStatus: "synced",
		...overrides,
	});
}

function queryTrigger(): HTMLElement | null {
	return screen.queryByRole("button", { name: history.recap.trigger });
}

beforeEach(() => {
	vi.mocked(renderRecapPng).mockReturnValue(new Promise(() => {}));
	vi.mocked(useSession).mockReturnValue({
		status: "ready",
		authEnabled: true,
		user: { id: "user-a", email: "a@example.com", name: "A" },
		refresh: vi.fn(),
	});
	mockHistory({ syncStatus: "loading" });
});

afterEach(() => {
	cleanup();
	vi.resetAllMocks();
	vi.restoreAllMocks();
});

describe("RemoteHistoryView 的今日戰報入口", () => {
	it("雲端今日紀錄載入完成後提供製作今日戰報，載入中與其他區間不提供", async () => {
		const user = userEvent.setup();
		const { rerender } = render(<RemoteHistoryView />);
		expect(queryTrigger()).toBeNull();

		mockHistory({
			items: [
				{ data: buildEntry("m1"), version: 1 },
				{ data: buildEntry("m2"), version: 1 },
			],
			total: 2,
		});
		rerender(<RemoteHistoryView />);

		await user.click(screen.getByRole("button", { name: history.recap.trigger }));
		expect(vi.mocked(renderRecapPng).mock.calls[0][0].matchCount).toBe(2);
		await user.keyboard("{Escape}");

		await user.click(screen.getByRole("radio", { name: history.range.thisWeek }));
		expect(queryTrigger()).toBeNull();
		expect(screen.getByTestId("history-record-m1")).not.toBeNull();
	});
});
