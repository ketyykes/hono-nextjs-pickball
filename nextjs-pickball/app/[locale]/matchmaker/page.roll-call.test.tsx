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

const loggedInSession = {
	status: "ready",
	authEnabled: true,
	user: { id: "u1", email: "a@example.com", name: "A" },
	refresh: vi.fn(),
} as const;

const PLAYERS_PATH = "/api/matchmaker/players";
const ROUND_PATH = "/api/matchmaker/round";
const SLOTS_PATH = "/api/matchmaker/slots";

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

interface CloudRow<T> {
	data: T;
	version: number;
}

/**
 * 雲端夾具：以記憶體保存名單與回合，PUT 成功時存入並回 version + 1。
 * holdPlayerPuts 時名單的 PUT 先不回應，由 releasePlayers() 一次放行。
 */
function stubCloud(options: { players?: Player[]; holdPlayerPuts?: boolean } = {}) {
	const players = new Map<string, CloudRow<Player>>(
		(options.players ?? []).map((player) => [player.id, { data: player, version: 1 }]),
	);
	let round: CloudRow<Round | null> = { data: null, version: 0 };
	let isHolding = options.holdPlayerPuts ?? false;
	const heldPuts: Array<() => void> = [];
	const playerPutIds: string[] = [];
	const unexpected: string[] = [];

	function respond(body: unknown): Response {
		return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
	}

	vi.stubGlobal(
		"fetch",
		vi.fn<typeof fetch>((input, init) => {
			const url = String(input);
			const method = init?.method ?? "GET";
			if (method === "GET" && url === PLAYERS_PATH) {
				return Promise.resolve(respond({ items: [...players.values()] }));
			}
			if (method === "GET" && url === ROUND_PATH) return Promise.resolve(respond(round));
			if (method === "GET" && url === SLOTS_PATH) return Promise.resolve(respond({ items: [] }));
			if (method === "PUT" && url === ROUND_PATH) {
				const body = JSON.parse(String(init?.body)) as CloudRow<Round>;
				round = { data: body.data, version: body.version + 1 };
				return Promise.resolve(respond(round));
			}
			if (method === "PUT" && url.startsWith(`${PLAYERS_PATH}/`)) {
				const id = decodeURIComponent(url.slice(PLAYERS_PATH.length + 1));
				const body = JSON.parse(String(init?.body)) as CloudRow<Player>;
				playerPutIds.push(id);
				const save = (): Response => {
					const row = { data: body.data, version: body.version + 1 };
					players.set(id, row);
					return respond(row);
				};
				if (!isHolding) return Promise.resolve(save());
				return new Promise((resolve) => heldPuts.push(() => resolve(save())));
			}
			unexpected.push(`${method} ${url}`);
			return Promise.reject(new Error(`unexpected fetch: ${method} ${url}`));
		}),
	);

	return {
		playerPutIds,
		unexpected,
		round: () => round.data,
		savedPlayerNames: () => [...players.values()].map((row) => row.data.name),
		releasePlayers: () => {
			isHolding = false;
			for (const release of heldPuts.splice(0)) release();
		},
	};
}

async function waitForSynced(): Promise<void> {
	await waitFor(() => expect(screen.getByRole("main").getAttribute("data-sync-status")).toBe("synced"));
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

describe("雲端模式在對戰頁點名", () => {
	it("雲端模式點名後立刻建立第一輪，回合先送達時重新載入仍一致", async () => {
		const user = userEvent.setup();
		vi.mocked(useSession).mockReturnValue(loggedInSession);
		const cloud = stubCloud({ holdPlayerPuts: true });
		const { unmount } = render(<MatchmakerPage />);
		await waitForSynced();

		await rollCall(user, "1. 甲\n2. 乙\n3. 丙");
		await user.click(await screen.findByRole("button", { name: stageText.createFirstRound }));

		// 回合已存入雲端，名單的 PUT 都還沒回應
		await waitFor(() => expect(cloud.round()).not.toBeNull());
		expect(cloud.savedPlayerNames()).toEqual([]);
		expect(cloud.playerPutIds).toHaveLength(3);
		expect(playerIdsOf(cloud.round())).toEqual([...cloud.playerPutIds].sort());
		const savedRound = cloud.round();

		cloud.releasePlayers();
		await waitFor(() => expect(cloud.savedPlayerNames().sort()).toEqual(["甲", "乙", "丙"].sort()));
		await waitForSynced();
		unmount();
		render(<MatchmakerPage />);
		await waitForSynced();

		const main = screen.getByRole("main");
		for (const name of ["甲", "乙", "丙"]) {
			expect(main.textContent).toContain(name);
		}
		expect(screen.queryByTestId("empty-stage")).toBeNull();
		expect(cloud.round()).toEqual(savedRound);
		expect(cloud.unexpected).toEqual([]);
	});
});
