// app/[locale]/matchmaker/page.roll-call.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Round } from "@pickball/core/matchmaker/round-types";
import type { Player } from "@pickball/core/matchmaker/types";
import { useSession } from "@/hooks/useSession";
import { ROSTER_STORAGE_KEY, ROUND_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import zhTW from "@/messages/zh-TW.json";
import MatchmakerPage from "./page";

vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push: vi.fn() }),
}));

const rollCallText = zhTW.players.rollCall;
const stageText = zhTW.matchStage.emptyStage;

const guestSession = {
	status: "ready",
	authEnabled: false,
	user: null,
	refresh: vi.fn(),
} as const;

function makePlayer(id: string, overrides: Partial<Player> = {}): Player {
	return {
		id,
		name: id,
		gender: "male",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-12-23T00:00:00.000Z",
		...overrides,
	};
}

function seedRoster(players: Player[]): void {
	localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify({ version: 1, players }));
}

function storedPlayers(): Player[] {
	return JSON.parse(localStorage.getItem(ROSTER_STORAGE_KEY) ?? "{}").players ?? [];
}

function storedRound(): Round | null {
	return JSON.parse(localStorage.getItem(ROUND_STORAGE_KEY) ?? "{}").round ?? null;
}

/** 回合內所有出場與休息者的 id，排序後可直接比較 */
function playerIdsOf(round: Round | null): string[] {
	if (round === null) return [];
	const onCourt = round.matches.flatMap((match) => match.teams.flatMap((team) => team.playerIds));
	return [...onCourt, ...round.restingPlayerIds].sort();
}

async function openPreview(user: ReturnType<typeof userEvent.setup>, value: string): Promise<void> {
	await user.click(await screen.findByRole("button", { name: rollCallText.trigger }));
	fireEvent.change(screen.getByLabelText(rollCallText.textLabel), { target: { value } });
	await user.click(screen.getByRole("button", { name: rollCallText.preview }));
}

async function rollCall(user: ReturnType<typeof userEvent.setup>, value: string): Promise<void> {
	await openPreview(user, value);
	await user.click(screen.getByRole("button", { name: rollCallText.confirm }));
}

beforeEach(() => {
	localStorage.clear();
	vi.mocked(useSession).mockReturnValue(guestSession);
});

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	localStorage.clear();
});

describe("對戰頁空白狀態的接龍點名", () => {
	it("名單為空時在對戰頁點名後可直接建立第一輪", async () => {
		const user = userEvent.setup();
		render(<MatchmakerPage />);

		await rollCall(user, "1. 甲\n2. 乙\n3. 丙");

		await waitFor(() => expect(storedPlayers().map((player) => player.name)).toEqual(["甲", "乙", "丙"]));
		// 不自動產生回合，由使用者按下
		expect(storedRound()).toBeNull();

		await user.click(screen.getByRole("button", { name: stageText.createFirstRound }));

		await waitFor(() => expect(storedRound()).not.toBeNull());
		expect(screen.queryByTestId("empty-stage")).toBeNull();
		expect(playerIdsOf(storedRound())).toEqual(
			storedPlayers()
				.map((player) => player.id)
				.sort(),
		);
	});

	it("全員暫停時在對戰頁點名會先恢復出場再新增", async () => {
		const user = userEvent.setup();
		seedRoster([
			makePlayer("D", { isActive: false, restCount: 3 }),
			makePlayer("E", { isActive: false, restCount: 5 }),
		]);
		render(<MatchmakerPage />);

		await rollCall(user, "1. D\n2. 新人");

		await waitFor(() => expect(storedPlayers()).toHaveLength(3));
		const byName = new Map(storedPlayers().map((player) => [player.name, player]));
		expect(byName.get("D")).toMatchObject({ isActive: true, restCount: 3 });
		expect(byName.get("E")).toMatchObject({ isActive: false, restCount: 5 });
		// 先新增再恢復的話，新增當下沒有出場中的人，休息次數會是 0
		expect(byName.get("新人")).toMatchObject({ isActive: true, restCount: 3 });
	});

	it("在對戰頁取消點名時名單與空白狀態不變", async () => {
		const user = userEvent.setup();
		render(<MatchmakerPage />);
		await openPreview(user, "1. 甲\n2. 乙");

		await user.click(screen.getByRole("button", { name: rollCallText.cancel }));

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(storedPlayers()).toEqual([]);
		expect(screen.getByRole("button", { name: rollCallText.trigger })).not.toBeNull();
		expect(screen.getByRole("link", { name: stageText.addPlayers })).not.toBeNull();
	});
});
