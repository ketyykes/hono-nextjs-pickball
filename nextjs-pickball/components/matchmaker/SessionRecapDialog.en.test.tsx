import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import { renderRecapPng } from "@/lib/matchmaker/recap-canvas";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { SessionRecapDialog } from "./SessionRecapDialog";

vi.mock("@/lib/matchmaker/recap-canvas", () => ({ renderRecapPng: vi.fn() }));
vi.mock("@/components/scoreboard/recording/downloadBlob", () => ({ downloadBlob: vi.fn() }));

const recapMessages = en.matchmakerHistory.recap;

const entries: MatchHistoryEntry[] = [
	{
		matchId: "m1",
		courtNumber: 1,
		playedAt: new Date(2026, 11, 23, 10).toISOString(),
		format: "singles",
		teamA: { players: [{ id: "p1", name: "Amy", ratingBefore: 3, ratingAfter: 3.1 }], rating: 3 },
		teamB: { players: [{ id: "p2", name: "Ben", ratingBefore: 3, ratingAfter: 2.9 }], rating: 3 },
		scoreA: 11,
		scoreB: 7,
		winner: "teamA",
	},
];

beforeEach(() => {
	vi.mocked(renderRecapPng).mockImplementation(async () => new Blob(["png"], { type: "image/png" }));
	vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:recap-1");
	vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
});

afterEach(() => {
	cleanup();
	vi.resetAllMocks();
	vi.restoreAllMocks();
});

describe("SessionRecapDialog 英文語系", () => {
	it("英文語系的戰報視窗文字皆為英文", async () => {
		setTestLocale("en");
		render(<SessionRecapDialog entries={entries} />);
		fireEvent.click(screen.getByRole("button", { name: recapMessages.trigger }));

		for (const notice of [recapMessages.namesNotice, recapMessages.hiddenNotice]) {
			const preview = await screen.findByRole("img");
			const dialog = screen.getByRole("dialog", { name: recapMessages.title });
			expect(dialog.textContent).toContain(notice);
			expect(dialog.textContent).toContain(recapMessages.save);
			expect(dialog.textContent).not.toMatch(CJK_PATTERN);
			expect(preview.getAttribute("alt")).toBe("Recap image preview. Matches: 1, players: 2, total points: 18");

			// 第二輪檢查隱藏姓名的狀態
			fireEvent.click(screen.getByRole("checkbox", { name: recapMessages.hideNames }));
		}
	});
});
