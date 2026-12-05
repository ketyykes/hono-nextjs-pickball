// components/matchmaker/LocalDataImportSection.en.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import { useSession } from "@/hooks/useSession";
import type { UseSessionResult } from "@/hooks/useSession";
import { HISTORY_STORAGE_KEY, ROSTER_STORAGE_KEY, ROUND_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import { MATCH_SLOTS_KEY, STORAGE_KEY } from "@/lib/scoreboard/storage-keys";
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

interface SeedCounts {
	players: number;
	history: number;
	slots: number;
	standalone: boolean;
}

// 回合固定一個（含 slots 個場次與分槽），獨立計分板只會是有或沒有：
// 預設為 3／5／1／4／0，五欄筆數互不相同才分得出欄位對調；全為 1 的組合另測各欄的單數分支
function seedLocalData(counts: SeedCounts = { players: 3, history: 5, slots: 4, standalone: false }): void {
	const playerIds = ["p1", "p2", "p3"].slice(0, counts.players);
	const historyIds = ["h1", "h2", "h3", "h4", "h5"].slice(0, counts.history);
	const slotIds = ["m1", "m2", "m3", "m4"].slice(0, counts.slots);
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
		matches: slotIds.map((id) => ({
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
		JSON.stringify({ version: 1, players: [player("p1", "Amy"), player("p2", "Bob"), player("p3", "Cy")].filter((p) => playerIds.includes(p.id)) }),
	);
	localStorage.setItem(ROUND_STORAGE_KEY, JSON.stringify({ version: 1, round }));
	localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify({ version: 1, entries: historyIds.map(entry) }));
	const slots = Object.fromEntries(
		slotIds.map((id) => [id, { ...createInitialState({ mode: "singles" }), matchId: id }]),
	);
	localStorage.setItem(MATCH_SLOTS_KEY, JSON.stringify(slots));
	if (counts.standalone) {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(createInitialState({ mode: "singles" })));
	}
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
		// 摘要各欄的筆數互不相同才分得出欄位對調
		expect(screen.getByTestId("local-import-summary").textContent).toBe(
			"Data on this device: 3 players, 5 match records, 1 round, 4 match scoreboards, 0 standalone scoreboards",
		);
		expect(section.textContent).toContain(data.localImport.hint);
		expect(section.textContent).not.toMatch(CJK_PATTERN);

		await user.click(button);
		const alert = await screen.findByRole("alert");
		expect(alert.textContent).toBe(data.transfer.unauthorized);
		expect(section.textContent).not.toMatch(CJK_PATTERN);

		// 每一欄都為 1：守住各欄 plural 的 one 分支
		cleanup();
		localStorage.clear();
		seedLocalData({ players: 1, history: 1, slots: 1, standalone: true });
		render(<LocalDataImportSection />);
		expect((await screen.findByTestId("local-import-summary")).textContent).toBe(
			"Data on this device: 1 player, 1 match record, 1 round, 1 match scoreboard, 1 standalone scoreboard",
		);
	});
});
