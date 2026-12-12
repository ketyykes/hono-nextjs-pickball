// app/[locale]/matchmaker/players/page.roll-call.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Player } from "@pickball/core/matchmaker/types";
import { useSession } from "@/hooks/useSession";
import { ROSTER_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import zhTW from "@/messages/zh-TW.json";
import PlayersPage from "./page";

vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));

const text = zhTW.players.rollCall;
const PLAYERS_PATH = "/api/matchmaker/players";
const NOW = "2026-12-12T00:00:00.000Z";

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
		createdAt: NOW,
		...overrides,
	};
}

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

function jsonResponse(status: number, body: unknown): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

function listBody(entries: Array<[Player, number]>) {
	return { items: entries.map(([data, version]) => ({ data, version })) };
}

/** 雲端夾具：GET 依序回傳各份名單（最後一份重複使用）；PUT 依 id 回 200（version + 1）或指定的狀態。 */
function stubCloud(options: {
	lists: Array<Array<[Player, number]>>;
	putStatusById?: Record<string, number>;
}) {
	let getCount = 0;
	const fetchMock = vi.fn<typeof fetch>((input, init) => {
		const url = String(input);
		const method = init?.method ?? "GET";
		if (method === "GET" && url === PLAYERS_PATH) {
			const list = options.lists[Math.min(getCount, options.lists.length - 1)];
			getCount += 1;
			return Promise.resolve(jsonResponse(200, listBody(list)));
		}
		if (method === "PUT" && url.startsWith(`${PLAYERS_PATH}/`)) {
			const id = decodeURIComponent(url.slice(PLAYERS_PATH.length + 1));
			const status = options.putStatusById?.[id] ?? 200;
			if (status !== 200) return Promise.resolve(jsonResponse(status, {}));
			const { data, version } = JSON.parse(String(init?.body));
			return Promise.resolve(jsonResponse(200, { data, version: version + 1 }));
		}
		return Promise.reject(new Error(`unexpected fetch: ${method} ${url}`));
	});
	vi.stubGlobal("fetch", fetchMock);
	return fetchMock;
}

function putCalls(fetchMock: ReturnType<typeof stubCloud>) {
	return fetchMock.mock.calls
		.filter(([, init]) => init?.method === "PUT")
		.map(([input, init]) => ({ path: String(input), body: JSON.parse(String(init?.body)) }));
}

function storedPlayers(): Player[] {
	return JSON.parse(localStorage.getItem(ROSTER_STORAGE_KEY) ?? "{}").players;
}

async function rollCall(user: ReturnType<typeof userEvent.setup>, value: string) {
	await user.click(await screen.findByRole("button", { name: text.trigger }));
	fireEvent.change(screen.getByLabelText(text.textLabel), { target: { value } });
	await user.click(screen.getByRole("button", { name: text.preview }));
	await user.click(screen.getByRole("button", { name: text.confirm }));
}

beforeEach(() => {
	localStorage.clear();
	vi.mocked(useSession).mockReturnValue(guestSession);
});

afterEach(() => {
	vi.unstubAllGlobals();
	localStorage.clear();
});

describe("參賽者頁的接龍點名", () => {
	it("本機模式點名後名單與 LocalStorage 依預覽更新，新參賽者的休息次數取點名後出場中者的最小值", async () => {
		const user = userEvent.setup();
		const roster = [
			makePlayer("A", { restCount: 4 }),
			makePlayer("B", { restCount: 6 }),
			makePlayer("C", { restCount: 2 }),
			makePlayer("D", { isActive: false, restCount: 1 }),
		];
		localStorage.setItem(ROSTER_STORAGE_KEY, JSON.stringify({ version: 1, players: roster }));
		render(<PlayersPage />);

		await rollCall(user, "1. A\n2. B\n3. D\n4. 新人");

		await waitFor(() => expect(storedPlayers()).toHaveLength(5));
		const byName = new Map(storedPlayers().map((player) => [player.name, player]));
		expect(byName.get("C")).toMatchObject({ isActive: false });
		expect(byName.get("D")).toMatchObject({ isActive: true, restCount: 4 });
		expect(byName.get("新人")).toMatchObject({ isActive: true, gender: "other", rating: 3, restCount: 4 });
		// 畫面與儲存一致：五張卡片
		for (const name of ["A", "B", "C", "D", "新人"]) {
			expect(screen.getByText(name)).not.toBeNull();
		}
		expect(screen.getByText(zhTW.players.page.count.replace("{count}", "5"))).not.toBeNull();
	});

	it("名單為空時仍可點名並新增所有名字", async () => {
		const user = userEvent.setup();
		render(<PlayersPage />);

		await rollCall(user, "1. 甲\n2. 乙");

		await waitFor(() => expect(storedPlayers()).toHaveLength(2));
		const [first, second] = storedPlayers();
		expect([first.name, second.name]).toEqual(["甲", "乙"]);
		expect([first.restCount, second.restCount]).toEqual([0, 0]);
		expect(first.colorFrom).not.toBe(second.colorFrom);
	});

	it("雲端模式點名以逐筆 PUT 送出狀態變更與新增", async () => {
		const user = userEvent.setup();
		vi.mocked(useSession).mockReturnValue(loggedInSession);
		const fetchMock = stubCloud({
			lists: [
				[
					[makePlayer("A", { restCount: 3 }), 1],
					[makePlayer("B", { isActive: false, restCount: 1 }), 2],
					[makePlayer("C", { restCount: 5 }), 4],
				],
			],
		});
		render(<PlayersPage />);
		await waitFor(() => expect(screen.getByRole("main").getAttribute("data-sync-status")).toBe("synced"));

		await rollCall(user, "1. A\n2. B\n3. 新人");

		await waitFor(() => expect(putCalls(fetchMock)).toHaveLength(3));
		await waitFor(() => expect(screen.getByRole("main").getAttribute("data-sync-status")).toBe("synced"));
		const puts = putCalls(fetchMock);
		const byPath = new Map(puts.map((call) => [call.path, call.body]));
		expect(byPath.get(`${PLAYERS_PATH}/B`)).toMatchObject({
			version: 2,
			data: { isActive: true, restCount: 3 },
		});
		expect(byPath.get(`${PLAYERS_PATH}/C`)).toMatchObject({ version: 4, data: { isActive: false } });
		const added = puts.find((call) => call.body.data.name === "新人");
		expect(added?.body).toMatchObject({ version: 0, data: { restCount: 3 } });
		expect(puts.every((call) => call.path !== `${PLAYERS_PATH}/import`)).toBe(true);
		expect(fetchMock.mock.calls.some(([input]) => String(input).includes("/players/import"))).toBe(false);
	});

	it("雲端模式點名的 PUT 回 409 時重新載入名單並回報衝突", async () => {
		const user = userEvent.setup();
		vi.mocked(useSession).mockReturnValue(loggedInSession);
		stubCloud({
			lists: [
				[
					[makePlayer("A", { restCount: 3 }), 1],
					[makePlayer("B", { isActive: false, restCount: 1 }), 2],
					[makePlayer("C", { restCount: 5 }), 4],
				],
				[
					[makePlayer("A", { restCount: 3 }), 1],
					[makePlayer("B", { isActive: false, restCount: 1 }), 2],
					[makePlayer("C", { restCount: 5 }), 5],
					[makePlayer("雲端另一台新增"), 1],
				],
			],
			putStatusById: { C: 409 },
		});
		render(<PlayersPage />);
		await waitFor(() => expect(screen.getByRole("main").getAttribute("data-sync-status")).toBe("synced"));

		await rollCall(user, "1. A\n2. B\n3. 新人");

		await waitFor(() => expect(screen.getByRole("main").getAttribute("data-sync-status")).toBe("conflict"));
		// 名單等於第二次 GET：有另一台新增的人，點名新增的人不在
		await waitFor(() => expect(screen.queryByText("雲端另一台新增")).not.toBeNull());
		expect(screen.queryByText("新人")).toBeNull();
		expect(screen.getByText(zhTW.players.page.count.replace("{count}", "4"))).not.toBeNull();
	});
});
