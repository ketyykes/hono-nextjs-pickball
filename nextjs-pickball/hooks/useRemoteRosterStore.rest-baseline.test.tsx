import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { Player } from "@pickball/core/matchmaker/types";
import { useRemoteRosterStore } from "./useRemoteRosterStore";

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

function jsonResponse(status: number, body: unknown): Response {
	return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
	fetchMock.mockReset();
	localStorage.clear();
	vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe("useRemoteRosterStore 的休息次數基準", () => {
	it("雲端模式恢復出場以提升後的休息次數送出 PUT", async () => {
		const players: Array<[Player, number]> = [
			[makePlayer("p1", { restCount: 0, isActive: false }), 3],
			[makePlayer("p2", { restCount: 3 }), 3],
			[makePlayer("p3", { restCount: 5 }), 3],
		];
		fetchMock.mockImplementation((_input, init) => {
			if ((init?.method ?? "GET") === "PUT") {
				const { data, version } = JSON.parse(String(init?.body));
				return Promise.resolve(jsonResponse(200, { data, version: version + 1 }));
			}
			return Promise.resolve(jsonResponse(200, { items: players.map(([data, version]) => ({ data, version })) }));
		});
		const { result } = renderHook(() =>
			useRemoteRosterStore({ enabled: true, userId: "user-a", onUnauthorized: vi.fn() }),
		);
		await waitFor(() => expect(result.current.syncStatus).toBe("synced"));

		act(() => {
			result.current.togglePlayerActive("p1");
		});

		expect(result.current.players[0]).toMatchObject({ id: "p1", isActive: true, restCount: 3 });
		const puts = () => fetchMock.mock.calls.filter(([, init]) => init?.method === "PUT");
		await waitFor(() => expect(puts()).toHaveLength(1));
		expect(puts()[0][0]).toBe("/api/matchmaker/players/p1");
		const body = JSON.parse(String(puts()[0][1]?.body));
		expect(body.data).toMatchObject({ restCount: 3, isActive: true });
		expect(body.version).toBe(3);
		await waitFor(() => expect(result.current.syncStatus).toBe("synced"));
	});
});
