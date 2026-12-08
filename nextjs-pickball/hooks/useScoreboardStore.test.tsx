import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { StrictMode } from "react";
import { renderHook, act } from "@testing-library/react";
import { useScoreboardStore, type ScoreboardBindingStatus } from "./useScoreboardStore";
import { STORAGE_KEY } from "@/lib/scoreboard/storage";
import { MATCH_SLOTS_KEY, readMatchSlot, writeMatchSlot } from "@/lib/scoreboard/match-slots";
import { readRound, writeRound } from "@/lib/matchmaker/round-storage";
import { ROUND_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import type { Round } from "@pickball/core/matchmaker/round-types";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import { waitFor } from "@testing-library/react";
import { useSession } from "@/hooks/useSession";

// 預設回本機模式的快照（訪客、auth 停用），既有 it 因此不受選擇器影響；
// 雲端選擇器的 it 各自以 mockReturnValue 覆寫。
vi.mock("@/hooks/useSession", () => ({
	useSession: vi.fn(() => ({
		status: "ready",
		authEnabled: false,
		user: null,
		refresh: vi.fn(),
	})),
}));

describe("useScoreboardStore", () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it("初始 state 為 createInitialState 結果", () => {
		const { result } = renderHook(() => useScoreboardStore());
		const [state] = result.current;
		expect(state.mode).toBe("doubles");
		expect(state.scores).toEqual({ us: 0, them: 0 });
	});

	it("dispatch RALLY_WON 後 state 與 localStorage 都更新", () => {
		const { result } = renderHook(() => useScoreboardStore());
		act(() => {
			result.current[1]({ type: "RALLY_WON", winner: "us" });
		});
		expect(result.current[0].scores.us).toBe(1);
		const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
		expect(stored.scores.us).toBe(1);
	});

	it("已存在 localStorage 資料時，mount 後會 hydrate", () => {
		const seed = {
			mode: "singles",
			scores: { us: 5, them: 3 },
			servingTeam: "us",
			serverNumber: 1,
			isFirstServiceOfGame: false,
			history: [
				{ type: "RALLY_WON", winner: "us" },
				{ type: "RALLY_WON", winner: "us" },
			],
			status: "playing",
			winner: null,
			firstServer: "us",
		};
		localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
		const { result } = renderHook(() => useScoreboardStore());
		// useEffect 在 first render 後 sync 執行
		expect(result.current[0].scores).toEqual({ us: 5, them: 3 });
		expect(result.current[0].status).toBe("playing");
	});

	it("UNDO 後 localStorage 同步退回上一手，不會殘留已撤銷的比分", () => {
		const { result } = renderHook(() => useScoreboardStore());
		act(() => {
			result.current[1]({ type: "RALLY_WON", winner: "us" });
		});
		act(() => {
			result.current[1]({ type: "RALLY_WON", winner: "us" });
		});
		expect(result.current[0].scores.us).toBe(2);

		act(() => {
			result.current[1]({ type: "UNDO" });
		});

		expect(result.current[0].scores.us).toBe(1);
		// write effect 必須跟著 UNDO 重跑：若只在得分時寫入，重整後會讀回已撤銷的 2 分
		const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
		expect(stored.scores.us).toBe(1);
		expect(stored.history).toHaveLength(1);
	});

	it("localStorage 資料 schema 損壞時保持初始 state，並清掉損壞資料", () => {
		const corrupted = JSON.stringify({ mode: "invalid", scores: "nope" });
		localStorage.setItem(STORAGE_KEY, corrupted);
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

		const { result } = renderHook(() => useScoreboardStore());

		// 損壞資料不得被 HYDRATE 進 state
		expect(result.current[0].scores).toEqual({ us: 0, them: 0 });
		expect(result.current[0].status).toBe("setup");
		expect(localStorage.getItem(STORAGE_KEY)).not.toBe(corrupted);
		warnSpy.mockRestore();
	});

	it("未帶 matchId 時沿用獨立槽且不觸碰分槽 key", () => {
		const seed = {
			mode: "singles",
			scores: { us: 5, them: 3 },
			servingTeam: "us",
			serverNumber: 1,
			isFirstServiceOfGame: false,
			history: [{ type: "RALLY_WON", winner: "us" }],
			status: "playing",
			winner: null,
			firstServer: "us",
			targetScore: 11,
			matchId: null,
			courtNumber: null,
		};
		localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));

		const getItemSpy = vi.spyOn(localStorage, "getItem");
		const setItemSpy = vi.spyOn(localStorage, "setItem");

		const { result } = renderHook(() => useScoreboardStore());
		const [state, dispatch, bindingStatus] = result.current;

		expect(state.scores).toEqual({ us: 5, them: 3 });
		expect(state.matchId).toBeNull();
		expect(bindingStatus).toBe("standalone");

		act(() => {
			dispatch({ type: "RALLY_WON", winner: "us" });
		});

		// 分槽 key 全程未被讀寫，證明未帶 matchId 時完全不碰分槽儲存區
		expect(getItemSpy.mock.calls.some(([key]) => key === MATCH_SLOTS_KEY)).toBe(false);
		expect(setItemSpy.mock.calls.some(([key]) => key === MATCH_SLOTS_KEY)).toBe(false);

		getItemSpy.mockRestore();
		setItemSpy.mockRestore();
	});

	it("帶 matchId 時 hydrate 自對應槽且只寫回該槽", () => {
		const m1Seed = {
			mode: "doubles" as const,
			scores: { us: 8, them: 5 },
			servingTeam: "us" as const,
			serverNumber: 2 as const,
			isFirstServiceOfGame: false,
			history: [{ type: "RALLY_WON" as const, winner: "us" as const }],
			status: "playing" as const,
			winner: null,
			firstServer: "us" as const,
			targetScore: 15 as const,
			matchId: "m1",
			courtNumber: null,
			teamPlayers: null,
			scoringMode: "sideOut" as const,
		};
		writeMatchSlot(m1Seed);

		const { result } = renderHook(() => useScoreboardStore("m1"));
		const [state, dispatch, bindingStatus] = result.current;

		expect(state.scores).toEqual({ us: 8, them: 5 });
		expect(state.matchId).toBe("m1");
		expect(bindingStatus).toBe("bound");

		act(() => {
			dispatch({ type: "RALLY_WON", winner: "us" });
		});

		const slots = JSON.parse(localStorage.getItem(MATCH_SLOTS_KEY)!);
		expect(slots.m1.scores).toEqual({ us: 9, them: 5 });
		// 落盤斷言必須到欄位層級：matchId 真的被序列化寫進分槽（見 8-C）
		expect(slots.m1.matchId).toBe("m1");
		expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
	});

	// 帶 matchId 時判定發生在 read effect（paint 之後），若初值直接設為
	// missing，合法綁定場次會先閃一幀「場次已失效」畫面。此 test 在 render 階段
	// （effect 執行前）同步記錄 bindingStatus，藉此驗證首次 render 的暫定值。
	it("帶 matchId 時首次 render 的綁定狀態為 pending 而非 missing", () => {
		writeMatchSlot({ ...createInitialState({ targetScore: 11 }), matchId: "m1" });

		const renderedStatuses: ScoreboardBindingStatus[] = [];
		renderHook(() => {
			const [, , bindingStatus] = useScoreboardStore("m1");
			// 於 render 階段（非 effect）同步記錄，第一筆即為 effect 執行前的暫定值
			renderedStatuses.push(bindingStatus);
			return bindingStatus;
		});

		expect(renderedStatuses[0]).toBe("pending");
	});

	// 補充測試：初值三元的 standalone 半邊若無覆蓋——把初值改為恆 "pending" 後全套仍綠，
	// 因為 read effect 事後補設 standalone 會把它掩蓋掉。規格要求「未帶 matchId 時初值維持
	// standalone 逐字不變」，需要一條在 render 階段（effect 執行前）取值的斷言才釘得住。
	it("未帶 matchId 時首次 render 的綁定狀態為 standalone", () => {
		const renderedStatuses: ScoreboardBindingStatus[] = [];
		renderHook(() => {
			const [, , bindingStatus] = useScoreboardStore();
			// 於 render 階段（非 effect）同步記錄，第一筆即為 effect 執行前的值
			renderedStatuses.push(bindingStatus);
			return bindingStatus;
		});

		expect(renderedStatuses[0]).toBe("standalone");
	});

	it("matchId 無對應槽時回報 missing 且不建立新條目", () => {
		const { result } = renderHook(() => useScoreboardStore("gone"));
		const [, dispatch, bindingStatus] = result.current;

		expect(bindingStatus).toBe("missing");

		act(() => {
			dispatch({ type: "RALLY_WON", winner: "us" });
		});

		expect(localStorage.getItem(MATCH_SLOTS_KEY)).toBeNull();
		expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
	});

	// 補充測試：拿掉 hook 邊界的空字串正規化後若全套仍綠——storage.ts 那一層的正規化
	// 只讓「寫哪個槽」正確，bindingStatus 仍會被判成 bound／missing，使 `/scoreboard?match=` 這種空 query param 顯示
	// 場次失效畫面。正規化在 hook 與 storage 各做一次，兩處都需要各自的偵測力。
	it("matchId 為空字串時沿用獨立槽並回報 standalone", () => {
		const seed = {
			mode: "singles",
			scores: { us: 5, them: 3 },
			servingTeam: "us",
			serverNumber: 1,
			isFirstServiceOfGame: false,
			history: [{ type: "RALLY_WON", winner: "us" }],
			status: "playing",
			winner: null,
			firstServer: "us",
			targetScore: 11,
			matchId: null,
			courtNumber: null,
		};
		localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));

		const { result } = renderHook(() => useScoreboardStore(""));
		const [state, , bindingStatus] = result.current;

		expect(bindingStatus).toBe("standalone");
		expect(state.scores).toEqual({ us: 5, them: 3 });
		expect(state.matchId).toBeNull();
		expect(localStorage.getItem(MATCH_SLOTS_KEY)).toBeNull();
	});

	// 補充測試：「綁定模式下打到 finished、再 UNDO」這條 hook + storage 端到端路徑
	// 若無覆蓋——reducer 層只驗過 UNDO 保留 matchId。下列兩種變異會因此存活／僅由 reducer
	// 單元測試擋下：
	// ① writeMatchSlot 對 finished 狀態誤加早退 guard（待送出清單全部落空）；
	// ② UNDO replay 掉 matchId（同時失去綁定並把整場比賽
	//    寫進獨立槽 scoreboard:current:v1）——hook 層原本沒有第二道防線。
	it("綁定模式下打到結束並 UNDO 後仍只寫回該槽", () => {
		writeMatchSlot({ ...createInitialState({ targetScore: 11 }), matchId: "m1" });

		const { result } = renderHook(() => useScoreboardStore("m1"));
		expect(result.current[2]).toBe("bound");

		// 發球方連得 11 分結束該局（匹克球只有發球方得分）
		for (let i = 0; i < 11; i++) {
			act(() => {
				result.current[1]({ type: "RALLY_WON", winner: "us" });
			});
		}

		const finished = JSON.parse(localStorage.getItem(MATCH_SLOTS_KEY)!);
		expect(result.current[0].status).toBe("finished");
		expect(finished.m1.status).toBe("finished");
		expect(finished.m1.scores).toEqual({ us: 11, them: 0 });
		expect(finished.m1.matchId).toBe("m1");
		expect(localStorage.getItem(STORAGE_KEY)).toBeNull();

		act(() => {
			result.current[1]({ type: "UNDO" });
		});

		const afterUndo = JSON.parse(localStorage.getItem(MATCH_SLOTS_KEY)!);
		expect(afterUndo.m1.scores).toEqual({ us: 10, them: 0 });
		expect(afterUndo.m1.status).toBe("playing");
		// UNDO 以「重建初始 state 後 replay」還原，matchId 必須隨之保留，
		// 否則下一次 write effect 會把整場比賽寫進獨立槽
		expect(afterUndo.m1.matchId).toBe("m1");
		expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
	});

	// 補充測試：read effect cleanup 的 `hasHydratedRef.current = false` 改成 true 後
	// 若全套仍綠——那正是需要守住的 Strict Mode 二次 mount 競態：write effect 會以初始 state（0-0）覆蓋
	// localStorage 中已儲存的進度。既有測試全都在非 Strict Mode 下 render，碰不到這條路徑。
	it("React Strict Mode 二次 mount 不以初始 state 覆蓋既有進度", () => {
		const seed = {
			mode: "singles",
			scores: { us: 5, them: 3 },
			servingTeam: "us",
			serverNumber: 1,
			isFirstServiceOfGame: false,
			history: [{ type: "RALLY_WON", winner: "us" }],
			status: "playing",
			winner: null,
			firstServer: "us",
			targetScore: 11,
			matchId: null,
			courtNumber: null,
		};
		localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));

		const { result } = renderHook(() => useScoreboardStore(), { wrapper: StrictMode });

		expect(result.current[0].scores).toEqual({ us: 5, them: 3 });
		const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
		expect(stored.scores).toEqual({ us: 5, them: 3 });
	});

	it("localStorage 不可用（如私密模式）時 hook 不 throw，仍可正常計分", () => {
		const original = Object.getOwnPropertyDescriptor(
			globalThis,
			"localStorage",
		);
		Object.defineProperty(globalThis, "localStorage", {
			configurable: true,
			get() {
				throw new DOMException("localStorage is not available");
			},
		});

		try {
			// 自證：確認存取真的會拋錯，否則本 test 只是在測正常路徑
			expect(() => window.localStorage).toThrow();

			const { result } = renderHook(() => useScoreboardStore());
			expect(result.current[0].scores).toEqual({ us: 0, them: 0 });

			// 持久化失效不應波及記憶體內的計分行為
			// （winner 取初始發球方 us：匹克球只有發球方得分，接發方贏只會換發）
			act(() => {
				result.current[1]({ type: "RALLY_WON", winner: "us" });
			});
			expect(result.current[0].scores.us).toBe(1);
		} finally {
			if (original) {
				Object.defineProperty(globalThis, "localStorage", original);
			} else {
				Reflect.deleteProperty(globalThis, "localStorage");
			}
		}
	});
});

// 選擇器：依 session 在本機實作與雲端實作之間擇一，並多回傳 syncStatus。
describe("useScoreboardStore 儲存模式選擇器", () => {
	const loggedIn = {
		status: "ready",
		authEnabled: true,
		user: { id: "u1", email: "a@example.com", name: "A" },
		refresh: vi.fn(),
	} as const;
	const fetchMock = vi.fn<typeof fetch>();

	function jsonResponse(body: unknown): Response {
		return new Response(JSON.stringify(body), {
			status: 200,
			headers: { "Content-Type": "application/json" },
		});
	}

	function scoreboardCalls() {
		return fetchMock.mock.calls.filter(([path]) => String(path).startsWith("/api/scoreboard"));
	}

	beforeEach(() => {
		localStorage.clear();
		fetchMock.mockReset();
		vi.stubGlobal("fetch", fetchMock);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.mocked(useSession).mockReturnValue({
			status: "ready",
			authEnabled: false,
			user: null,
			refresh: vi.fn(),
		});
	});

	it("已登入且未帶 matchId 時改用雲端並回傳 syncStatus", async () => {
		vi.mocked(useSession).mockReturnValue(loggedIn);
		// 每次請求都要新的 Response（body 只能讀一次）
		fetchMock.mockImplementation(() =>
			Promise.resolve(
				jsonResponse({
					data: { ...createInitialState(), scores: { us: 4, them: 2 } },
					version: 3,
				}),
			),
		);

		const { result } = renderHook(() => useScoreboardStore(null));

		await waitFor(() => expect(result.current[3]).toBe("synced"));
		expect(result.current[0].scores).toEqual({ us: 4, them: 2 });
		expect(result.current[2]).toBe("standalone");

		// 空字串的 matchId 視為未綁定，同樣走雲端
		fetchMock.mockClear();
		const emptyId = renderHook(() => useScoreboardStore(""));
		await waitFor(() => expect(emptyId.result.current[3]).toBe("synced"));
		expect(scoreboardCalls().length).toBeGreaterThan(0);
		emptyId.unmount();

		// 雲端 GET 回 401 時，選擇器把 session.refresh 交給雲端 hook 呼叫
		const refresh = vi.fn();
		vi.mocked(useSession).mockReturnValue({ ...loggedIn, refresh });
		fetchMock.mockReset();
		fetchMock.mockImplementation(() => Promise.resolve(new Response("{}", { status: 401 })));
		renderHook(() => useScoreboardStore(null));
		await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
	});

	it("session 載入中或訪客時走本機且 syncStatus 為 local", () => {
		const snapshots = [
			{ status: "loading", refresh: vi.fn() },
			{ status: "ready", authEnabled: false, user: null, refresh: vi.fn() },
		] as const;

		for (const snapshot of snapshots) {
			localStorage.clear();
			vi.mocked(useSession).mockReturnValue(snapshot);
			const { result, unmount } = renderHook(() => useScoreboardStore(null));

			act(() => {
				result.current[1]({ type: "RALLY_WON", winner: "us" });
			});

			expect(result.current[3]).toBe("local");
			expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).scores.us).toBe(1);
			expect(scoreboardCalls()).toHaveLength(0);
			unmount();
		}
	});

	it("雲端模式下 dispatch 不寫入 scoreboard:current:v1", async () => {
		vi.mocked(useSession).mockReturnValue(loggedIn);
		fetchMock.mockImplementation((_input, init) => {
			if (init?.method === "PUT") {
				return Promise.resolve(
					jsonResponse({
						data: { ...createInitialState(), scores: { us: 1, them: 0 } },
						version: 1,
					}),
				);
			}
			return Promise.resolve(jsonResponse({ data: null, version: 0 }));
		});

		const { result } = renderHook(() => useScoreboardStore(null));
		await waitFor(() => expect(result.current[3]).toBe("synced"));

		act(() => {
			result.current[1]({ type: "RALLY_WON", winner: "us" });
		});
		await waitFor(() =>
			expect(fetchMock.mock.calls.some(([, init]) => init?.method === "PUT")).toBe(true),
		);
		await waitFor(() => expect(result.current[3]).toBe("synced"));

		expect(result.current[0].scores.us).toBe(1);
		expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
	});

	// regression guard：實作先於測試存在，寫入當下即綠燈
	it("regression guard：帶 matchId 的雲端分槽 GET 回 401 時呼叫 session.refresh", async () => {
		const refresh = vi.fn();
		vi.mocked(useSession).mockReturnValue({ ...loggedIn, refresh });
		fetchMock.mockImplementation(() => Promise.resolve(new Response("{}", { status: 401 })));

		renderHook(() => useScoreboardStore("m1"));

		await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
		expect(fetchMock.mock.calls[0][0]).toBe("/api/matchmaker/slots/m1");
	});

	it("已登入且帶 matchId 時改用雲端分槽且不寫入 scoreboard:matches:v1", async () => {
		vi.mocked(useSession).mockReturnValue(loggedIn);
		const slot = { ...createInitialState({ targetScore: 11 }), matchId: "m1" };
		fetchMock.mockImplementation((_input, init) => {
			if (init?.method === "PUT") {
				return Promise.resolve(
					jsonResponse({ data: { ...slot, scores: { us: 1, them: 0 } }, version: 2 }),
				);
			}
			return Promise.resolve(jsonResponse({ data: slot, version: 1 }));
		});

		const { result } = renderHook(() => useScoreboardStore("m1"));
		await waitFor(() => expect(result.current[2]).toBe("bound"));
		await waitFor(() => expect(result.current[3]).toBe("synced"));

		act(() => {
			result.current[1]({ type: "RALLY_WON", winner: "us" });
		});
		await waitFor(() =>
			expect(fetchMock.mock.calls.some(([, init]) => init?.method === "PUT")).toBe(true),
		);
		await waitFor(() => expect(result.current[3]).toBe("synced"));

		const puts = fetchMock.mock.calls.filter(([, init]) => init?.method === "PUT");
		expect(puts).toHaveLength(1);
		expect(puts[0][0]).toBe("/api/matchmaker/slots/m1");
		expect(result.current[0].scores.us).toBe(1);
		expect(localStorage.getItem(MATCH_SLOTS_KEY)).toBeNull();
		expect(scoreboardCalls()).toHaveLength(0);
	});

	it("選擇器把 session 的 user id 傳給雲端 hook", async () => {
		const sessionOf = (id: string) =>
			({
				status: "ready",
				authEnabled: true,
				user: { id, email: `${id}@example.com`, name: id },
				refresh: vi.fn(),
			}) as const;
		function expectedUsers(pathPrefix: string): Array<string | null> {
			return fetchMock.mock.calls
				.filter(([path]) => String(path).startsWith(pathPrefix))
				.map(([, init]) => new Headers(init?.headers).get("X-Expected-User-Id"));
		}
		const slot = { ...createInitialState(), matchId: "m1" };
		fetchMock.mockImplementation((input) =>
			Promise.resolve(
				jsonResponse(
					String(input).startsWith("/api/matchmaker/slots")
						? { data: slot, version: 1 }
						: { data: null, version: 0 },
				),
			),
		);

		// 獨立計分板：A 載入後換成 B，載入請求的帳號依序為 A、B
		vi.mocked(useSession).mockReturnValue(sessionOf("user-a"));
		const standalone = renderHook(() => useScoreboardStore(null));
		await waitFor(() => expect(standalone.result.current[3]).toBe("synced"));
		expect(expectedUsers("/api/scoreboard")).toEqual(["user-a"]);
		vi.mocked(useSession).mockReturnValue(sessionOf("user-b"));
		standalone.rerender();
		await waitFor(() => expect(expectedUsers("/api/scoreboard")).toEqual(["user-a", "user-b"]));
		standalone.unmount();

		// 場次分槽分支同樣帶帳號
		fetchMock.mockClear();
		vi.mocked(useSession).mockReturnValue(sessionOf("user-a"));
		const bound = renderHook(() => useScoreboardStore("m1"));
		await waitFor(() => expect(bound.result.current[2]).toBe("bound"));
		expect(expectedUsers("/api/matchmaker/slots")).toEqual(["user-a"]);
		vi.mocked(useSession).mockReturnValue(sessionOf("user-b"));
		bound.rerender();
		await waitFor(() =>
			expect(expectedUsers("/api/matchmaker/slots")).toEqual(["user-a", "user-b"]),
		);
		bound.unmount();

		// session 載入中與訪客沒有任何使用者資料請求
		fetchMock.mockClear();
		for (const snapshot of [
			{ status: "loading", refresh: vi.fn() },
			{ status: "ready", authEnabled: false, user: null, refresh: vi.fn() },
		] as const) {
			vi.mocked(useSession).mockReturnValue(snapshot);
			const local = renderHook(() => useScoreboardStore(null));
			local.unmount();
		}
		expect(fetchMock).not.toHaveBeenCalled();
	});

	const pendingSession = {
		status: "loading",
		signedInHint: true,
		hydrated: true,
		refresh: vi.fn(),
	} as const;
	const guestSession = {
		status: "ready",
		authEnabled: true,
		user: null,
		hydrated: true,
		refresh: vi.fn(),
	} as const;

	function seedLocalScoreboard(us: number, them: number): void {
		const seeded = {
			...createInitialState(),
			scores: { us, them },
			isFirstServiceOfGame: false,
		};
		localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
	}

	it("session 等待中時不回傳本機計分且 syncStatus 為 pending，帶 matchId 時綁定狀態為 pending", () => {
		seedLocalScoreboard(5, 3);
		const before = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
		vi.mocked(useSession).mockReturnValue(pendingSession);

		const standalone = renderHook(() => useScoreboardStore(null));
		expect(standalone.result.current[0]).toEqual(createInitialState());
		expect(standalone.result.current[2]).toBe("standalone");
		expect(standalone.result.current[3]).toBe("pending");

		act(() => {
			standalone.result.current[1]({ type: "RALLY_WON", winner: "us" });
		});
		expect(standalone.result.current[0]).toEqual(createInitialState());
		expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual(before);
		standalone.unmount();

		const bound = renderHook(() => useScoreboardStore("m1"));
		expect(bound.result.current[2]).toBe("pending");
		expect(bound.result.current[3]).toBe("pending");
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("本機計分讀入前 syncStatus 為 pending，讀入後為 local", () => {
		vi.mocked(useSession).mockReturnValue(guestSession);
		seedLocalScoreboard(5, 3);

		const seen: Array<[string, number]> = [];
		const standalone = renderHook(() => {
			const [state, , , syncStatus] = useScoreboardStore(null);
			// 於 render 階段（effect 執行前）同步記錄，第一筆即為讀入前的值
			seen.push([syncStatus, state.scores.us]);
			return state;
		});
		expect(seen[0][0]).toBe("pending");
		expect(seen[seen.length - 1]).toEqual(["local", 5]);
		expect(seen).not.toContainEqual(["local", 0]);
		standalone.unmount();

		// 帶 matchId 但沒有對應分槽：讀入後仍為 local，綁定狀態沿用本機判定
		const seenGone: string[] = [];
		const gone = renderHook(() => {
			const store = useScoreboardStore("gone");
			seenGone.push(store[3]);
			return store;
		});
		expect(seenGone[0]).toBe("pending");
		expect(gone.result.current[3]).toBe("local");
		expect(gone.result.current[2]).toBe("missing");
	});

	// Scoreboard 以「state 參考變了」偵測轉換並在 render 中 setState，
	// 等待中回傳的初始狀態若每次 render 都是新物件，會造成無限 render。
	it("session 等待中時多次 render 回傳同一個 state 參考", () => {
		vi.mocked(useSession).mockReturnValue(pendingSession);

		const { result, rerender } = renderHook(() => useScoreboardStore(null));
		const first = result.current[0];
		rerender();

		expect(result.current[0]).toBe(first);
	});

	it("session 無法確認時 syncStatus 為 unavailable 且不回傳本機計分，帶 matchId 時綁定狀態為 pending", () => {
		seedLocalScoreboard(5, 3);
		const before = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
		vi.mocked(useSession).mockReturnValue({
			status: "loading",
			signedInHint: true,
			unavailable: true,
			hydrated: true,
			refresh: vi.fn(),
		});

		const standalone = renderHook(() => useScoreboardStore(null));
		expect(standalone.result.current[0]).toEqual(createInitialState());
		expect(standalone.result.current[2]).toBe("standalone");
		expect(standalone.result.current[3]).toBe("unavailable");

		act(() => {
			standalone.result.current[1]({ type: "RALLY_WON", winner: "us" });
		});
		expect(standalone.result.current[0]).toEqual(createInitialState());
		expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual(before);
		standalone.unmount();

		const bound = renderHook(() => useScoreboardStore("m1"));
		expect(bound.result.current[2]).toBe("pending");
		expect(bound.result.current[3]).toBe("unavailable");
		expect(fetchMock).not.toHaveBeenCalled();
	});
});

// 綁定且尚未開打的計分板頁會重讀本輪設定並對齊（本機讀 localStorage，雲端讀回合 API）。
describe("useScoreboardStore 對齊本輪設定", () => {
	const loggedIn = {
		status: "ready",
		authEnabled: true,
		user: { id: "u1", email: "a@example.com", name: "A" },
		refresh: vi.fn(),
	} as const;
	const fetchMock = vi.fn<typeof fetch>();
	const ROUND_PATH = "/api/matchmaker/round";
	const SLOT_PATH = "/api/matchmaker/slots/m1";

	function makeRound(
		matchIds: string[],
		targetScore: 11 | 15 | 21,
		scoringMode: "sideOut" | "rally",
	): Round {
		return {
			roundNumber: 1,
			createdAt: "2026-08-27T00:00:00.000Z",
			format: "doubles",
			courtCount: matchIds.length,
			targetScore,
			scoringMode,
			matches: matchIds.map((id, index) => ({
				id,
				courtNumber: index + 1,
				format: "doubles" as const,
				doublesComposition: "general" as const,
				teams: [
					{ playerIds: ["p1", "p2"], rating: 1000 },
					{ playerIds: ["p3", "p4"], rating: 1000 },
				] as [
					{ playerIds: string[]; rating: number },
					{ playerIds: string[]; rating: number },
				],
				status: "pending" as const,
				scores: null,
				winner: null,
				completedAt: null,
				playerRatings: [],
			})),
			restingPlayerIds: [],
			seenSignatures: { teammateKeys: [], opponentKeys: [], fullMatchKeys: [] },
			timer: null,
		};
	}

	function setupSlot(matchId: string) {
		return {
			...createInitialState({ targetScore: 11, firstServer: "them" }),
			matchId,
		};
	}

	function jsonResponse(body: unknown, status = 200): Response {
		return new Response(JSON.stringify(body), {
			status,
			headers: { "Content-Type": "application/json" },
		});
	}

	function fireRevisit(): void {
		act(() => {
			document.dispatchEvent(new Event("visibilitychange"));
		});
	}

	function fireFocus(): void {
		act(() => {
			window.dispatchEvent(new Event("focus"));
		});
	}

	function fireRoundStorage(): void {
		act(() => {
			window.dispatchEvent(new StorageEvent("storage", { key: ROUND_STORAGE_KEY }));
		});
	}

	function callsTo(path: string, method: string) {
		return fetchMock.mock.calls.filter(
			([input, init]) => String(input) === path && (init?.method ?? "GET") === method,
		);
	}

	async function settle(ms = 50): Promise<void> {
		await act(async () => {
			await new Promise((resolve) => setTimeout(resolve, ms));
		});
	}

	beforeEach(() => {
		localStorage.clear();
		fetchMock.mockReset();
		vi.stubGlobal("fetch", fetchMock);
		Object.defineProperty(document, "visibilityState", {
			configurable: true,
			get: () => "visible",
		});
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		Reflect.deleteProperty(document, "visibilityState");
		vi.mocked(useSession).mockReturnValue({
			status: "ready",
			authEnabled: false,
			user: null,
			refresh: vi.fn(),
		});
	});

	it("本機綁定場次載入時依本機回合對齊尚未開打的槽並寫回分槽", () => {
		writeMatchSlot(setupSlot("m1"));
		writeRound(makeRound(["m1"], 15, "rally"));

		const { result } = renderHook(() => useScoreboardStore("m1"));

		expect(result.current[2]).toBe("bound");
		const stored = readMatchSlot("m1");
		for (const aligned of [result.current[0], stored]) {
			expect(aligned?.targetScore).toBe(15);
			expect(aligned?.scoringMode).toBe("rally");
			expect(aligned?.serverNumber).toBe(1);
			expect(aligned?.firstServer).toBe("them");
			expect(aligned?.status).toBe("setup");
		}
	});

	it("本機綁定場次在頁面重新可見、取得焦點或其他分頁改了回合時對齊", () => {
		writeMatchSlot(setupSlot("m1"));
		writeRound(makeRound(["m1"], 11, "sideOut"));
		const { result } = renderHook(() => useScoreboardStore("m1"));
		expect(result.current[2]).toBe("bound");
		expect(result.current[0].targetScore).toBe(11);

		writeRound(makeRound(["m1"], 15, "sideOut"));
		fireRevisit();
		expect(result.current[0].targetScore).toBe(15);
		expect(result.current[0].scoringMode).toBe("sideOut");
		expect(readMatchSlot("m1")?.targetScore).toBe(15);

		writeRound(makeRound(["m1"], 15, "rally"));
		fireFocus();
		expect(result.current[0].targetScore).toBe(15);
		expect(result.current[0].scoringMode).toBe("rally");
		expect(readMatchSlot("m1")?.scoringMode).toBe("rally");

		writeRound(makeRound(["m1"], 21, "rally"));
		fireRoundStorage();
		expect(result.current[0].targetScore).toBe(21);
		expect(result.current[0].scoringMode).toBe("rally");
		expect(readMatchSlot("m1")?.targetScore).toBe(21);
		expect(result.current[0].status).toBe("setup");
	});

	it("本機對齊前重讀分槽，分槽已開打或已移除時不對齊也不寫回", () => {
		writeMatchSlot(setupSlot("m1"));
		writeRound(makeRound(["m1"], 11, "sideOut"));
		const { result } = renderHook(() => useScoreboardStore("m1"));
		expect(result.current[2]).toBe("bound");
		expect(result.current[0].status).toBe("setup");

		// 同一文件寫入不觸發 storage 事件，模擬分頁漏收他處開打的事件
		writeMatchSlot({
			...createInitialState({ targetScore: 11 }),
			matchId: "m1",
			status: "playing",
			scores: { us: 3, them: 1 },
		});
		writeRound(makeRound(["m1"], 15, "sideOut"));
		fireRevisit();
		expect(result.current[0].targetScore).toBe(11);
		expect(result.current[0].scoringMode).toBe("sideOut");
		expect(result.current[0].status).toBe("setup");
		const playing = readMatchSlot("m1");
		expect(playing?.status).toBe("playing");
		expect(playing?.targetScore).toBe(11);
		expect(playing?.scores).toEqual({ us: 3, them: 1 });

		localStorage.removeItem(MATCH_SLOTS_KEY);
		writeRound(makeRound(["m1"], 11, "rally"));
		fireFocus();
		expect(result.current[0].targetScore).toBe(11);
		expect(result.current[0].scoringMode).toBe("sideOut");
		expect(result.current[0].status).toBe("setup");
		expect(localStorage.getItem(MATCH_SLOTS_KEY) ?? "").not.toContain("m1");
	});

	// regression guard：現況即不讀回合，加入即綠
	it("已開打、場次失效或獨立計分板時不因本輪設定改變計分狀態也不寫入分槽", () => {
		writeRound(makeRound(["m1", "m2"], 15, "rally"));
		writeMatchSlot({
			...createInitialState({ targetScore: 11 }),
			matchId: "m1",
			status: "playing",
			scores: { us: 3, them: 1 },
		});
		localStorage.setItem(STORAGE_KEY, JSON.stringify(createInitialState({ targetScore: 11 })));
		const standaloneBefore = localStorage.getItem(STORAGE_KEY);

		const playing = renderHook(() => useScoreboardStore("m1"));
		const missing = renderHook(() => useScoreboardStore("m2"));
		const standalone = renderHook(() => useScoreboardStore(null));
		expect(missing.result.current[2]).toBe("missing");

		fireRevisit();
		fireFocus();
		fireRoundStorage();

		expect(playing.result.current[0].status).toBe("playing");
		expect(playing.result.current[0].targetScore).toBe(11);
		expect(playing.result.current[0].scores).toEqual({ us: 3, them: 1 });
		expect(readMatchSlot("m1")?.targetScore).toBe(11);
		expect(readMatchSlot("m1")?.scores).toEqual({ us: 3, them: 1 });
		expect(missing.result.current[2]).toBe("missing");
		expect(readMatchSlot("m2")).toBeNull();
		expect(standalone.result.current[0].targetScore).toBe(11);
		expect(localStorage.getItem(STORAGE_KEY)).toBe(standaloneBefore);
		expect(readRound()?.targetScore).toBe(15);
	});

	it("雲端綁定場次載入後讀取雲端回合並以目前版本寫入對齊後的分槽，且不讀寫本機回合與分槽", async () => {
		vi.mocked(useSession).mockReturnValue(loggedIn);
		// 本機的舊槽與舊回合：雲端模式不得讀來對齊，也不得被改寫
		writeMatchSlot(setupSlot("m1"));
		writeRound(makeRound(["m1"], 21, "sideOut"));
		const localSlotsBefore = localStorage.getItem(MATCH_SLOTS_KEY);
		const localRoundBefore = localStorage.getItem(ROUND_STORAGE_KEY);

		fetchMock.mockImplementation((input, init) => {
			const path = String(input);
			if (path === SLOT_PATH && init?.method === "PUT") {
				return Promise.resolve(jsonResponse({ data: setupSlot("m1"), version: 5 }));
			}
			if (path === SLOT_PATH) {
				return Promise.resolve(jsonResponse({ data: setupSlot("m1"), version: 4 }));
			}
			if (path === ROUND_PATH) {
				return Promise.resolve(
					jsonResponse({ data: makeRound(["m1"], 15, "rally"), version: 2 }),
				);
			}
			return Promise.reject(new Error(`unexpected fetch ${path}`));
		});

		const { result } = renderHook(() => useScoreboardStore("m1"));

		await waitFor(() => expect(callsTo(SLOT_PATH, "PUT")).toHaveLength(1));
		await waitFor(() => expect(result.current[3]).toBe("synced"));
		const put = JSON.parse(String(callsTo(SLOT_PATH, "PUT")[0][1]?.body));
		expect(put.version).toBe(4);
		expect(put.data.targetScore).toBe(15);
		expect(put.data.scoringMode).toBe("rally");
		expect(result.current[0].targetScore).toBe(15);
		expect(result.current[0].scoringMode).toBe("rally");

		expect(callsTo(ROUND_PATH, "GET")).toHaveLength(1);
		expect(new Headers(callsTo(ROUND_PATH, "GET")[0][1]?.headers).get("X-Expected-User-Id")).toBe(
			"u1",
		);
		fireRoundStorage();
		await settle();
		expect(callsTo(ROUND_PATH, "GET")).toHaveLength(1);
		expect(localStorage.getItem(MATCH_SLOTS_KEY)).toBe(localSlotsBefore);
		expect(localStorage.getItem(ROUND_STORAGE_KEY)).toBe(localRoundBefore);
	});

	it("雲端回合讀取在途時開打則不覆寫已開打的分槽，之後也不再讀取回合", async () => {
		vi.mocked(useSession).mockReturnValue(loggedIn);
		// 此 it 以我方先發球，讓一次 RALLY_WON 的比分為 1-0
		const usServeSlot = { ...setupSlot("m1"), firstServer: "us" as const, servingTeam: "us" as const };
		let releaseRound: (response: Response) => void = () => {};
		fetchMock.mockImplementation((input, init) => {
			const path = String(input);
			if (path === SLOT_PATH && init?.method === "PUT") {
				return Promise.resolve(jsonResponse({ data: usServeSlot, version: 5 }));
			}
			if (path === SLOT_PATH) {
				return Promise.resolve(jsonResponse({ data: usServeSlot, version: 4 }));
			}
			if (path === ROUND_PATH) {
				return new Promise<Response>((resolve) => {
					releaseRound = resolve;
				});
			}
			return Promise.reject(new Error(`unexpected fetch ${path}`));
		});

		const { result } = renderHook(() => useScoreboardStore("m1"));
		await waitFor(() => expect(result.current[2]).toBe("bound"));
		// 載入時發出一次回合讀取，且仍在途
		await waitFor(() => expect(callsTo(ROUND_PATH, "GET")).toHaveLength(1));

		act(() => {
			result.current[1]({ type: "RALLY_WON", winner: "us" });
		});
		expect(result.current[0].status).toBe("playing");

		await act(async () => {
			releaseRound(jsonResponse({ data: makeRound(["m1"], 15, "rally"), version: 2 }));
			await new Promise((resolve) => setTimeout(resolve, 20));
		});
		fireFocus();
		await settle();

		expect(result.current[0].status).toBe("playing");
		expect(result.current[0].scores).toEqual({ us: 1, them: 0 });
		expect(result.current[0].targetScore).toBe(11);
		expect(result.current[0].scoringMode).toBe("sideOut");
		// 空迴圈會讓下列斷言失去鑑別力，所以先確認 RALLY_WON 確實觸發了分槽 PUT
		await waitFor(() => expect(callsTo(SLOT_PATH, "PUT").length).toBeGreaterThanOrEqual(1));
		for (const [, init] of callsTo(SLOT_PATH, "PUT")) {
			const body = JSON.parse(String(init?.body));
			expect(body.data.status).toBe("playing");
			expect(body.data.targetScore).toBe(11);
		}
		expect(callsTo(ROUND_PATH, "GET")).toHaveLength(1);
	});

	it("雲端回合讀取失敗時計分板照常可用且不改變同步狀態", async () => {
		vi.mocked(useSession).mockReturnValue(loggedIn);
		fetchMock.mockImplementation((input, init) => {
			const path = String(input);
			if (path === SLOT_PATH && init?.method === "PUT") {
				return Promise.resolve(jsonResponse({ data: setupSlot("m1"), version: 5 }));
			}
			if (path === SLOT_PATH) {
				return Promise.resolve(jsonResponse({ data: setupSlot("m1"), version: 4 }));
			}
			if (path === ROUND_PATH) {
				return Promise.resolve(jsonResponse({}, 500));
			}
			return Promise.reject(new Error(`unexpected fetch ${path}`));
		});

		const { result } = renderHook(() => useScoreboardStore("m1"));
		await waitFor(() => expect(callsTo(ROUND_PATH, "GET")).toHaveLength(1));
		await settle();
		expect(callsTo(ROUND_PATH, "GET")).toHaveLength(1);
		expect(result.current[2]).toBe("bound");
		expect(result.current[3]).toBe("synced");

		act(() => {
			result.current[1]({ type: "RALLY_WON", winner: "them" });
		});
		await waitFor(() => expect(callsTo(SLOT_PATH, "PUT")).toHaveLength(1));
		await waitFor(() => expect(result.current[3]).toBe("synced"));
	});

	// regression guard：行為已存在（讀取器層級已測，這裡釘 hook 接線），加入即綠
	it("regression guard：雲端綁定場次的回合 GET 回 401 時呼叫 session.refresh", async () => {
		const refresh = vi.fn();
		vi.mocked(useSession).mockReturnValue({ ...loggedIn, refresh });
		fetchMock.mockImplementation((input, init) => {
			const path = String(input);
			if (path === SLOT_PATH && init?.method === "PUT") {
				return Promise.resolve(jsonResponse({ data: setupSlot("m1"), version: 5 }));
			}
			if (path === SLOT_PATH) {
				return Promise.resolve(jsonResponse({ data: setupSlot("m1"), version: 4 }));
			}
			if (path === ROUND_PATH) {
				return Promise.resolve(jsonResponse({}, 401));
			}
			return Promise.reject(new Error(`unexpected fetch ${path}`));
		});

		const { result } = renderHook(() => useScoreboardStore("m1"));

		// 先確認回合 GET 確實發出，否則 refresh 未被呼叫的斷言沒有鑑別力
		await waitFor(() => expect(callsTo(ROUND_PATH, "GET")).toHaveLength(1));
		await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
		await settle();
		expect(refresh).toHaveBeenCalledTimes(1);
		expect(callsTo(SLOT_PATH, "PUT")).toHaveLength(0);
		expect(result.current[0].targetScore).toBe(11);
	});

	// regression guard：行為已存在（讀取器以世代 dispose），加入即綠
	it("regression guard：換帳號後前一帳號在途的雲端回合讀取不套用", async () => {
		const userA = { ...loggedIn, user: { id: "user-a", email: "a@example.com", name: "A" } };
		const userB = { ...loggedIn, user: { id: "user-b", email: "b@example.com", name: "B" } };
		vi.mocked(useSession).mockReturnValue(userA);
		function requestUser(init: RequestInit | undefined): string | null {
			return new Headers(init?.headers).get("X-Expected-User-Id");
		}
		let releaseRoundA: (response: Response) => void = () => {};
		fetchMock.mockImplementation((input, init) => {
			const path = String(input);
			if (path === SLOT_PATH && init?.method === "PUT") {
				return Promise.resolve(jsonResponse({ data: setupSlot("m1"), version: 5 }));
			}
			if (path === SLOT_PATH) {
				return Promise.resolve(jsonResponse({ data: setupSlot("m1"), version: 4 }));
			}
			if (path === ROUND_PATH) {
				if (requestUser(init) === "user-a") {
					return new Promise<Response>((resolve) => {
						releaseRoundA = resolve;
					});
				}
				return Promise.resolve(jsonResponse({ data: null, version: 0 }));
			}
			return Promise.reject(new Error(`unexpected fetch ${path}`));
		});

		const { result, rerender } = renderHook(() => useScoreboardStore("m1"));
		await waitFor(() => expect(result.current[2]).toBe("bound"));
		// user-a 的回合讀取在換帳號前已發出且仍在途
		await waitFor(() => expect(callsTo(ROUND_PATH, "GET")).toHaveLength(1));
		expect(requestUser(callsTo(ROUND_PATH, "GET")[0][1])).toBe("user-a");

		vi.mocked(useSession).mockReturnValue(userB);
		rerender();
		await waitFor(() => expect(callsTo(ROUND_PATH, "GET")).toHaveLength(2));
		expect(requestUser(callsTo(ROUND_PATH, "GET")[1][1])).toBe("user-b");
		await waitFor(() => expect(result.current[2]).toBe("bound"));

		// 換帳號之後 user-a 的讀取才完成
		await act(async () => {
			releaseRoundA(jsonResponse({ data: makeRound(["m1"], 15, "rally"), version: 2 }));
			await new Promise((resolve) => setTimeout(resolve, 20));
		});
		await settle();

		expect(result.current[0].targetScore).toBe(11);
		expect(result.current[0].scoringMode).toBe("sideOut");
		for (const [, init] of callsTo(SLOT_PATH, "PUT")) {
			const body = JSON.parse(String(init?.body));
			expect(body.data.targetScore).not.toBe(15);
		}
	});
});
