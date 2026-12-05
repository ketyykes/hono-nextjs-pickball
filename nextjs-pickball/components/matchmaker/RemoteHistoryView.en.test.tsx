import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import { useRemoteHistory } from "@/hooks/useRemoteHistory";
import { useSession } from "@/hooks/useSession";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { RemoteHistoryView } from "./RemoteHistoryView";

vi.mock("@/hooks/useRemoteHistory", () => ({ useRemoteHistory: vi.fn() }));
vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));

const entry: MatchHistoryEntry = {
	matchId: "m1",
	courtNumber: 3,
	playedAt: "2026-03-18T01:00:00.000Z",
	format: "singles",
	teamA: { players: [{ id: "p1", name: "Amy", ratingBefore: 3, ratingAfter: 3.1 }], rating: 3 },
	teamB: { players: [{ id: "p2", name: "Ben", ratingBefore: 3, ratingAfter: 2.9 }], rating: 3 },
	scoreA: 11,
	scoreB: 7,
	winner: "teamA",
};

function mockHistory(droppedCount: number, total: number, withItem: boolean): void {
	vi.mocked(useSession).mockReturnValue({
		status: "ready",
		authEnabled: true,
		user: { id: "user-a", email: "a@example.com", name: "A" },
		refresh: vi.fn(),
	});
	vi.mocked(useRemoteHistory).mockReturnValue({
		items: withItem ? [{ data: entry, version: 1 }] : [],
		total,
		droppedCount,
		syncStatus: "synced",
	});
}

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

describe("RemoteHistoryView 英文語系", () => {
	it("英文語系的雲端歷史顯示英文損毀提示、區間篩選與空狀態", () => {
		setTestLocale("en");
		mockHistory(1, 3, true);
		const { container, rerender } = render(<RemoteHistoryView />);

		expect(screen.getByRole("alert").textContent).toBe(
			"1 damaged history record was skipped. Other records are not affected.",
		);
		expect(screen.getByRole("radiogroup", { name: "History period" })).not.toBeNull();
		expect(screen.getByText("Court 3")).not.toBeNull();

		mockHistory(2, 3, false);
		rerender(<RemoteHistoryView />);
		expect(screen.getByRole("alert").textContent).toBe(
			"2 damaged history records were skipped. Other records are not affected.",
		);
		expect(screen.getByTestId("empty-history-range").textContent).toBe("No match records today.");

		mockHistory(0, 0, false);
		rerender(<RemoteHistoryView />);
		expect(screen.getByTestId("empty-history").textContent).toContain("No match records yet");
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});
});
