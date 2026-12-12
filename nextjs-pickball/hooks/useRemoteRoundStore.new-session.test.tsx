import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import * as roundModule from "@pickball/core/matchmaker/round";
import { createRound } from "@pickball/core/matchmaker/round";
import type { Round } from "@pickball/core/matchmaker/round-types";
import type { Player } from "@pickball/core/matchmaker/types";
import type { MatchSlot } from "@pickball/core/api/round";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import { useRemoteRoundStore } from "./useRemoteRoundStore";
import type { SyncStatus } from "@/lib/sync/sync-status";

vi.mock("@pickball/core/matchmaker/round", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@pickball/core/matchmaker/round")>();
	return { ...actual, createRound: vi.fn(actual.createRound) };
});

const ROUND_PATH = "/api/matchmaker/round";
const SLOTS_PATH = "/api/matchmaker/slots";
const NEW_SESSION_PATH = "/api/matchmaker/new-session";
const NOW = "2026-10-23T00:00:00.000Z";

function makePlayer(id: string, overrides: Partial<Player> = {}): Player {
	return {
		id,
		name: `球員${id}`,
		gender: "male",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-08-15T00:00:00.000Z",
		...overrides,
	};
}

function makePlayers(count: number, overrides: Partial<Player> = {}): Player[] {
	return Array.from({ length: count }, (_, index) => makePlayer(`p${index + 1}`, overrides));
}

function buildRound(players: Player[]): Round {
	const result = createRound({
		players,
		format: "doubles",
		courtCount: 1,
		previousRound: null,
		now: NOW,
		newMatchId: () => "m1",
	});
	if (!result.ok) throw new Error("測試前置失敗：createRound 未成功");
	return result.round;
}

function makeSlot(matchId: string): MatchSlot {
	return { ...createInitialState(), matchId };
}

function jsonResponse(status: number, body: unknown): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

type Handler = () => Promise<Response>;

/** 依「方法 + 路徑」分開排隊；沒有預期到的請求記錄下來，afterEach 一律斷言為空。 */
const routes = new Map<string, Handler[]>();
let unexpected: string[] = [];
const fetchMock = vi.fn<typeof fetch>((input, init) => {
	const key = `${init?.method ?? "GET"} ${String(input)}`;
	const handler = routes.get(key)?.shift();
	if (handler === undefined) {
		unexpected.push(key);
		return Promise.reject(new Error(`unexpected fetch: ${key}`));
	}
	return handler();
});

function route(method: string, path: string, handler: Handler): void {
	const key = `${method} ${path}`;
	routes.set(key, [...(routes.get(key) ?? []), handler]);
}

function on(method: string, path: string, status: number, body: unknown = {}): void {
	route(method, path, () => Promise.resolve(jsonResponse(status, body)));
}

/** 手動決定何時回應的請求，用來觀察「在途」期間的狀態。 */
function onDeferred(method: string, path: string): { release: (status: number, body: unknown) => void } {
	let resolveResponse: (response: Response) => void = () => {};
	route(method, path, () => {
		return new Promise<Response>((resolve) => {
			resolveResponse = resolve;
		});
	});
	return {
		release(status, body) {
			resolveResponse(jsonResponse(status, body));
		},
	};
}

function onLoad(round: Round | null, version: number, slots: MatchSlot[] = []): void {
	on("GET", ROUND_PATH, 200, { data: round, version });
	on("GET", SLOTS_PATH, 200, { items: slots.map((data) => ({ data, version: 1 })) });
}

function callsOf(method: string, path: string) {
	return fetchMock.mock.calls.filter(
		([input, init]) => String(input) === path && (init?.method ?? "GET") === method,
	);
}

async function mountSynced(round: Round | null, version: number, slots: MatchSlot[], players: Player[]) {
	const updatePlayer = vi.fn();
	const applyRemotePlayers = vi.fn();
	const reloadRemotePlayers = vi.fn();
	onLoad(round, version, slots);
	const rendered = renderHook(() =>
		useRemoteRoundStore({
			enabled: true,
			userId: "user-a",
			players,
			updatePlayer,
			applyRemotePlayers,
			reloadRemotePlayers,
			onUnauthorized: vi.fn(),
		}),
	);
	await waitFor(() => expect(rendered.result.current.syncStatus).toBe("synced" satisfies SyncStatus));
	return { ...rendered, updatePlayer, applyRemotePlayers, reloadRemotePlayers };
}

beforeEach(() => {
	routes.clear();
	unexpected = [];
	fetchMock.mockClear();
	localStorage.clear();
	vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
	expect(unexpected).toEqual([]);
});

describe("useRemoteRoundStore 的開新球聚", () => {
	it("雲端模式開新球聚後畫面立即沒有回合，成功後清除分槽並以回應的名單更新休息次數", async () => {
		const players = makePlayers(4, { restCount: 2 });
		const round = buildRound(players);
		const { result, applyRemotePlayers } = await mountSynced(round, 4, [makeSlot("m1")], players);
		expect(result.current.round).not.toBeNull();
		expect(Object.keys(result.current.remoteMatchSlots ?? {})).toEqual(["m1"]);

		const deferred = onDeferred("POST", NEW_SESSION_PATH);
		act(() => {
			result.current.startNewSession();
		});
		// 請求尚未完成，畫面就已沒有回合
		expect(result.current.round).toBeNull();
		await waitFor(() => expect(callsOf("POST", NEW_SESSION_PATH)).toHaveLength(1));

		const responsePlayers = [
			{ data: makePlayer("p1", { restCount: 0 }), version: 6 },
			{ data: makePlayer("p2", { restCount: 0 }), version: 6 },
		];
		deferred.release(200, { players: responsePlayers });

		await waitFor(() => expect(result.current.remoteMatchSlots).toEqual({}));
		await waitFor(() => expect(result.current.syncStatus).toBe("synced"));
		expect(result.current.round).toBeNull();
		expect(applyRemotePlayers).toHaveBeenCalledTimes(1);
		expect(applyRemotePlayers).toHaveBeenCalledWith(responsePlayers);
	});

	it("雲端模式開新球聚遇到 409 時重新載入回合與名單", async () => {
		const players = makePlayers(4, { restCount: 2 });
		const round = buildRound(players);
		const { result, reloadRemotePlayers, applyRemotePlayers } = await mountSynced(
			round,
			4,
			[makeSlot("m1")],
			players,
		);
		fetchMock.mockClear();

		on("POST", NEW_SESSION_PATH, 409);
		onLoad(null, 7);
		act(() => {
			result.current.startNewSession();
		});

		await waitFor(() => expect(result.current.syncStatus).toBe("conflict"));
		expect(callsOf("GET", ROUND_PATH)).toHaveLength(1);
		expect(callsOf("GET", SLOTS_PATH)).toHaveLength(1);
		expect(reloadRemotePlayers).toHaveBeenCalledTimes(1);
		expect(applyRemotePlayers).not.toHaveBeenCalled();
	});

	it("開新球聚尚未成功前產生本輪，以休息次數全為 0 的名單計算", async () => {
		const players = makePlayers(5, { restCount: 4 });
		const round = buildRound(players);
		const { result } = await mountSynced(round, 4, [], players);

		onDeferred("POST", NEW_SESSION_PATH);
		act(() => {
			result.current.startNewSession();
		});
		const spy = vi.mocked(roundModule.createRound);
		spy.mockClear();
		act(() => {
			result.current.generateRound({ format: "doubles", courtCount: 1 });
		});

		expect(spy).toHaveBeenCalledTimes(1);
		const passed = spy.mock.calls[0][0].players;
		expect(passed).toHaveLength(5);
		expect(passed.map((player) => player.restCount)).toEqual([0, 0, 0, 0, 0]);
		// 開新球聚尚未送達，回合 PUT 不得先送出
		expect(callsOf("PUT", ROUND_PATH)).toHaveLength(0);
	});
});
