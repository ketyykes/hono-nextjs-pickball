// components/live-board/LiveBoardView.test.tsx
import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { LiveBoard } from "@pickball/core/api/live-board";
import zh from "@/messages/zh-TW.json";
import { LiveBoardView } from "./LiveBoardView";

const t = zh.liveBoard;

function fill(template: string, values: Record<string, string | number>): string {
	return Object.entries(values).reduce(
		(text, [key, value]) => text.replace(`{${key}}`, String(value)),
		template,
	);
}

const UPDATED_AT = new Date("2026-12-12T08:30:45.000Z");

// 索引 0～10：場地 1 已完成（11:7，第一隊勝）、場地 2 進行中（含已離開名單者）、
// 場地 3 已完成平手；休息名單 10；下一輪預估三層各一種標籤。強度分數不在看板資料內。
const BOARD: LiveBoard = {
	expiresAt: "2026-12-12T20:00:00.000Z",
	players: [
		{ name: "王小明", colorFrom: "#0E6B63", colorTo: "#134E4A" },
		{ name: "林小華", colorFrom: "#7C3AED", colorTo: "#4C1D95" },
		{ name: "陳阿美", colorFrom: "#DB2777", colorTo: "#831843" },
		{ name: "張阿強", colorFrom: "#2563EB", colorTo: "#1E3A8A" },
		{ name: "李大雄", colorFrom: "#EA580C", colorTo: "#9A3412" },
		{ name: "黃靜香", colorFrom: "#059669", colorTo: "#065F46" },
		{ name: "吳胖虎", colorFrom: "#CA8A04", colorTo: "#854D0E" },
		{ name: null, colorFrom: null, colorTo: null },
		{ name: "周小夫", colorFrom: "#0891B2", colorTo: "#155E75" },
		{ name: "蔡杉杉", colorFrom: "#9333EA", colorTo: "#581C87" },
		{ name: "鄭哆啦", colorFrom: "#BE123C", colorTo: "#881337" },
	],
	round: {
		roundNumber: 3,
		matches: [
			{
				courtNumber: 1,
				status: "completed",
				teams: [
					[0, 1],
					[2, 3],
				],
				score: { teamA: 11, teamB: 7 },
				winner: "teamA",
			},
			{
				courtNumber: 2,
				status: "pending",
				teams: [
					[4, 5],
					[6, 7],
				],
				score: null,
				winner: null,
			},
			{
				courtNumber: 3,
				status: "completed",
				teams: [[8], [9]],
				score: { teamA: 9, teamB: 9 },
				winner: "draw",
			},
		],
		resting: [10],
	},
	nextUp: [
		{ players: [10], outlook: "play" },
		{ players: [0, 1], outlook: "partial" },
		{ players: [2, 3, 4], outlook: "rest" },
	],
};

function courtRegion(courtNumber: number): HTMLElement {
	return screen.getByRole("region", { name: fill(t.courtTitle, { number: courtNumber }) });
}

describe("LiveBoardView", () => {
	it("看板呈現本輪各場地、休息名單、已完成比分與下一輪預估，不顯示強度分數", () => {
		const { container } = render(
			<LiveBoardView state={{ status: "ready", board: BOARD, updatedAt: UPDATED_AT }} />,
		);

		// 回合序號 → 各場地 → 休息名單 → 下一輪預估，依序出現
		const roundHeading = screen.getByRole("heading", { name: fill(t.roundTitle, { roundNumber: 3 }) });
		const court1 = courtRegion(1);
		const court2 = courtRegion(2);
		const court3 = courtRegion(3);
		const resting = screen.getByRole("region", { name: t.restingTitle });
		const nextUp = screen.getByRole("region", { name: t.nextUp.title });
		const inOrder = [roundHeading, court1, court2, court3, resting, nextUp];
		for (let i = 0; i < inOrder.length - 1; i++) {
			expect(
				inOrder[i].compareDocumentPosition(inOrder[i + 1]) & Node.DOCUMENT_POSITION_FOLLOWING,
				`第 ${i} 項應在第 ${i + 1} 項之前`,
			).toBeTruthy();
		}

		// 場地 1：已完成，兩隊各兩個姓名，比分 11:7，勝方標示只出現在第一隊
		const teamA1 = within(court1).getByRole("group", { name: t.teamA });
		const teamB1 = within(court1).getByRole("group", { name: t.teamB });
		for (const name of ["王小明", "林小華"]) expect(within(teamA1).getByText(name)).toBeTruthy();
		for (const name of ["陳阿美", "張阿強"]) expect(within(teamB1).getByText(name)).toBeTruthy();
		expect(within(teamA1).getByText("11")).toBeTruthy();
		expect(within(teamB1).getByText("7")).toBeTruthy();
		expect(within(teamA1).getByText(t.win)).toBeTruthy();
		expect(within(teamB1).queryByText(t.win)).toBeNull();
		expect(within(court1).getByText(t.completed)).toBeTruthy();

		// 場地 2：進行中不顯示比分與勝方；已離開名單者以專用文字取代姓名
		expect(within(court2).getByText(t.inProgress)).toBeTruthy();
		expect(within(court2).queryByText(t.completed)).toBeNull();
		expect(within(court2).queryByText(t.win)).toBeNull();
		expect(within(court2).getByText(t.leftRoster)).toBeTruthy();
		for (const name of ["李大雄", "黃靜香", "吳胖虎"]) {
			expect(within(court2).getByText(name)).toBeTruthy();
		}

		// 場地 3：平手顯示平手標示，沒有勝方標示
		expect(within(court3).getByText(t.draw)).toBeTruthy();
		expect(within(court3).queryByText(t.win)).toBeNull();
		expect(within(court3).getAllByText("9")).toHaveLength(2);

		// 休息名單
		expect(within(resting).getByText("鄭哆啦")).toBeTruthy();

		// 下一輪預估：說明、三層標籤與各層成員，依預估順序
		expect(within(nextUp).getByText(t.nextUp.note)).toBeTruthy();
		const tiers = within(nextUp).getAllByRole("listitem");
		expect(tiers).toHaveLength(3);
		expect(tiers[0].textContent).toContain(t.nextUp.play);
		expect(tiers[0].textContent).toContain("鄭哆啦");
		expect(tiers[1].textContent).toContain(t.nextUp.partial);
		expect(tiers[1].textContent).toContain("王小明");
		expect(tiers[1].textContent).toContain("林小華");
		expect(tiers[2].textContent).toContain(t.nextUp.rest);
		expect(tiers[2].textContent).toContain("陳阿美");
		expect(within(nextUp).queryByText(t.nextUp.unknown)).toBeNull();

		// 最後更新時間
		expect(screen.getByText((content) => content.startsWith(t.updatedAt.split("{time}")[0]))).toBeTruthy();

		// 不顯示強度分數：沒有強度字樣、觸頂觸底標示與休息次數
		const text = container.textContent ?? "";
		expect(text).not.toMatch(/強度|rating/i);
		expect(text).not.toContain(zh.matchStage.tile.atUpperBound);
		expect(text).not.toContain(zh.matchStage.tile.atLowerBound);
		expect(text).not.toMatch(/休息 \d+ 次/);
		expect(text).not.toBe("");
	});

	it("沒有回合時顯示尚未產生本輪並說明下一輪無法預估", () => {
		const board: LiveBoard = {
			expiresAt: BOARD.expiresAt,
			players: BOARD.players.slice(0, 4),
			round: null,
			nextUp: [
				{ players: [0, 1], outlook: "unknown" },
				{ players: [2, 3], outlook: "unknown" },
			],
		};
		render(<LiveBoardView state={{ status: "ready", board, updatedAt: UPDATED_AT }} />);

		expect(screen.getByText(t.noRound)).toBeTruthy();
		const nextUp = screen.getByRole("region", { name: t.nextUp.title });
		expect(within(nextUp).getByText(t.nextUp.unknown)).toBeTruthy();
		// 沒有回合就沒有場地、休息名單，也不列出無從排序的預估分層
		expect(screen.queryAllByRole("region", { name: /^第 \d+ 場地$/ })).toHaveLength(0);
		expect(screen.queryByText(t.restingTitle)).toBeNull();
		expect(within(nextUp).queryAllByRole("listitem")).toHaveLength(0);
		for (const label of [t.nextUp.play, t.nextUp.partial, t.nextUp.rest]) {
			expect(screen.queryByText(label)).toBeNull();
		}
	});

	it("連結無法使用時只顯示失效說明，讀取失敗時保留上次內容並顯示重試提示", () => {
		const unavailable = render(<LiveBoardView state={{ status: "unavailable" }} />);
		expect(screen.getByText(t.unavailableTitle)).toBeTruthy();
		expect(screen.getByText(t.unavailableBody)).toBeTruthy();
		expect(screen.queryAllByRole("region")).toHaveLength(0);
		expect(screen.queryByText(t.retrying)).toBeNull();
		expect(screen.queryByText(t.nextUp.title)).toBeNull();
		expect(screen.queryByText(t.intro)).toBeNull();
		unavailable.unmount();

		render(<LiveBoardView state={{ status: "retrying", board: BOARD, updatedAt: UPDATED_AT }} />);
		expect(screen.getByText(t.retrying)).toBeTruthy();
		// 上次的內容仍在
		expect(courtRegion(1)).toBeTruthy();
		expect(within(courtRegion(1)).getByText("王小明")).toBeTruthy();
		expect(screen.queryByText(t.unavailableTitle)).toBeNull();
	});

	it("引用不存在的序號時略過該位置，其餘內容照常顯示", () => {
		const board: LiveBoard = {
			expiresAt: BOARD.expiresAt,
			players: BOARD.players.slice(0, 4),
			round: {
				roundNumber: 1,
				matches: [
					{
						courtNumber: 1,
						status: "pending",
						teams: [
							[0, 99],
							[2, 3],
						],
						score: null,
						winner: null,
					},
				],
				resting: [88, 1],
			},
			nextUp: [{ players: [77, 0], outlook: "play" }],
		};
		render(<LiveBoardView state={{ status: "ready", board, updatedAt: UPDATED_AT }} />);

		const court1 = courtRegion(1);
		for (const name of ["王小明", "陳阿美", "張阿強"]) expect(within(court1).getByText(name)).toBeTruthy();
		expect(within(screen.getByRole("region", { name: t.restingTitle })).getByText("林小華")).toBeTruthy();
	});

	it("更新於的時間以 24 小時制顯示，不帶上午下午", () => {
		const afternoon = new Date("2026-12-12T14:30:45.000Z");
		render(<LiveBoardView state={{ status: "ready", board: BOARD, updatedAt: afternoon }} />);

		const expected = new Intl.DateTimeFormat("zh-TW", {
			hour: "2-digit",
			minute: "2-digit",
			second: "2-digit",
			hourCycle: "h23",
		}).format(afternoon);
		expect(screen.getByText(fill(t.updatedAt, { time: expected }))).toBeTruthy();
		expect(screen.queryByText(/上午|下午/)).toBeNull();
	});

	it("載入中且讀取失敗重試時只有一個狀態區域，同時含載入與重試提示", () => {
		render(<LiveBoardView state={{ status: "loading", retrying: true }} />);

		const statuses = screen.getAllByRole("status");
		expect(statuses).toHaveLength(1);
		expect(within(statuses[0]).getByText(t.loading)).toBeTruthy();
		expect(within(statuses[0]).getByText(t.retrying)).toBeTruthy();
	});
});
