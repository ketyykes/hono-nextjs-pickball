// components/matchmaker/LocalDataImportSection.en.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import { useSession } from "@/hooks/useSession";
import type { UseSessionResult } from "@/hooks/useSession";
import { HISTORY_STORAGE_KEY, ROSTER_STORAGE_KEY, ROUND_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import { MATCH_SLOTS_KEY } from "@/lib/scoreboard/storage-keys";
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

// 三位參賽者、五筆歷史、一個含四個場次分槽的進行中回合、沒有獨立計分板：
// 摘要五欄筆數為 3／5／1／4／0 互不相同（回合與獨立計分板只會是 0 或 1），單複數兩種寫法都會出現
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
		matches: ["m1", "m2", "m3", "m4"].map((id) => ({
				id,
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
			})),
		restingPlayerIds: [],
		seenSignatures: { teammateKeys: [], opponentKeys: [], fullMatchKeys: [] },
		timer: null,
	};
	const entry = (matchId: string) => ({
		format: "singles",
		matchId,
		courtNumber: 1,
		playedAt: "2026-01-01T01:00:00.000Z",
		teamA: { rating: 3, players: [{ id: "p1", name: "Amy", ratingBefore: 3, ratingAfter: 3.2 }] },
		teamB: { rating: 3, players: [{ id: "p2", name: "Bob", ratingBefore: 3, ratingAfter: 2.8 }] },
		scoreA: 11,
		scoreB: 4,
		winner: "teamA",
	});
	localStorage.setItem(
		ROSTER_STORAGE_KEY,
		JSON.stringify({ version: 1, players: [player("p1", "Amy"), player("p2", "Bob"), player("p3", "Cy")] }),
	);
	localStorage.setItem(ROUND_STORAGE_KEY, JSON.stringify({ version: 1, round }));
	localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify({ version: 1, entries: ["h1", "h2", "h3", "h4", "h5"].map(entry) }));
	const slots = Object.fromEntries(
		["m1", "m2", "m3", "m4"].map((id) => [id, { ...createInitialState({ mode: "singles" }), matchId: id }]),
	);
	localStorage.setItem(MATCH_SLOTS_KEY, JSON.stringify(slots));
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
			"Data on this device: 3 players, 5 match records, 1 round, 4 match scoreboards, 0 standalone scoreboards",
		);
		expect(section.textContent).toContain(data.localImport.hint);
		expect(section.textContent).not.toMatch(CJK_PATTERN);

		await user.click(button);
		const alert = await screen.findByRole("alert");
		expect(alert.textContent).toBe(data.transfer.unauthorized);
		expect(section.textContent).not.toMatch(CJK_PATTERN);
	});
});
