// components/matchmaker/LocalDataImportSection.en.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import { useSession } from "@/hooks/useSession";
import type { UseSessionResult } from "@/hooks/useSession";
import { HISTORY_STORAGE_KEY, ROSTER_STORAGE_KEY, ROUND_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import { MATCH_SLOTS_KEY, STORAGE_KEY as SCOREBOARD_CURRENT_KEY } from "@/lib/scoreboard/storage-keys";
import enMessages from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { LocalDataImportSection } from "./LocalDataImportSection";

vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));

const refresh = vi.fn<() => Promise<void>>();
const data = enMessages.matchmakerData;

function mockRemoteSession(userId: string): void {
	const session: UseSessionResult = {
		status: "ready",
		authEnabled: true,
		user: { id: userId, email: `${userId}@example.com`, name: userId },
		refresh,
	};
	vi.mocked(useSession).mockReturnValue(session);
}

// 兩位參賽者、一個進行中回合與場次計分板、一筆歷史、一場獨立計分板：摘要各欄都是 1 或 2，單複數兩種寫法都會出現
function seedLocalData(): void {
	const player = (id: string, name: string) => ({
		id,
		name,
		gender: "other",
		colorFrom: "#4f46e5",
		colorTo: "#818cf8",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-01-01T00:00:00.000Z",
	});
	const round = {
		roundNumber: 1,
		createdAt: "2026-01-01T00:00:00.000Z",
		format: "singles",
		courtCount: 1,
		targetScore: 11,
		matches: [
			{
				id: "m1",
				courtNumber: 1,
				format: "singles",
				teams: [
					{ playerIds: ["p1"], rating: 3 },
					{ playerIds: ["p2"], rating: 3 },
				],
				status: "pending",
				scores: null,
				winner: null,
				completedAt: null,
				playerRatings: [
					{ playerId: "p1", before: 3, after: null },
					{ playerId: "p2", before: 3, after: null },
				],
			},
		],
		restingPlayerIds: [],
		seenSignatures: { teammateKeys: [], opponentKeys: [], fullMatchKeys: [] },
		timer: null,
	};
	const entry = {
		format: "singles",
		matchId: "h1",
		courtNumber: 1,
		playedAt: "2026-01-01T01:00:00.000Z",
		teamA: { rating: 3, players: [{ id: "p1", name: "Amy", ratingBefore: 3, ratingAfter: 3.2 }] },
		teamB: { rating: 3, players: [{ id: "p2", name: "Bob", ratingBefore: 3, ratingAfter: 2.8 }] },
		scoreA: 11,
		scoreB: 4,
		winner: "teamA",
	};
	localStorage.setItem(
		ROSTER_STORAGE_KEY,
		JSON.stringify({ version: 1, players: [player("p1", "Amy"), player("p2", "Bob")] }),
	);
	localStorage.setItem(ROUND_STORAGE_KEY, JSON.stringify({ version: 1, round }));
	localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify({ version: 1, entries: [entry] }));
	localStorage.setItem(
		MATCH_SLOTS_KEY,
		JSON.stringify({ m1: { ...createInitialState({ mode: "singles" }), matchId: "m1" } }),
	);
	localStorage.setItem(SCOREBOARD_CURRENT_KEY, JSON.stringify(createInitialState({ mode: "singles" })));
}

beforeEach(() => {
	setTestLocale("en");
	localStorage.clear();
	refresh.mockResolvedValue(undefined);
});

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	vi.clearAllMocks();
	localStorage.clear();
});

describe("LocalDataImportSection 英文語系", () => {
	it("英文語系的本機資料匯入區塊為英文", async () => {
		const user = userEvent.setup();
		seedLocalData();
		vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("x", { status: 401 })));
		mockRemoteSession("user-a");

		render(<LocalDataImportSection />);

		const button = await screen.findByRole("button", { name: data.localImport.button });
		const section = screen.getByTestId("local-import-section");
		expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(data.localImport.title);
		expect(section.textContent).toContain(data.localImport.description);
		// 摘要各欄的筆數互不相同才分得出欄位對調；單複數兩種寫法都要出現
		expect(screen.getByTestId("local-import-summary").textContent).toBe(
			"Data on this device: 2 players, 1 match record, 1 round, 1 match scoreboard, 1 standalone scoreboard",
		);
		expect(section.textContent).toContain(data.localImport.hint);
		expect(section.textContent).not.toMatch(CJK_PATTERN);

		await user.click(button);
		const alert = await screen.findByRole("alert");
		expect(alert.textContent).toBe(data.transfer.unauthorized);
		expect(section.textContent).not.toMatch(CJK_PATTERN);
	});
});
