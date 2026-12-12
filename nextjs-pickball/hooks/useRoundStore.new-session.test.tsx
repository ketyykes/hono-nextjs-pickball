import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { CreateRoundResult, SubmitScoreResult } from "@/lib/matchmaker/round-store-failure";
import type { Player } from "@pickball/core/matchmaker/types";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import { readRound } from "@/lib/matchmaker/round-storage";
import { MATCH_SLOTS_KEY, STORAGE_KEY } from "@/lib/scoreboard/storage-keys";
import { writeMatchSlot } from "@/lib/scoreboard/match-slots";
import { useRoundStore } from "./useRoundStore";

// 預設為訪客本機快照：本檔一律走本機實作
vi.mock("@/hooks/useSession", () => ({
	useSession: vi.fn(() => ({
		status: "ready",
		authEnabled: false,
		user: null,
		refresh: vi.fn(),
	})),
}));

function makePlayer(overrides: Partial<Player> = {}): Player {
	return {
		id: "p1",
		name: "測試員",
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

function makePlayers(count: number): Player[] {
	return Array.from({ length: count }, (_, index) => makePlayer({ id: `p${index + 1}` }));
}

interface RenderProps {
	players: Player[];
}

function renderRoundStore(players: Player[]) {
	const updatePlayer = vi.fn();
	const rendered = renderHook(
		(props: RenderProps) => useRoundStore({ players: props.players, updatePlayer }),
		{ initialProps: { players } },
	);
	return { ...rendered, updatePlayer };
}

describe("useRoundStore 的開新球聚（本機模式）", () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it("本機模式開新球聚清除目前回合與計分板分槽，並把所有參賽者的休息次數歸零", () => {
		const players = makePlayers(6);
		const { result, rerender, updatePlayer } = renderRoundStore(players);

		// 連產兩輪：第二輪會把第一輪的 4 位休息者結算為 restCount 1
		let second: CreateRoundResult | undefined;
		act(() => {
			result.current.generateRound({ format: "singles", courtCount: 1 });
		});
		act(() => {
			second = result.current.generateRound({ format: "singles", courtCount: 1 });
		});
		if (!second?.ok) throw new Error("測試前置失敗：第二輪未成功產生");
		expect(second.restSettlements.length).toBeGreaterThan(0);

		// 把結算套進名單，並讓其中一位休息過的參賽者之後設為暫停出場
		const pausedId = second.restSettlements[0].id;
		const rested = new Set(second.restSettlements.map((settlement) => settlement.id));
		const roster = players.map((player) =>
			makePlayer({
				...player,
				restCount: rested.has(player.id) ? 1 : 0,
				isActive: player.id !== pausedId,
			}),
		);
		rerender({ players: roster });

		writeMatchSlot({ ...createInitialState(), matchId: second.round.matches[0].id });
		expect(localStorage.getItem(MATCH_SLOTS_KEY)).not.toBeNull();
		updatePlayer.mockClear();

		act(() => {
			result.current.startNewSession();
		});

		expect(result.current.round).toBeNull();
		expect(localStorage.getItem(MATCH_SLOTS_KEY)).toBeNull();
		expect(readRound()).toBeNull();

		// 只對休息次數大於 0 的人（含暫停出場者）各歸零一次
		const resetIds = updatePlayer.mock.calls.map(([id]) => id).sort();
		expect(resetIds).toEqual([...rested].sort());
		expect(resetIds).toContain(pausedId);
		for (const [, patch] of updatePlayer.mock.calls) {
			expect(patch).toEqual({ restCount: 0 });
		}

		// 下一輪視為首輪：輪次從 1 起算，沒有任何休息結算
		let next: CreateRoundResult | undefined;
		act(() => {
			next = result.current.generateRound({ format: "singles", courtCount: 1 });
		});
		if (!next?.ok) throw new Error("開新球聚後應能產生新一輪");
		expect(next.round.roundNumber).toBe(1);
		expect(next.restSettlements).toEqual([]);
	});

	it("本機模式開新球聚不改動強度分數、出場數、出場狀態與歷史", () => {
		const players = makePlayers(6).map((player, index) => makePlayer({ ...player, restCount: index < 2 ? 2 : 0 }));
		const { result, updatePlayer } = renderRoundStore(players);

		let generated: CreateRoundResult | undefined;
		act(() => {
			generated = result.current.generateRound({ format: "singles", courtCount: 1 });
		});
		if (!generated?.ok) throw new Error("測試前置失敗：generateRound 未成功");
		const matchId = generated.round.matches[0].id;
		let submitted: SubmitScoreResult | undefined;
		act(() => {
			submitted = result.current.submitScore(matchId, "11", "7");
		});
		if (!submitted?.ok) throw new Error("測試前置失敗：submitScore 未成功");
		expect(result.current.history).toHaveLength(1);

		const standalone = JSON.stringify({ marker: "獨立計分板進度" });
		localStorage.setItem(STORAGE_KEY, standalone);
		updatePlayer.mockClear();

		act(() => {
			result.current.startNewSession();
		});

		expect(result.current.history).toHaveLength(1);
		expect(updatePlayer).toHaveBeenCalledTimes(2);
		for (const [, patch] of updatePlayer.mock.calls) {
			expect(Object.keys(patch)).toEqual(["restCount"]);
		}
		expect(localStorage.getItem(STORAGE_KEY)).toBe(standalone);
	});
});
