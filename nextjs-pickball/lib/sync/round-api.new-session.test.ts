import { afterEach, describe, expect, it, vi } from "vitest";
import type { Player } from "@pickball/core/matchmaker/types";
import { startRemoteNewSession } from "./round-api";

const PLAYER: Player = {
	id: "p1",
	name: "小明",
	gender: "male",
	colorFrom: "#0E6B63",
	colorTo: "#134E4A",
	rating: 3,
	restCount: 0,
	gamesPlayed: 0,
	isActive: true,
	createdAt: "2026-08-15T00:00:00.000Z",
};

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("startRemoteNewSession", () => {
	it("startRemoteNewSession 以 POST 呼叫開新球聚端點並帶預期帳號標頭", async () => {
		const body = { players: [{ data: PLAYER, version: 2 }] };
		const fetchMock = vi.fn<typeof fetch>(() =>
			Promise.resolve(
				new Response(JSON.stringify(body), {
					status: 200,
					headers: { "Content-Type": "application/json" },
				}),
			),
		);
		vi.stubGlobal("fetch", fetchMock);

		const result = await startRemoteNewSession("u1");

		expect(fetchMock).toHaveBeenCalledTimes(1);
		const [input, init] = fetchMock.mock.calls[0];
		expect(String(input).endsWith("/api/matchmaker/new-session")).toBe(true);
		expect(init?.method).toBe("POST");
		expect(new Headers(init?.headers).get("X-Expected-User-Id")).toBe("u1");
		expect(init?.body).toBeUndefined();
		expect(result.kind).toBe("ok");
		if (result.kind === "ok") {
			expect(result.value?.players).toEqual(body.players);
		}
	});
});
