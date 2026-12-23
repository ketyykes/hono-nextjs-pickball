import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { LiveBoard } from "@pickball/core/api/live-board";
import { qrMatrix } from "@/lib/live-board/qr";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { LiveBoardView } from "./LiveBoardView";

const holdScreenWakeLock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/scoreboard/screen-wake-lock", () => ({ holdScreenWakeLock }));

const t = zh.liveBoard;
const TOKEN_HASH = "#abc_DEF-0123456789abcdefghijklmnopqrstuvwxy";
const UPDATED_AT = new Date("2026-12-12T08:30:45.000Z");
const COLORS = { colorFrom: "#0E6B63", colorTo: "#134E4A" };

function board(names: readonly (string | null)[]): LiveBoard {
	return {
		expiresAt: "2026-12-12T20:00:00.000Z",
		players: names.map((name) => (name === null ? { name, colorFrom: null, colorTo: null } : { name, ...COLORS })),
		round: {
			roundNumber: 3,
			matches: [
				{ courtNumber: 1, status: "completed", teams: [[0, 1], [2, 3]], score: { teamA: 11, teamB: 7 }, winner: "teamA" },
				{ courtNumber: 2, status: "pending", teams: [[4, 5], [6, 7]], score: null, winner: null },
			],
			resting: [8, 9],
		},
		nextUp: [
			{ players: [8], outlook: "play" },
			{ players: [9, 0], outlook: "partial" },
			{ players: [1, 2], outlook: "rest" },
		],
	};
}

const BOARD = board(["王小明", "林小華", "陳阿美", "張阿強", "李大雄", "黃靜香", "吳胖虎", null, "周小夫", "蔡杉杉"]);
const EN_BOARD = board(["Amy", "Ben", "Cara", "Dan", "Eve", "Finn", "Gina", null, "Hugo", "Iris"]);
const NO_ROUND: LiveBoard = { ...EN_BOARD, round: null, nextUp: [{ players: [0, 1], outlook: "unknown" }] };

/**
 * happy-dom 沒有全螢幕，以替身模擬。unsupported 連方法都沒有；no-promise 是舊瀏覽器，方法不回傳 Promise；
 * deferred 由測試以 settleRequest、settleExit 決定轉場何時完成。
 */
function stubFullscreen(behaviour: "supported" | "rejected" | "unsupported" | "no-promise" | "deferred") {
	let current: Element | null = null;
	const change = (next: Element | null) => {
		current = next;
		document.dispatchEvent(new Event("fullscreenchange"));
	};
	const pendingRequests: (() => void)[] = [];
	const pendingExits: (() => void)[] = [];
	const transition = (next: Element | null, pending: (() => void)[]) =>
		new Promise<void>((resolve) => {
			const finish = () => {
				change(next);
				resolve();
			};
			if (behaviour === "deferred") pending.push(finish);
			else finish();
		});
	const request = vi.fn(() => {
		if (behaviour === "rejected") return Promise.reject(new TypeError("denied"));
		if (behaviour === "no-promise") return undefined;
		return transition(document.documentElement, pendingRequests);
	});
	const exit = vi.fn(() => transition(null, pendingExits));
	const settleRequest = () => act(async () => pendingRequests.shift()!());
	const settleExit = () => act(async () => pendingExits.shift()!());
	Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => current });
	if (behaviour !== "unsupported") {
		Object.defineProperty(document.documentElement, "requestFullscreen", { configurable: true, value: request });
		Object.defineProperty(document, "exitFullscreen", { configurable: true, value: exit });
	}
	return { request, exit, change, settleRequest, settleExit, pendingExits, isFullscreen: () => current !== null };
}

function removeFullscreenStub(): void {
	Reflect.deleteProperty(document, "fullscreenElement");
	Reflect.deleteProperty(document, "exitFullscreen");
	Reflect.deleteProperty(document.documentElement, "requestFullscreen");
}

async function open(name: string = t.display.open): Promise<HTMLElement> {
	await act(async () => {
		fireEvent.click(screen.getByRole("button", { name }));
	});
	return screen.getByRole("dialog");
}

/** QR code 逐格的明暗，還原成矩陣 */
function drawnMatrix(svg: Element): boolean[][] {
	const [background, ...cells] = svg.querySelectorAll("rect");
	const size = Number(background.getAttribute("width"));
	const matrix = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
	for (const cell of cells) matrix[Number(cell.getAttribute("y"))][Number(cell.getAttribute("x"))] = true;
	return matrix;
}

describe("看板的大螢幕模式", () => {
	beforeEach(() => {
		// 社群 App 開啟連結時會加上查詢字串
		window.history.replaceState(null, "", `/live?fbclid=click-id${TOKEN_HASH}`);
		holdScreenWakeLock.mockReset().mockReturnValue(() => {});
	});

	afterEach(() => {
		cleanup();
		removeFullscreenStub();
		resetTestLocale();
		localStorage.clear();
		window.history.replaceState(null, "", "/");
	});

	it("大螢幕模式列出各場地、休息與優先上場的人，並附目前網址的 QR code", async () => {
		localStorage.setItem("live-board:my-name:v1", "王小明");
		render(<LiveBoardView state={{ status: "ready", board: BOARD, updatedAt: UPDATED_AT }} />);
		expect(screen.getByText(t.display.openNote)).not.toBeNull();
		expect(screen.queryByRole("dialog")).toBeNull();

		const dialog = await open();
		expect(screen.getByRole("dialog", { name: "第 3 輪" })).toBe(dialog);

		const regions = within(dialog).getAllByRole("region");
		expect(regions.map((region) => region.querySelector("h3")?.textContent)).toEqual([
			"第 1 場地",
			"第 2 場地",
			t.restingTitle,
			t.display.nextUp,
		]);
		const [court1, court2, resting, nextUp] = regions;
		const sides = (court: HTMLElement) =>
			within(court)
				.getAllByRole("group")
				.map((side) => [
					side.getAttribute("aria-label"),
					within(side).getAllByRole("listitem").map((item) => item.textContent),
				]);
		expect(sides(court1)).toEqual([
			[t.teamA, ["王小明", "林小華"]],
			[t.teamB, ["陳阿美", "張阿強"]],
		]);
		expect(sides(court2)).toEqual([
			[t.teamA, ["李大雄", "黃靜香"]],
			[t.teamB, ["吳胖虎", t.leftRoster]],
		]);
		const [winner, loser] = within(court1).getAllByRole("group");
		expect(within(winner).getByText("11")).not.toBeNull();
		expect(within(winner).getByText(t.win)).not.toBeNull();
		expect(within(loser).getByText("7")).not.toBeNull();
		expect(within(loser).queryByText(t.win)).toBeNull();
		expect(within(court1).getByText(t.completed)).not.toBeNull();
		expect(within(court2).getByText(t.inProgress)).not.toBeNull();
		expect(court2.textContent).not.toMatch(/\d{2}|勝/);

		expect(within(resting).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["周小夫", "蔡杉杉"]);
		// 只列優先上場的那一層
		expect(within(nextUp).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["周小夫"]);
		expect(dialog.textContent).not.toContain("（你）");

		const qr = within(dialog).getByRole("img", { name: t.display.qrLabel });
		expect(window.location.search).not.toBe("");
		expect(drawnMatrix(qr)).toEqual(qrMatrix(`${window.location.origin}/live${TOKEN_HASH}`));
		expect(within(dialog).getByText(t.display.qrNote)).not.toBeNull();
	});

	it("進入時切換全螢幕並保持常亮，任一方式離開都一併結束，不支援時只換版面", async () => {
		for (const behaviour of ["supported", "rejected", "unsupported", "no-promise"] as const) {
			const fullscreen = stubFullscreen(behaviour);
			const release = vi.fn();
			holdScreenWakeLock.mockReset().mockReturnValue(release);
			render(<LiveBoardView state={{ status: "ready", board: BOARD, updatedAt: UPDATED_AT }} />);
			expect(holdScreenWakeLock, behaviour).not.toHaveBeenCalled();

			const dialog = await open();
			expect(fullscreen.request, behaviour).toHaveBeenCalledTimes(behaviour === "unsupported" ? 0 : 1);
			expect(fullscreen.isFullscreen(), behaviour).toBe(behaviour === "supported");
			expect(holdScreenWakeLock, behaviour).toHaveBeenCalledTimes(1);
			expect(release, behaviour).not.toHaveBeenCalled();
			expect(within(dialog).queryByRole("alert"), behaviour).toBeNull();

			await act(async () => {
				fireEvent.click(within(dialog).getByRole("button", { name: t.display.close }));
			});
			await waitFor(() => expect(screen.queryByRole("dialog"), behaviour).toBeNull());
			expect(release, behaviour).toHaveBeenCalledTimes(1);
			expect(fullscreen.exit, behaviour).toHaveBeenCalledTimes(behaviour === "supported" ? 1 : 0);
			expect(fullscreen.isFullscreen(), behaviour).toBe(false);

			// 不是全螢幕時按 Esc 由對話框處理
			if (behaviour !== "supported") {
				await open();
				await act(async () => {
					fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
				});
				await waitFor(() => expect(screen.queryByRole("dialog"), behaviour).toBeNull());
				expect(release, behaviour).toHaveBeenCalledTimes(2);
			} else {
				// 全螢幕時按 Esc，瀏覽器自己離開全螢幕，網頁只收到 fullscreenchange
				await open();
				await act(async () => fullscreen.change(null));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(release).toHaveBeenCalledTimes(2);
			}
			cleanup();
			removeFullscreenStub();
		}
	});

	it("全螢幕還沒完成就離開或看板失效，完成後立即離開全螢幕", async () => {
		for (const leave of ["close", "unavailable"] as const) {
			const fullscreen = stubFullscreen("deferred");
			const { rerender } = render(<LiveBoardView state={{ status: "ready", board: BOARD, updatedAt: UPDATED_AT }} />);
			const dialog = await open();
			expect(fullscreen.isFullscreen(), leave).toBe(false);

			await act(async () => {
				if (leave === "close") fireEvent.click(within(dialog).getByRole("button", { name: t.display.close }));
				else rerender(<LiveBoardView state={{ status: "unavailable" }} />);
			});
			await waitFor(() => expect(screen.queryByRole("dialog"), leave).toBeNull());

			await fullscreen.settleRequest();
			expect(fullscreen.pendingExits, leave).toHaveLength(1);
			await fullscreen.settleExit();
			expect(fullscreen.isFullscreen(), leave).toBe(false);
			cleanup();
			removeFullscreenStub();
		}
	});

	it("上一次離開全螢幕的通知晚到時，不會關掉重新開啟的大螢幕模式", async () => {
		const fullscreen = stubFullscreen("deferred");
		render(<LiveBoardView state={{ status: "ready", board: BOARD, updatedAt: UPDATED_AT }} />);
		const dialog = await open();
		await fullscreen.settleRequest();
		await act(async () => {
			fireEvent.click(within(dialog).getByRole("button", { name: t.display.close }));
		});
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

		await open();
		await fullscreen.settleExit();
		expect(screen.queryByRole("dialog")).not.toBeNull();
		await fullscreen.settleRequest();
		expect(fullscreen.isFullscreen()).toBe(true);

		// 這一次進入之後的離開照常生效
		await act(async () => fullscreen.change(null));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	});

	it("沒有整層都排得進的人時，改列可能上場的人", async () => {
		const withTiers = (nextUp: LiveBoard["nextUp"]): LiveBoard => ({ ...BOARD, nextUp });
		const partialFirst = withTiers([
			{ players: [9, 0], outlook: "partial" },
			{ players: [1, 2], outlook: "rest" },
		]);
		render(<LiveBoardView state={{ status: "ready", board: partialFirst, updatedAt: UPDATED_AT }} />);
		const dialog = await open();
		const region = within(dialog).getByRole("region", { name: t.display.nextUpPartial });
		expect(within(region).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["蔡杉杉", "王小明"]);
		expect(within(dialog).queryByRole("region", { name: t.display.nextUp })).toBeNull();
		cleanup();

		const unknown = withTiers([{ players: [0, 1], outlook: "unknown" }]);
		render(<LiveBoardView state={{ status: "ready", board: unknown, updatedAt: UPDATED_AT }} />);
		const names = within(await open()).getAllByRole("region").map((item) => item.querySelector("h3")?.textContent);
		expect(names).toEqual(["第 1 場地", "第 2 場地", t.restingTitle]);
	});

	it("讀取失敗時保留內容並提示，連結失效時離開大螢幕模式", async () => {
		const fullscreen = stubFullscreen("supported");
		const release = vi.fn();
		holdScreenWakeLock.mockReturnValue(release);
		const { rerender } = render(<LiveBoardView state={{ status: "ready", board: BOARD, updatedAt: UPDATED_AT }} />);
		const dialog = await open();
		expect(within(dialog).queryByText(t.retrying)).toBeNull();

		rerender(<LiveBoardView state={{ status: "retrying", board: BOARD, updatedAt: UPDATED_AT }} />);
		expect(screen.getByRole("dialog")).toBe(dialog);
		expect(within(dialog).getByText(t.retrying)).not.toBeNull();
		expect(within(dialog).getAllByText("王小明")).toHaveLength(1);

		await act(async () => rerender(<LiveBoardView state={{ status: "unavailable" }} />));
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(screen.queryByText("王小明")).toBeNull();
		expect(screen.getByRole("heading", { level: 1, name: t.unavailableTitle })).not.toBeNull();
		expect(fullscreen.isFullscreen()).toBe(false);
		expect(release).toHaveBeenCalledTimes(1);
	});

	it("尚未產生本輪時仍有 QR code，英文版不含中日韓字元", async () => {
		setTestLocale("en");
		for (const current of [NO_ROUND, EN_BOARD]) {
			render(<LiveBoardView state={{ status: "ready", board: current, updatedAt: UPDATED_AT }} />);
			expect(screen.getByText(en.liveBoard.display.openNote)).not.toBeNull();
			const dialog = await open(en.liveBoard.display.open);

			expect(within(dialog).getByRole("img", { name: en.liveBoard.display.qrLabel })).not.toBeNull();
			if (current === NO_ROUND) {
				expect(screen.getByRole("dialog", { name: en.liveBoard.heading })).toBe(dialog);
				expect(within(dialog).getByText(en.liveBoard.noRound)).not.toBeNull();
				expect(within(dialog).queryAllByRole("region")).toHaveLength(0);
			}
			const labels = Array.from(dialog.querySelectorAll("[aria-label]"), (element) => element.getAttribute("aria-label"));
			expect(labels.length).toBeGreaterThan(0);
			expect([dialog.textContent, ...labels].join(" ")).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});
});
