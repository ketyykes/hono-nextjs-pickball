import { describe, expect, it } from "vitest";
import type { LiveBoard } from "@pickball/core/api/live-board";
import { findMyStatus, selectableNames } from "./my-status";

function player(name: string | null) {
	return { name, colorFrom: name === null ? null : "#0E6B63", colorTo: name === null ? null : "#134E4A" };
}

// 序號：0～3 在場地 1（已完成）、4～7 在場地 2、8 與 9 在場地 3（單打）、10 休息、11 本輪產生後才加入、
// 12 與 13 同名、14 已離開名單
const ROUND: NonNullable<LiveBoard["round"]> = {
	roundNumber: 3,
	matches: [
		{ courtNumber: 1, status: "completed", teams: [[0, 1], [2, 3]], score: { teamA: 11, teamB: 7 }, winner: "teamA" },
		{ courtNumber: 2, status: "pending", teams: [[4, 5], [6, 7]], score: null, winner: null },
		{ courtNumber: 3, status: "pending", teams: [[8], [9]], score: null, winner: null },
	],
	resting: [10, 12, 13],
};
const BOARD: LiveBoard = {
	expiresAt: "2026-12-23T20:00:00.000Z",
	players: ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "同名", "同名", null].map(player),
	round: ROUND,
	nextUp: [
		{ players: [10, 11], outlook: "play" },
		{ players: [0, 1, 2, 3, 12, 13], outlook: "partial" },
		{ players: [4, 5, 8], outlook: "rest" },
	],
};

describe("看板上的個人狀況", () => {
	it("場上的人得到場地、搭檔與對手，並標示是否已完成", () => {
		expect(findMyStatus(BOARD, ROUND, "A")).toEqual({
			kind: "found",
			index: 0,
			round: { kind: "court", courtNumber: 1, completed: true, partners: [1], opponents: [2, 3] },
			outlook: "partial",
		});
		// 第二隊的人，對手是第一隊；本輪產生後暫停出場，所以沒有預估
		expect(findMyStatus(BOARD, ROUND, "G")).toEqual({
			kind: "found",
			index: 6,
			round: { kind: "court", courtNumber: 2, completed: false, partners: [7], opponents: [4, 5] },
			outlook: null,
		});
		expect(findMyStatus(BOARD, ROUND, "I")).toEqual({
			kind: "found",
			index: 8,
			round: { kind: "court", courtNumber: 3, completed: false, partners: [], opponents: [9] },
			outlook: "rest",
		});
	});

	it("休息與尚未排入本輪的人得到對應狀況與下一輪預估", () => {
		expect(findMyStatus(BOARD, ROUND, "K")).toEqual({
			kind: "found",
			index: 10,
			round: { kind: "resting" },
			outlook: "play",
		});
		expect(findMyStatus(BOARD, ROUND, "L")).toEqual({
			kind: "found",
			index: 11,
			round: { kind: "none" },
			outlook: "play",
		});
		expect(findMyStatus({ ...BOARD, nextUp: [] }, ROUND, "K")).toMatchObject({ outlook: null });
	});

	it("同名時不判定是哪一位，不在看板上時回報找不到", () => {
		expect(findMyStatus(BOARD, ROUND, "同名")).toEqual({ kind: "duplicate", count: 2 });
		expect(findMyStatus(BOARD, ROUND, "沒有這個人")).toEqual({ kind: "missing" });
	});

	it("可選的名字依看板順序，同名只列一次且不含已離開名單者", () => {
		expect(selectableNames(BOARD)).toEqual(["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "同名"]);
	});
});
