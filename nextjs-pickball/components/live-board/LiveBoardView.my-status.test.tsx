import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { LiveBoard } from "@pickball/core/api/live-board";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { LiveBoardView } from "./LiveBoardView";

const MY_NAME_KEY = "live-board:my-name:v1";
const UPDATED_AT = new Date("2026-12-23T11:30:00.000Z");

function boardOf(names: (string | null)[], overrides: Partial<LiveBoard> = {}): LiveBoard {
	return {
		expiresAt: "2026-12-23T20:00:00.000Z",
		players: names.map((name) => ({
			name,
			colorFrom: name === null ? null : "#0E6B63",
			colorTo: name === null ? null : "#134E4A",
		})),
		round: {
			roundNumber: 3,
			matches: [
				{ courtNumber: 1, status: "completed", teams: [[0], [1]], score: { teamA: 11, teamB: 7 }, winner: "teamA" },
				{ courtNumber: 2, status: "pending", teams: [[2, 3], [4, 5]], score: null, winner: null },
				{ courtNumber: 3, status: "pending", teams: [[8], [9]], score: null, winner: null },
			],
			resting: [6],
		},
		nextUp: [
			{ players: [6, 7], outlook: "play" },
			{ players: [0, 1, 2, 3, 4], outlook: "partial" },
			{ players: [8, 9], outlook: "rest" },
		],
		...overrides,
	};
}

const ZH_NAMES = ["王小明", "林小華", "李大雄", "黃靜香", "吳胖虎", null, "鄭哆啦", "周小夫", "蔡杉杉", "陳阿美"];
const EN_NAMES = ["Amy", "Ben", "Carl", "Dana", "Eli", null, "Finn", "Gail", "Hugo", "Iris"];

function view(board: LiveBoard) {
	return <LiveBoardView state={{ status: "ready", board, updatedAt: UPDATED_AT }} />;
}

function picker(): HTMLSelectElement {
	return screen.getByRole<HTMLSelectElement>("combobox");
}

function choose(name: string): string {
	fireEvent.change(picker(), { target: { value: name } });
	return screen.getByRole("status").textContent ?? "";
}

describe("看板頁的個人狀態", () => {
	afterEach(() => {
		cleanup();
		localStorage.clear();
		resetTestLocale();
	});

	it("選出自己後顯示場地、搭檔與對手，並在各區塊標出自己", () => {
		render(view(boardOf(ZH_NAMES)));

		expect(
			screen.getByRole("combobox", {
				name: "你是哪一位？",
				description: "選好後會標出你在哪個場地。名字只記在這台裝置，不會傳出去。",
			}),
		).toBe(picker());
		expect(Array.from(picker().options, (option) => option.text)).toEqual([
			"選擇你的名字",
			...ZH_NAMES.filter((name) => name !== null),
		]);
		expect(screen.getByRole("status").textContent).toBe("");
		expect(screen.queryByText(/（你）/)).toBeNull();

		expect(choose("李大雄")).toBe(
			"第 3 輪：你在第 2 場地，搭檔是黃靜香，對手是吳胖虎和一位已離開的球友。下一輪預估：可能上場",
		);
		expect(screen.getAllByText("李大雄（你）")).toHaveLength(2);
		const court = within(screen.getByRole("region", { name: "第 2 場地" }));
		expect(court.getByText("李大雄（你）").className).toContain("ring-2");
		expect(court.getByText("黃靜香").className).not.toContain("ring-2");
		expect(within(screen.getByRole("region", { name: "下一輪預估" })).getByText("李大雄（你）")).toBeTruthy();

		choose("鄭哆啦");
		expect(within(screen.getByRole("region", { name: "本輪休息" })).getByText("鄭哆啦（你）")).toBeTruthy();
		expect(screen.queryByText("李大雄（你）")).toBeNull();
	});

	it("看板更新後結論跟著更新，結論相同時狀態區不變動", () => {
		const { rerender } = render(view(boardOf(ZH_NAMES)));
		expect(choose("鄭哆啦")).toBe("第 3 輪：你這輪休息。下一輪預估：優先上場");

		const observer = new MutationObserver(() => {});
		observer.observe(screen.getByRole("status"), { childList: true, characterData: true, subtree: true });
		rerender(view(boardOf(ZH_NAMES)));
		expect(observer.takeRecords()).toEqual([]);
		// 讀取失敗又恢復也一樣
		rerender(<LiveBoardView state={{ status: "retrying", board: boardOf(ZH_NAMES), updatedAt: UPDATED_AT }} />);
		rerender(view(boardOf(ZH_NAMES)));
		expect(observer.takeRecords()).toEqual([]);

		const nextRound: LiveBoard["round"] = {
			roundNumber: 4,
			matches: [{ courtNumber: 1, status: "pending", teams: [[0], [6]], score: null, winner: null }],
			resting: [1],
		};
		rerender(view(boardOf(ZH_NAMES, { round: nextRound, nextUp: [{ players: [6], outlook: "rest" }] })));
		expect(observer.takeRecords().length).toBeGreaterThan(0);
		observer.disconnect();
		expect(screen.getByRole("status").textContent).toBe(
			"第 4 輪：你在第 1 場地，對手是王小明。下一輪預估：可能繼續休息",
		);
	});

	it("再次開啟看板時沿用上次的名字，取消選擇後移除", () => {
		const first = render(view(boardOf(ZH_NAMES)));
		choose("周小夫");
		expect(localStorage.getItem(MY_NAME_KEY)).toBe("周小夫");
		first.unmount();

		render(view(boardOf(ZH_NAMES)));
		expect(picker().value).toBe("周小夫");
		expect(screen.getByRole("status").textContent).toBe("第 3 輪：你還沒排進這一輪。下一輪預估：優先上場");

		expect(choose("")).toBe("");
		expect(localStorage.getItem(MY_NAME_KEY)).toBeNull();
		expect(screen.queryByText(/（你）/)).toBeNull();
	});

	it("找不到名字或同名時說明原因，不標出任何人", () => {
		localStorage.setItem(MY_NAME_KEY, "上週的人");
		render(view(boardOf(["王小明", "王小明", "李大雄", "黃靜香", "吳胖虎", null, "鄭哆啦", "周小夫", "蔡杉杉", "陳阿美"])));

		expect(picker().selectedOptions[0].text).toBe("上週的人（不在看板上）");
		expect(screen.getByRole("status").textContent).toBe(
			"看板上找不到「上週的人」。如果名字改了，請重新選擇；如果是暫停出場或已移出名單，回到看板後會自動顯示。",
		);
		expect(screen.queryByText(/（你）/)).toBeNull();
		expect(choose("")).toBe("");
		expect(localStorage.getItem(MY_NAME_KEY)).toBeNull();

		expect(choose("王小明")).toBe("有 2 位都叫「王小明」，分不出哪一位是你，請直接看下方名單。");
		expect(picker().value).toBe("王小明");
		expect(screen.queryByText(/（你）/)).toBeNull();
	});

	it("同名者離開後不把剩下的人當成自己，要重新選擇", () => {
		const twins = ["王小明", "王小明", ...ZH_NAMES.slice(2)];
		const oneLeft = boardOf([null, "王小明", ...ZH_NAMES.slice(2)]);
		const { rerender, unmount } = render(view(boardOf(twins)));
		choose("王小明");
		expect(localStorage.getItem(MY_NAME_KEY)).toBeNull();

		rerender(view(oneLeft));
		expect(picker().value).toBe("");
		expect(screen.getByRole("status").textContent).toBe("");
		expect(screen.queryByText(/（你）/)).toBeNull();
		// 使用者自己再選一次，就是確認
		expect(choose("王小明")).toBe("第 3 輪：你在第 1 場地的比賽已完成。下一輪預估：可能上場");
		unmount();

		// 同名時改選別人，新的選擇要留下
		render(view(boardOf(twins)));
		choose("王小明");
		expect(choose("鄭哆啦")).toContain("你這輪休息");
		expect(localStorage.getItem(MY_NAME_KEY)).toBe("鄭哆啦");
	});

	it("下一輪無法預估時只顯示本輪狀況，對手資料對不上時不中斷", () => {
		const board = boardOf(ZH_NAMES, {
			round: {
				roundNumber: 3,
				matches: [{ courtNumber: 1, status: "pending", teams: [[0], [99]], score: null, winner: null }],
				resting: [],
			},
			nextUp: [{ players: [0], outlook: "unknown" }],
		});
		render(view(board));

		expect(choose("王小明")).toBe("第 3 輪：你在第 1 場地，對手是一位已離開的球友。");
	});

	it("產生本輪後才顯示選單，位於本輪內容之前", () => {
		localStorage.setItem(MY_NAME_KEY, "鄭哆啦");
		const { rerender } = render(view(boardOf(ZH_NAMES, { round: null, nextUp: [] })));
		expect(screen.queryByRole("combobox")).toBeNull();
		// 狀態區先存在，產生本輪時才會播報
		const status = screen.getByRole("status");
		expect(status.textContent).toBe("");

		rerender(view(boardOf(ZH_NAMES)));
		expect(screen.getByRole("status")).toBe(status);
		expect(status.textContent).toContain("第 3 輪：你這輪休息。");
		const heading = screen.getByRole("heading", { level: 2, name: "第 3 輪" });
		expect(picker().compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
	});

	it("英文看板依狀況顯示英文結論", () => {
		setTestLocale("en");
		const { container } = render(view(boardOf(EN_NAMES)));

		const expected = {
			Amy: "Round 3: Your match on Court 1 is finished.Next-round estimate: May play",
			Carl: "Round 3: You're on Court 2 with Dana, against Eli and a player who left.Next-round estimate: May play",
			Finn: "Round 3: You're resting this round.Next-round estimate: Up next",
			Gail: "Round 3: You're not in this round yet.Next-round estimate: Up next",
			Hugo: "Round 3: You're on Court 3 against Iris.Next-round estimate: Likely resting",
		};
		for (const [name, status] of Object.entries(expected)) {
			expect(choose(name)).toBe(status);
			expect(screen.getAllByText(`${name} (you)`).length, name).toBeGreaterThan(0);
		}
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});
});
