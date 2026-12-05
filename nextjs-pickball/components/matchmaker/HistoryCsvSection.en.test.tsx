// components/matchmaker/HistoryCsvSection.en.test.tsx
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import { useSession } from "@/hooks/useSession";
import type { UseSessionResult } from "@/hooks/useSession";
import { parseCsv } from "@/lib/matchmaker/csv";
import { buildRemoteHistoryCsv } from "@/lib/matchmaker/remote-transfer";
import { HISTORY_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import { setTestLocale } from "@/tests/i18n-mock";
import { downloadTextFile } from "./downloadTextFile";
import { HistoryCsvSection } from "./HistoryCsvSection";

vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));
vi.mock("./downloadTextFile", () => ({ downloadTextFile: vi.fn() }));
vi.mock("@/lib/matchmaker/remote-transfer", async () => {
	const actual = await vi.importActual<typeof import("@/lib/matchmaker/remote-transfer")>(
		"@/lib/matchmaker/remote-transfer",
	);
	return { ...actual, buildRemoteHistoryCsv: vi.fn() };
});

const refresh = vi.fn<() => Promise<void>>();

/** 第二隊獲勝的單打：Winner 欄與兩隊球員欄對調時，斷言會轉紅。 */
const TEAM_B_WIN: MatchHistoryEntry = {
	matchId: "match-en-local",
	courtNumber: 2,
	playedAt: "2026-08-23T01:02:03.000Z",
	format: "singles",
	teamA: { rating: 4.0, players: [{ id: "p1", name: "Alice", ratingBefore: 3.9, ratingAfter: 3.8 }] },
	teamB: { rating: 4.2, players: [{ id: "p2", name: "Bob", ratingBefore: 4.1, ratingAfter: 4.2 }] },
	scoreA: 5,
	scoreB: 11,
	winner: "teamB",
};

function mockGuestSession(): void {
	const session: UseSessionResult = { status: "ready", authEnabled: true, user: null, refresh };
	vi.mocked(useSession).mockReturnValue(session);
}

function mockRemoteSession(userId: string): void {
	const session: UseSessionResult = {
		status: "ready",
		authEnabled: true,
		user: { id: userId, email: `${userId}@example.com`, name: userId },
		refresh,
	};
	vi.mocked(useSession).mockReturnValue(session);
}

beforeEach(() => {
	setTestLocale("en");
	refresh.mockResolvedValue(undefined);
	localStorage.clear();
});

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
	localStorage.clear();
});

describe("HistoryCsvSection 英文語系", () => {
	it("英文語系的歷史 CSV 匯出以目前語系產生標題列", async () => {
		const user = userEvent.setup();
		localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify({ version: 1, entries: [TEAM_B_WIN] }));
		mockGuestSession();

		const { unmount } = render(<HistoryCsvSection />);
		await user.click(screen.getByRole("button", { name: "Export CSV" }));

		// 訪客：下載的 CSV 以英文標題起頭，勝方與球員欄為英文
		expect(downloadTextFile).toHaveBeenCalledTimes(1);
		const rows = parseCsv(vi.mocked(downloadTextFile).mock.calls[0][0]);
		expect(rows[0]).toEqual([
			"Date",
			"Time",
			"Format",
			"Doubles type",
			"Court",
			"Team 1 players",
			"Team 2 players",
			"Score",
			"Winner",
			"Rating before",
			"Rating after",
		]);
		expect(rows[1][2]).toBe("Singles");
		expect(rows[1].slice(5, 9)).toEqual(["Alice", "Bob", "5–11", "Team 2"]);
		expect(buildRemoteHistoryCsv).not.toHaveBeenCalled();

		// 標題與說明也跟著語系
		expect(screen.getByRole("heading", { name: "Match history CSV export" })).not.toBeNull();
		expect(
			screen.getByText("Exports all match results. You can open the file directly in Excel or Google Sheets."),
		).not.toBeNull();
		unmount();

		// 已登入：以（目前帳號, 目前語系）組裝雲端 CSV
		vi.mocked(buildRemoteHistoryCsv).mockResolvedValue({ ok: true, csv: "cloud-csv-content" });
		mockRemoteSession("user-a");
		render(<HistoryCsvSection />);
		await user.click(screen.getByRole("button", { name: "Export CSV" }));

		expect(buildRemoteHistoryCsv).toHaveBeenCalledTimes(1);
		expect(buildRemoteHistoryCsv).toHaveBeenCalledWith("user-a", "en");
	});
});
