// components/matchmaker/HistoryView.recap.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderRecapPng } from "@/lib/matchmaker/recap-canvas";
import { HISTORY_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import zhTW from "@/messages/zh-TW.json";
import { HistoryView } from "./HistoryView";

vi.mock("@/lib/matchmaker/recap-canvas", () => ({ renderRecapPng: vi.fn() }));
vi.mock("@/components/scoreboard/recording/downloadBlob", () => ({ downloadBlob: vi.fn() }));

const history = zhTW.matchmakerHistory;

function entryAt(matchId: string, playedAt: Date) {
	return {
		format: "singles",
		matchId,
		courtNumber: 1,
		playedAt: playedAt.toISOString(),
		teamA: { rating: 3, players: [{ id: "p1", name: "甲", ratingBefore: 3, ratingAfter: 3.2 }] },
		teamB: { rating: 3, players: [{ id: "p2", name: "乙", ratingBefore: 3, ratingAfter: 2.8 }] },
		scoreA: 11,
		scoreB: 4,
		winner: "teamA",
	};
}

function todayEntry() {
	const now = new Date();
	return entryAt("today-1", new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10));
}

// 遠古紀錄只會落在「更早」區間
function ancientEntry() {
	return entryAt("ancient-1", new Date(2020, 0, 15, 10));
}

function seed(entries: unknown[]): void {
	localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify({ version: 1, entries }));
}

function queryTrigger(): HTMLElement | null {
	return screen.queryByRole("button", { name: history.recap.trigger });
}

/** `first` 是否在文件中排在 `second` 之前 */
function isBefore(first: Element, second: Element): boolean {
	return (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

beforeEach(() => {
	localStorage.clear();
	vi.mocked(renderRecapPng).mockReturnValue(new Promise(() => {}));
});

afterEach(() => {
	cleanup();
	localStorage.clear();
	vi.resetAllMocks();
	vi.restoreAllMocks();
});

describe("HistoryView 的今日戰報入口", () => {
	it("今日有紀錄時在篩選器之後提供製作今日戰報，其他區間不提供", async () => {
		const user = userEvent.setup();
		seed([ancientEntry(), todayEntry()]);

		render(<HistoryView />);

		const trigger = screen.getByRole("button", { name: history.recap.trigger });
		expect(isBefore(screen.getByRole("radiogroup"), trigger)).toBe(true);
		expect(isBefore(trigger, screen.getByTestId("history-record-today-1"))).toBe(true);

		await user.click(screen.getByRole("radio", { name: history.range.earlier }));
		expect(screen.getByTestId("history-record-ancient-1")).not.toBeNull();
		expect(queryTrigger()).toBeNull();

		await user.click(screen.getByRole("radio", { name: history.range.today }));
		expect(queryTrigger()).not.toBeNull();
	});

	// regression guard：加入即綠，守住空狀態不出現入口
	it("今日沒有紀錄時不提供製作今日戰報", () => {
		seed([ancientEntry()]);

		render(<HistoryView />);

		expect(screen.getByTestId("empty-history-range").textContent).toBe(history.empty.today);
		expect(queryTrigger()).toBeNull();
	});
});
