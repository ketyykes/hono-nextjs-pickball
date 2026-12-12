import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchLiveBoard } from "./board-api";

const TOKEN = "abc_DEF-0123456789abcdefghijklmnopqrstuvwxy";

const BOARD = {
	expiresAt: "2026-12-12T12:00:00.000Z",
	players: [{ name: "小明", colorFrom: "#0E6B63", colorTo: "#134E4A" }],
	round: null,
	nextUp: [],
};

function json(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("board-api", () => {
	it("讀取看板以 POST 送出分享碼、不帶 cookie 與預期帳號標頭，並依回應分類", async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(json({ board: BOARD }))
			.mockResolvedValueOnce(json({ error: "LIVE_BOARD_UNAVAILABLE" }, 404))
			.mockResolvedValueOnce(json({ error: "INTERNAL" }, 500))
			// 多出強度欄位的回應不符 strict schema，必須視為失敗而不是照單全收
			.mockResolvedValueOnce(json({ board: { ...BOARD, players: [{ ...BOARD.players[0], rating: 3.7 }] } }))
			.mockRejectedValueOnce(new TypeError("network"));
		vi.stubGlobal("fetch", fetchMock);

		const results = [];
		for (let i = 0; i < 5; i += 1) results.push(await fetchLiveBoard(TOKEN));

		expect(results).toEqual([{ kind: "ok", board: BOARD }, { kind: "unavailable" }, { kind: "failed" }, { kind: "failed" }, { kind: "failed" }]);

		expect(fetchMock).toHaveBeenCalledTimes(5);
		for (const [input, init] of fetchMock.mock.calls) {
			expect(String(input).endsWith("/api/live-board")).toBe(true);
			expect(init?.method).toBe("POST");
			expect(init?.credentials).toBe("omit");
			expect(init?.body).toBe(JSON.stringify({ token: TOKEN }));
			expect(new Headers(init?.headers).has("x-expected-user-id")).toBe(false);
		}
	});
});
