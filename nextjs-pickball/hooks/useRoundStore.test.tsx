import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useRoundStore } from "./useRoundStore";
import {
	createRound,
	submitScore,
	SUBMIT_SCORE_FAILURE_CODE,
	SET_TARGET_SCORE_FAILURE_CODE,
	SET_SCORING_MODE_FAILURE_CODE,
	SET_TIMER_DURATION_FAILURE_CODE,
	SWAP_MATCH_PLAYER_FAILURE_CODE,
	START_TIMER_FAILURE_CODE,
} from "@pickball/core/matchmaker/round";
import { readRound, readHistory, writeRound, writeHistory } from "@/lib/matchmaker/round-storage";
import type {
	CreateRoundResult,
	ResetIncompleteMatchesResult,
	SubmitScoreResult,
	SetTargetScoreResult,
	SetScoringModeResult,
	SetTimerDurationResult,
	StartTimerResult,
	SwapMatchPlayerResult,
} from "@/lib/matchmaker/round-store-failure";
import type { Player } from "@pickball/core/matchmaker/types";
import { writeMatchSlot, readMatchSlot } from "@/lib/scoreboard/match-slots";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import { useSession } from "@/hooks/useSession";
import { ROUND_STORAGE_KEY, HISTORY_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import zhTW from "@/messages/zh-TW.json";

// 預設為訪客本機快照，既有的 it 因此一律走本機實作；雲端模式的 it 自行覆寫回傳值
vi.mock("@/hooks/useSession", () => ({
	useSession: vi.fn(() => ({
		status: "ready",
		authEnabled: false,
		user: null,
		refresh: vi.fn(),
	})),
}));

/** 建立一份合法的測試用 Player，可透過 overrides 覆寫特定欄位（沿用 round.test.ts 的樣板）。 */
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

describe("useRoundStore", () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it("重新掛載後還原目前回合與歷史", () => {
		// GIVEN：已產生一個回合並完成一場對戰——直接以 round.ts 的純函式與
		// round-storage.ts 的寫入函式組出「上一個 session 已留下的持久化資料」，
		// 不透過 hook 產生：這裡要測的是 hydrate 路徑本身（mount 時讀回既有
		// 資料），刻意不經過 hook 的 generateRound／submitScore 產生初始狀態，
		// 避免把「產生／送出邏輯是否正確」與「讀回邏輯是否正確」混在同一條測試裡。
		// submitScore／generateRound／resetIncompleteMatches 的接線各自另有專屬
		// 測試覆蓋（見下方）。
		const players: Player[] = [makePlayer({ id: "p1" }), makePlayer({ id: "p2" })];

		const createResult = createRound({
			players,
			format: "singles",
			courtCount: 1,
			previousRound: null,
			now: "2026-08-23T00:00:00.000Z",
			newMatchId: () => "match-1",
		});
		if (!createResult.ok) {
			throw new Error("測試前置失敗：createRound 未成功");
		}

		const submitResult = submitScore({
			round: createResult.round,
			players,
			matchId: createResult.round.matches[0].id,
			rawScoreA: "11",
			rawScoreB: "5",
			now: "2026-08-23T00:05:00.000Z",
		});
		if (!submitResult.ok) {
			throw new Error("測試前置失敗：submitScore 未成功");
		}

		writeRound(submitResult.round);
		writeHistory([submitResult.historyEntry]);

		// WHEN：重新讀取持久化資料——即 hook 首次掛載時的 hydrate 路徑，
		// 對應「重新整理頁面後回到這個畫面」的情境。
		const { result } = renderHook(() =>
			useRoundStore({ players, updatePlayer: () => {} }),
		);

		// THEN：回合內容與歷史筆數與寫入前相同。
		expect(result.current.round).toEqual(submitResult.round);
		expect(result.current.history).toHaveLength(1);
		expect(result.current.history[0]).toEqual(submitResult.historyEntry);
	});

	// regression guard（非 TDD 紅燈，行為在寫入本 it 之前已成立）。
	//
	// 補這條的理由：spec「休息次數於產生新一輪時結算」的「實作位於」同時列了 round.ts
	// 與本 hook，但該 Requirement 五個 Scenario 的驗收全部指向 round.test.ts——那些只驗
	// createRound 回傳值裡的 restSettlements 算得對不對，驗不到 hook 有沒有把它套用出去。
	// 審查時實測把 hook 內整段 restSettlements → updatePlayer 的接線刪光，全套測試仍然全綠，
	// 等於這條 MUST 的唯一實作處毫無保護。做法是以受控的 players 陣列與 updatePlayer spy 直接斷言被套用的 patch。
	it("產生新一輪時把上一輪的休息結算交給 roster port，並以上一輪為基準遞增輪次", () => {
		// GIVEN：localStorage 已有第 1 輪（6 人單打 1 場，故有 4 人休息）與一筆歷史。
		// 歷史刻意先寫入而非留空——留空的話「產生新一輪時順手清掉歷史」這個 bug
		// 會與正確行為得到同樣的空陣列，斷言就分辨不出來。
		const players: Player[] = Array.from({ length: 6 }, (_, index) =>
			makePlayer({ id: `p${index + 1}` }),
		);

		const firstRound = createRound({
			players,
			format: "singles",
			courtCount: 1,
			previousRound: null,
			now: "2026-08-23T00:00:00.000Z",
			newMatchId: () => "match-1",
		});
		if (!firstRound.ok) {
			throw new Error("測試前置失敗：createRound 未成功");
		}

		const submitted = submitScore({
			round: firstRound.round,
			players,
			matchId: firstRound.round.matches[0].id,
			rawScoreA: "11",
			rawScoreB: "7",
			now: "2026-08-23T00:05:00.000Z",
		});
		if (!submitted.ok) {
			throw new Error("測試前置失敗：submitScore 未成功");
		}
		writeRound(submitted.round);
		writeHistory([submitted.historyEntry]);

		const playedIds = new Set(
			firstRound.round.matches.flatMap((match) =>
				match.teams.flatMap((team) => team.playerIds),
			),
		);
		const restingIds = players.map((player) => player.id).filter((id) => !playedIds.has(id));
		expect(restingIds).toHaveLength(4);

		const updatePlayer = vi.fn();
		const { result } = renderHook(() => useRoundStore({ players, updatePlayer }));

		// WHEN：產生第 2 輪。
		let generateResult: CreateRoundResult | undefined;
		act(() => {
			generateResult = result.current.generateRound({ format: "singles", courtCount: 1 });
		});

		// THEN：以第 1 輪為基準遞增輪次（previousRound 若誤傳 null，這裡會是 1）。
		expect(generateResult?.ok).toBe(true);
		expect(result.current.round?.roundNumber).toBe(2);

		// AND：四位休息者的 restCount 各 +1，且只有他們被套用。
		expect(updatePlayer).toHaveBeenCalledTimes(4);
		const patchedIds = updatePlayer.mock.calls.map(([id]) => id);
		expect(patchedIds.slice().sort()).toEqual(restingIds.slice().sort());
		for (const [, patch] of updatePlayer.mock.calls) {
			expect(patch).toEqual({ restCount: 1 });
		}

		// AND：產生新一輪不得動到歷史，且新回合要真的被持久化（重整後才回得來）。
		expect(result.current.history).toEqual([submitted.historyEntry]);
		expect(readRound()?.roundNumber).toBe(2);
	});

	// regression guard：submitScore／resetIncompleteMatches／history 持久化 effect 除了
	// hydration 測試外原本完全無保護。以下五組逐條對應會存活的變異點（見各 it 內註解殺的是哪一種）。
	it("submitScore 成功時把新回合、比分與球員 patch 正確套用到 roster port（殺不 dispatch／只套一位球員／patch 值算錯等變異）", () => {
		const players: Player[] = [makePlayer({ id: "p1", rating: 3 }), makePlayer({ id: "p2", rating: 3 })];
		const updatePlayer = vi.fn();
		const { result } = renderHook(() => useRoundStore({ players, updatePlayer }));

		let generateResult: CreateRoundResult | undefined;
		act(() => {
			generateResult = result.current.generateRound({ format: "singles", courtCount: 1 });
		});
		if (!generateResult?.ok) {
			throw new Error("測試前置失敗：generateRound 未成功");
		}
		// 首輪 previousRound 為 null，理論上不會有休息結算呼叫 updatePlayer；
		// 仍保險清空一次，確保後續次數斷言只計入 submitScore 造成的呼叫。
		updatePlayer.mockClear();

		const matchId = generateResult.round.matches[0].id;
		const matchPlayerIds = generateResult.round.matches[0].teams.flatMap((team) => team.playerIds);

		let submitResult: SubmitScoreResult | undefined;
		act(() => {
			submitResult = result.current.submitScore(matchId, "11", "7");
		});
		if (!submitResult?.ok) {
			throw new Error("測試前置失敗：submitScore 未成功");
		}

		// round 確實被 dispatch 為 submitScore 回傳的新回合（殺「成功時不 dispatch」）
		expect(result.current.round).toEqual(submitResult.round);
		const completedMatch = result.current.round?.matches.find((match) => match.id === matchId);
		expect(completedMatch?.status).toBe("completed");
		expect(completedMatch?.scores).toEqual({ teamA: 11, teamB: 7 });
		expect(completedMatch?.winner).toBe("teamA");

		// updatePlayer 呼叫次數等於該場人數（單打 2 人），不是「有呼叫就好」（殺「只套一位」）
		expect(updatePlayer).toHaveBeenCalledTimes(2);

		// 被 patch 的 id 集合等於該場的 playerIds（殺「patch 到不相干的人」）
		const patchedIds = updatePlayer.mock.calls.map(([id]) => id);
		expect(patchedIds.slice().sort()).toEqual(matchPlayerIds.slice().sort());

		// patch 內容與 submitScore 回傳的 playerPatches 逐筆一致（殺「patch 值算錯」）
		const appliedPatches = updatePlayer.mock.calls.map(([id, patch]) => ({ id, patch }));
		const expectedPatches = submitResult.playerPatches.map((patch) => ({
			id: patch.id,
			patch: { rating: patch.rating, gamesPlayed: patch.gamesPlayed },
		}));
		expect(appliedPatches).toEqual(expectedPatches);
	});

	it("連續送出兩場比分時 history 依序附加而非覆蓋（殺覆蓋變異：單場送出時 [...[], e] 與 [e] 結果相同，測不出覆蓋）", () => {
		const players: Player[] = Array.from({ length: 4 }, (_, index) => makePlayer({ id: `p${index + 1}` }));
		const updatePlayer = vi.fn();
		const { result } = renderHook(() => useRoundStore({ players, updatePlayer }));

		let generateResult: CreateRoundResult | undefined;
		act(() => {
			generateResult = result.current.generateRound({ format: "singles", courtCount: 2 });
		});
		if (!generateResult?.ok) {
			throw new Error("測試前置失敗：generateRound 未成功");
		}
		const [matchA, matchB] = generateResult.round.matches;

		let firstSubmit: SubmitScoreResult | undefined;
		act(() => {
			firstSubmit = result.current.submitScore(matchA.id, "11", "3");
		});
		if (!firstSubmit?.ok) {
			throw new Error("測試前置失敗：第一場 submitScore 未成功");
		}

		let secondSubmit: SubmitScoreResult | undefined;
		act(() => {
			secondSubmit = result.current.submitScore(matchB.id, "5", "11");
		});
		if (!secondSubmit?.ok) {
			throw new Error("測試前置失敗：第二場 submitScore 未成功");
		}

		expect(result.current.history).toHaveLength(2);
		expect(result.current.history[0]).toEqual(firstSubmit.historyEntry);
		expect(result.current.history[1]).toEqual(secondSubmit.historyEntry);
	});

	it("submitScore 失敗時不套用任何變動（round 參考不變、history 不變、updatePlayer 未被呼叫，殺「失敗仍套用」變異）", () => {
		const players: Player[] = [makePlayer({ id: "p1" }), makePlayer({ id: "p2" })];
		const updatePlayer = vi.fn();
		const { result } = renderHook(() => useRoundStore({ players, updatePlayer }));

		act(() => {
			result.current.generateRound({ format: "singles", courtCount: 1 });
		});
		const matchId = result.current.round!.matches[0].id;
		const roundBefore = result.current.round;

		let failResult: SubmitScoreResult | undefined;
		act(() => {
			// 空白比分：validateScoreInput 的 EMPTY_FIELD 失敗路徑。
			failResult = result.current.submitScore(matchId, "", "5");
		});

		expect(failResult?.ok).toBe(false);
		// 用 toBe 而非 toEqual：偵測「換了一個內容相同的新物件」這種變異，
		// 只有 toBe（參考相等）能證明 reducer 真的沒有 dispatch。
		expect(result.current.round).toBe(roundBefore);
		expect(result.current.history).toEqual([]);
		expect(updatePlayer).not.toHaveBeenCalled();
	});

	it("尚無目前回合時呼叫 submitScore 回傳 MATCH_NOT_FOUND 且不觸碰名單（殺 state.round === null 防線被移除的變異）", () => {
		const updatePlayer = vi.fn();
		const { result } = renderHook(() => useRoundStore({ players: [], updatePlayer }));

		let failResult: SubmitScoreResult | undefined;
		act(() => {
			failResult = result.current.submitScore("nonexistent-match", "11", "7");
		});

		expect(failResult?.ok).toBe(false);
		if (failResult?.ok) {
			throw new Error("測試前置錯誤：預期失敗，但回傳成功");
		}
		expect(failResult?.code).toBe(SUBMIT_SCORE_FAILURE_CODE.MATCH_NOT_FOUND);
		expect(result.current.round).toBeNull();
		expect(updatePlayer).not.toHaveBeenCalled();
	});

	it("resetIncompleteMatches 成功時套用新回合、失敗時（尚無回合／無 pending 場次）round 參考不變（殺不 dispatch／失敗仍 dispatch 兩類變異）", () => {
		const players: Player[] = [makePlayer({ id: "p1" }), makePlayer({ id: "p2" })];
		const updatePlayer = vi.fn();
		const { result } = renderHook(() => useRoundStore({ players, updatePlayer }));

		// 失敗情境 1：尚無回合時呼叫，round 應維持 null（殺「失敗仍 dispatch」）
		let noRoundResult: ResetIncompleteMatchesResult | undefined;
		act(() => {
			noRoundResult = result.current.resetIncompleteMatches();
		});
		expect(noRoundResult?.ok).toBe(false);
		expect(result.current.round).toBeNull();

		// 建立第 1 輪（1 場、pending）
		act(() => {
			result.current.generateRound({ format: "singles", courtCount: 1 });
		});
		const originalMatchId = result.current.round!.matches[0].id;

		// 成功情境：重排產生新場次 id，round 真的被 dispatch（殺「成功時不 dispatch」）
		let resetResult: ResetIncompleteMatchesResult | undefined;
		act(() => {
			resetResult = result.current.resetIncompleteMatches();
		});
		expect(resetResult?.ok).toBe(true);
		if (!resetResult?.ok) {
			throw new Error("測試前置失敗：resetIncompleteMatches 未成功");
		}
		expect(result.current.round?.matches[0].id).not.toBe(originalMatchId);
		expect(result.current.round).toEqual(resetResult.round);

		// 失敗情境 2：完成該場後已無 pending 場次可重排，round 參考不變（toBe，非 toEqual）
		act(() => {
			result.current.submitScore(result.current.round!.matches[0].id, "11", "3");
		});
		const roundAfterComplete = result.current.round;
		let failAllCompletedResult: ResetIncompleteMatchesResult | undefined;
		act(() => {
			failAllCompletedResult = result.current.resetIncompleteMatches();
		});
		expect(failAllCompletedResult?.ok).toBe(false);
		expect(result.current.round).toBe(roundAfterComplete);
	});

	// 補充測試：本 repo TDD 規範要求 hooks/** 的行為邏輯模組另有 hook 層把關
	// （round-lifecycle 的清槽驗收錨點在 lib/matchmaker/scoreboard-binding.test.ts，
	// 此處只驗證 useRoundStore 是否真的把重排前後的回合接線進 clearDiscardedMatchSlots，
	// 殺「清槽呼叫被拿掉」或「忘記在 dispatch 前保留重排前的回合參考」兩類變異）。
	it("resetIncompleteMatches 成功時清除被丟棄場次的計分板槽（殺清槽呼叫被拿掉的變異）", () => {
		const players: Player[] = [makePlayer({ id: "p1" }), makePlayer({ id: "p2" })];
		const updatePlayer = vi.fn();
		const { result } = renderHook(() => useRoundStore({ players, updatePlayer }));

		act(() => {
			result.current.generateRound({ format: "singles", courtCount: 1 });
		});
		const originalMatchId = result.current.round!.matches[0].id;
		writeMatchSlot({
			...createInitialState({ matchId: originalMatchId }),
			matchId: originalMatchId,
			status: "playing",
		});
		expect(readMatchSlot(originalMatchId)).not.toBeNull();

		act(() => {
			result.current.resetIncompleteMatches();
		});

		expect(readMatchSlot(originalMatchId)).toBeNull();
	});

	// setTargetScore 是 round.ts 的純函式，由 hook 層接上——比照 resetIncompleteMatches 的「呼叫純函式 → 判 ok → dispatch」
	// 形態。失敗情境用「已完成一場」（已開始計分）觸發 round.ts 的 SCORING_STARTED 拒絕，
	// round 參考需維持不變（toBe，非 toEqual，殺「失敗仍 dispatch」變異）。
	it("setTargetScore 成功時套用新目標分數、已開始計分時拒絕且 round 參考不變", () => {
		const players: Player[] = [makePlayer({ id: "p1" }), makePlayer({ id: "p2" })];
		const updatePlayer = vi.fn();
		const { result } = renderHook(() => useRoundStore({ players, updatePlayer }));

		act(() => {
			result.current.generateRound({ format: "singles", courtCount: 1 });
		});
		expect(result.current.round?.targetScore).toBe(11);

		let successResult: SetTargetScoreResult | undefined;
		act(() => {
			successResult = result.current.setTargetScore(21);
		});
		expect(successResult?.ok).toBe(true);
		expect(result.current.round?.targetScore).toBe(21);

		// 完成該場後已開始計分，變更應被拒絕，round 參考不變。
		act(() => {
			result.current.submitScore(result.current.round!.matches[0].id, "21", "10");
		});
		const roundAfterComplete = result.current.round;
		let failResult: SetTargetScoreResult | undefined;
		act(() => {
			failResult = result.current.setTargetScore(15);
		});
		expect(failResult?.ok).toBe(false);
		expect(result.current.round).toBe(roundAfterComplete);
	});

	it("尚無目前回合時呼叫 setTargetScore 回傳失敗且不 dispatch（殺 state.round === null 防線被移除的變異）", () => {
		const players: Player[] = [makePlayer({ id: "p1" }), makePlayer({ id: "p2" })];
		const updatePlayer = vi.fn();
		const { result } = renderHook(() => useRoundStore({ players, updatePlayer }));

		let failResult: SetTargetScoreResult | undefined;
		act(() => {
			failResult = result.current.setTargetScore(15);
		});
		expect(failResult?.ok).toBe(false);
		expect(result.current.round).toBeNull();
	});

	it("setScoringMode 成功時更新回合，沒有回合時回傳 noActiveRound", () => {
		const players: Player[] = [makePlayer({ id: "p1" }), makePlayer({ id: "p2" })];
		const { result } = renderHook(() => useRoundStore({ players, updatePlayer: vi.fn() }));

		let noRoundOutcome: SetScoringModeResult | undefined;
		act(() => {
			noRoundOutcome = result.current.setScoringMode("rally");
		});
		expect(noRoundOutcome).toMatchObject({ ok: false, messageKey: "noActiveRound" });
		expect(noRoundOutcome).not.toHaveProperty("message");

		act(() => {
			result.current.generateRound({ format: "singles", courtCount: 1 });
		});
		let successOutcome: SetScoringModeResult | undefined;
		act(() => {
			successOutcome = result.current.setScoringMode("rally");
		});
		expect(successOutcome?.ok).toBe(true);
		expect(result.current.round?.scoringMode).toBe("rally");
		expect(readRound()?.scoringMode).toBe("rally");
	});

	// regression guard：行為與 setTargetScore 的拒絕相同，但既有的 setScoringMode 測試只涵蓋成功與無回合，
	// 已有場次完成時拒絕且不改動回合與本機儲存這條路徑沒有測試釘住。
	it("已有場次完成時 setScoringMode 失敗且回合不變", () => {
		const players: Player[] = [makePlayer({ id: "p1" }), makePlayer({ id: "p2" })];
		const { result } = renderHook(() => useRoundStore({ players, updatePlayer: vi.fn() }));

		act(() => {
			result.current.generateRound({ format: "singles", courtCount: 1 });
		});
		act(() => {
			result.current.submitScore(result.current.round!.matches[0].id, "11", "5");
		});
		const roundAfterComplete = result.current.round;

		let failResult: SetScoringModeResult | undefined;
		act(() => {
			failResult = result.current.setScoringMode("rally");
		});

		expect(failResult?.ok).toBe(false);
		expect(failResult).toMatchObject({ code: SET_SCORING_MODE_FAILURE_CODE.SCORING_STARTED });
		expect(result.current.round).toBe(roundAfterComplete);
		expect(result.current.round?.scoringMode).toBe("sideOut");
		expect(readRound()?.scoringMode).toBe("sideOut");
	});

	// regression guard：generateRound 以 ...input 交給 createRound，核心支援 scoringMode 後即為綠燈。
	it("產生本輪時帶入設定的計分方式", () => {
		const players: Player[] = [makePlayer({ id: "p1" }), makePlayer({ id: "p2" })];
		const { result } = renderHook(() => useRoundStore({ players, updatePlayer: vi.fn() }));

		act(() => {
			result.current.generateRound({ format: "singles", courtCount: 1, scoringMode: "rally" });
		});

		expect(result.current.round?.scoringMode).toBe("rally");
	});

	// swapMatchPlayer 是 round.ts 的「純函式回傳 ok/失敗 → hook 判 ok → dispatch」
	// 家族成員，本測試比照 resetIncompleteMatches／setTargetScore
	// 既有形態驗證接線。成功情境用 3 位單打（1 場出賽、1 人休息）換人，斷言換入者出現在
	// 該場、換出者出現在休息名單（而非只看 ok，殺參數順序互換與 players 被換成空陣列兩類
	// 變異）；失敗情境用過期 matchId（round 已存在但場次不存在）觸發純函式的 MATCH_NOT_FOUND，
	// round 參考需維持不變（toBe，殺「失敗仍 dispatch」變異）。
	it("swapMatchPlayer 成功時套用新回合、失敗時 round 參考不變", () => {
		const players: Player[] = [makePlayer({ id: "p1" }), makePlayer({ id: "p2" }), makePlayer({ id: "p3" })];
		const updatePlayer = vi.fn();
		const { result } = renderHook(() => useRoundStore({ players, updatePlayer }));

		act(() => {
			result.current.generateRound({ format: "singles", courtCount: 1 });
		});
		const matchId = result.current.round!.matches[0].id;
		const outPlayerId = result.current.round!.matches[0].teams[0].playerIds[0];
		const inPlayerId = result.current.round!.restingPlayerIds[0];

		let successResult: SwapMatchPlayerResult | undefined;
		act(() => {
			successResult = result.current.swapMatchPlayer(matchId, outPlayerId, inPlayerId);
		});
		expect(successResult?.ok).toBe(true);
		if (!successResult?.ok) {
			throw new Error("測試前置失敗：swapMatchPlayer 未成功");
		}
		expect(result.current.round).toEqual(successResult.round);
		expect(result.current.round?.matches[0].teams[0].playerIds).toContain(inPlayerId);
		expect(result.current.round?.restingPlayerIds).toContain(outPlayerId);

		// 失敗情境：round 已存在但 matchId 過期，round 參考不變（toBe，非 toEqual）
		const roundBeforeFailure = result.current.round;
		let failResult: SwapMatchPlayerResult | undefined;
		act(() => {
			failResult = result.current.swapMatchPlayer("nonexistent-match", outPlayerId, inPlayerId);
		});
		expect(failResult?.ok).toBe(false);
		expect(result.current.round).toBe(roundBeforeFailure);
	});

	it("尚無目前回合時呼叫 swapMatchPlayer 回傳失敗且不 dispatch", () => {
		const updatePlayer = vi.fn();
		const { result } = renderHook(() => useRoundStore({ players: [], updatePlayer }));

		let failResult: SwapMatchPlayerResult | undefined;
		act(() => {
			failResult = result.current.swapMatchPlayer("match-1", "p1", "p2");
		});

		expect(failResult?.ok).toBe(false);
		if (failResult?.ok) {
			throw new Error("測試前置錯誤：預期失敗，但回傳成功");
		}
		expect(failResult?.code).toBe(SWAP_MATCH_PLAYER_FAILURE_CODE.MATCH_NOT_FOUND);
		expect(result.current.round).toBeNull();
		expect(updatePlayer).not.toHaveBeenCalled();
	});

	// startTimer 是 round.ts 的「純函式回傳 ok/失敗 → hook 判 ok → dispatch」家族
	// 成員。本測試特意透過 hook 自己的 generateRound／startTimer
	// 方法（而非直接呼叫 round.ts 純函式後手動 writeRound）產生已開始計時的回合，
	// 目的是連帶驗證「開始計時後真的經由既有 write effect 持久化」——若只用純函式組出
	// 持久化資料再單獨 mount 一次（如上方「重新掛載後還原目前回合與歷史」的做法），
	// 測不出 write effect 是否真的隨 startTimer 的 dispatch 一起觸發。
	// 比對基準用 structuredClone 快照而非活參考：round 物件在 dispatch 後會被整份取代，
	// 若改用活參考，重新掛載後的新物件與快照物件即使內容不同也可能因為某些欄位共用
	// 参考而誤判相等，快照能確保比對的是「當下內容」而非「當下參考」。
	it("重新掛載後仍保留已開始計時的 timer，startedAt 不被重置", () => {
		const players: Player[] = [makePlayer({ id: "p1" }), makePlayer({ id: "p2" })];
		const updatePlayer = vi.fn();
		const { result, unmount } = renderHook(() => useRoundStore({ players, updatePlayer }));

		act(() => {
			result.current.generateRound({ format: "singles", courtCount: 1, timerDurationMinutes: 10 });
		});
		expect(result.current.round?.timer?.durationMinutes).toBe(10);
		expect(result.current.round?.timer?.startedAt).toBeNull();

		// 用 fake timer 固定系統時鐘，驗證 startTimer 寫入的 startedAt 真的等於呼叫當下的
		// new Date().toISOString()（殺「now 改成固定字串」變異：若本 hook 沒有真的呼叫
		// new Date().toISOString()，startedAt 不會等於這裡固定的系統時間）。
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-08-23T00:01:00.000Z"));
		let startResult: StartTimerResult | undefined;
		act(() => {
			startResult = result.current.startTimer();
		});
		vi.useRealTimers();
		expect(startResult?.ok).toBe(true);
		if (!startResult?.ok) {
			throw new Error("測試前置失敗：startTimer 未成功");
		}
		expect(startResult.round.timer?.startedAt).toBe("2026-08-23T00:01:00.000Z");
		// 斷言 state（而非只有純函式的回傳值）已真的被 dispatch 套用（殺「成功時不 dispatch」
		// 變異：若不 dispatch，state.round.timer 仍是呼叫前的舊值，下面這條會落空）。
		expect(result.current.round?.timer).toEqual(startResult.round.timer);

		const timerBeforeRemount = structuredClone(result.current.round?.timer);
		unmount();

		// WHEN：重新掛載 useRoundStore（模擬重新整理頁面）。
		const { result: remounted } = renderHook(() =>
			useRoundStore({ players, updatePlayer: () => {} }),
		);

		// THEN：還原後的 timer 與掛載前完全相同，startedAt 不被重置。
		expect(remounted.current.round?.timer).toEqual(timerBeforeRemount);
	});

	// regression guard（補充測試，非驗收錨點）：上方「重新掛載後仍保留已開始
	// 計時的 timer」只走 startTimer 的成功路徑，測不到 setTimerDuration 本身的接線是否正確、
	// 也測不到兩者在「尚無回合」時的 null 防線。比照既有 setTargetScore 的兩條接線測試
	// （「setTargetScore 成功時套用新目標分數、已開始計分時拒絕且 round 參考不變」與
	// 「尚無目前回合時呼叫 setTargetScore 回傳失敗且不 dispatch」）補齊同等覆蓋，
	// 殺 setTimerDuration／startTimer「成功時不 dispatch」「失敗時仍 dispatch」
	// 「null 防線被移除」三類變異。
	it("setTimerDuration 成功時套用新計時長度、已開始計分時拒絕且 round 參考不變", () => {
		const players: Player[] = [makePlayer({ id: "p1" }), makePlayer({ id: "p2" })];
		const updatePlayer = vi.fn();
		const { result } = renderHook(() => useRoundStore({ players, updatePlayer }));

		act(() => {
			result.current.generateRound({ format: "singles", courtCount: 1, timerDurationMinutes: 10 });
		});
		expect(result.current.round?.timer?.durationMinutes).toBe(10);

		let successResult: SetTimerDurationResult | undefined;
		act(() => {
			successResult = result.current.setTimerDuration(20);
		});
		expect(successResult?.ok).toBe(true);
		// 讀 state（而非只讀純函式回傳值）確認真的被 dispatch（殺「成功時不 dispatch」）。
		expect(result.current.round?.timer?.durationMinutes).toBe(20);
		expect(result.current.round?.timer?.startedAt).toBeNull();

		// 再改一次為另一個長度（殺「忽略 durationMinutes 參數、寫死某個值」變異）：成功路徑
		// 只用單一值時，寫死該值的實作與正確實作結果相同，測不出參數有沒有真的被傳下去；
		// 兩個不同的值才能釘住「寫入的是呼叫端給的那一個」。
		let secondResult: SetTimerDurationResult | undefined;
		act(() => {
			secondResult = result.current.setTimerDuration(15);
		});
		expect(secondResult?.ok).toBe(true);
		expect(result.current.round?.timer?.durationMinutes).toBe(15);

		// 完成該場後已開始計分，變更應被拒絕，round 參考不變（toBe，非 toEqual，
		// 殺「失敗時仍 dispatch」變異）。
		act(() => {
			result.current.submitScore(result.current.round!.matches[0].id, "11", "3");
		});
		const roundAfterComplete = result.current.round;
		let failResult: SetTimerDurationResult | undefined;
		act(() => {
			failResult = result.current.setTimerDuration(15);
		});
		expect(failResult?.ok).toBe(false);
		expect(result.current.round).toBe(roundAfterComplete);
	});

	it("訪客模式 setTimerDuration(null) 取消本輪計時並寫回儲存", () => {
		const players: Player[] = [makePlayer({ id: "p1" }), makePlayer({ id: "p2" })];
		const updatePlayer = vi.fn();
		const { result } = renderHook(() => useRoundStore({ players, updatePlayer }));

		act(() => {
			result.current.generateRound({ format: "singles", courtCount: 1, timerDurationMinutes: 10 });
		});
		expect(result.current.round?.timer?.durationMinutes).toBe(10);

		let clearResult: SetTimerDurationResult | undefined;
		act(() => {
			clearResult = result.current.setTimerDuration(null);
		});

		expect(clearResult?.ok).toBe(true);
		expect(result.current.round?.timer).toBeNull();
		const storedRound = readRound();
		expect(storedRound).not.toBeNull();
		expect(storedRound?.timer).toBeNull();
	});

	// regression guard（補充測試，非驗收錨點）：上方錨點 it 只走 startTimer 的成功
	// 路徑，下方 null 防線 it 又在防線就 return，兩者都到不了「回合存在但純函式拒絕」這條路徑
	// ——審查時實測把 startTimer 改成「失敗時也 dispatch」，全套測試仍然全綠。既有
	// setTargetScore／setTimerDuration／swapMatchPlayer 三者都有對應的「非 null 回合失敗時
	// round 參考不變」測試，此處補齊，使五個方法的覆蓋一致。
	it("已開始計時後再次呼叫 startTimer 回傳 ALREADY_STARTED 且 round 參考不變（殺「失敗時仍 dispatch」變異）", () => {
		const players: Player[] = [makePlayer({ id: "p1" }), makePlayer({ id: "p2" })];
		const updatePlayer = vi.fn();
		const { result } = renderHook(() => useRoundStore({ players, updatePlayer }));

		act(() => {
			result.current.generateRound({ format: "singles", courtCount: 1, timerDurationMinutes: 10 });
		});
		act(() => {
			result.current.startTimer();
		});
		expect(result.current.round?.timer?.startedAt).not.toBeNull();

		const roundAfterStart = result.current.round;
		let failResult: StartTimerResult | undefined;
		act(() => {
			failResult = result.current.startTimer();
		});

		expect(failResult?.ok).toBe(false);
		if (failResult?.ok) {
			throw new Error("測試前置錯誤：預期失敗，但回傳成功");
		}
		// 釘住代碼而非只看 ok：確認 hook 原樣回傳純函式的失敗結果，而不是自己另造一個。
		expect(failResult?.code).toBe(START_TIMER_FAILURE_CODE.ALREADY_STARTED);
		// toBe（參考相等）而非 toEqual：只有參考相等能證明 reducer 真的沒有被 dispatch。
		expect(result.current.round).toBe(roundAfterStart);
	});

	it("尚無目前回合時呼叫 setTimerDuration／startTimer 皆回傳失敗且不 dispatch（殺 state.round === null 防線被移除的變異）", () => {
		const updatePlayer = vi.fn();
		const { result } = renderHook(() => useRoundStore({ players: [], updatePlayer }));

		let setTimerDurationFailResult: SetTimerDurationResult | undefined;
		act(() => {
			setTimerDurationFailResult = result.current.setTimerDuration(10);
		});
		expect(setTimerDurationFailResult?.ok).toBe(false);
		expect(result.current.round).toBeNull();

		let startTimerFailResult: StartTimerResult | undefined;
		act(() => {
			startTimerFailResult = result.current.startTimer();
		});
		expect(startTimerFailResult?.ok).toBe(false);
		if (startTimerFailResult?.ok) {
			throw new Error("測試前置錯誤：預期失敗，但回傳成功");
		}
		expect(startTimerFailResult?.code).toBe(START_TIMER_FAILURE_CODE.NOT_CONFIGURED);
		expect(result.current.round).toBeNull();
	});

	it("送出比分後 history 確實持久化到 localStorage（殺 write effect 依賴陣列改 [] 或整個 effect 被刪除的變異）", () => {
		const players: Player[] = [makePlayer({ id: "p1" }), makePlayer({ id: "p2" })];
		const updatePlayer = vi.fn();
		const { result } = renderHook(() => useRoundStore({ players, updatePlayer }));

		act(() => {
			result.current.generateRound({ format: "singles", courtCount: 1 });
		});
		const matchId = result.current.round!.matches[0].id;

		let submitResult: SubmitScoreResult | undefined;
		act(() => {
			submitResult = result.current.submitScore(matchId, "11", "4");
		});
		if (!submitResult?.ok) {
			throw new Error("測試前置失敗：submitScore 未成功");
		}

		// 直接讀 localStorage（繞過 hook 的 in-memory state），證明是 effect 真的寫入，
		// 不是 reducer 更新了記憶體內的 history 就以為完事。
		const { entries, droppedCount } = readHistory();
		expect(droppedCount).toBe(0);
		expect(entries).toHaveLength(1);
		expect(entries[0]).toEqual(submitResult.historyEntry);
	});

	// 本機回合不存在時的失敗只帶翻譯 key，不帶中文訊息；顯示由元件層依語系翻譯
	it("沒有回合時的失敗回傳 roundStore 的 noActiveRound key 而非中文訊息", () => {
		const { result } = renderHook(() => useRoundStore({ players: [], updatePlayer: vi.fn() }));

		const messageKeyOf = (outcome: object): unknown => ("messageKey" in outcome ? outcome.messageKey : undefined);
		let outcomes: Array<{ ok: boolean; code?: string }> = [];
		act(() => {
			outcomes = [
				result.current.submitScore("m1", "11", "7"),
				result.current.setTargetScore(15),
				result.current.setTimerDuration(10),
				result.current.startTimer(),
				result.current.swapMatchPlayer("m1", "p1", "p2"),
			];
		});

		const expectedCodes = [
			SUBMIT_SCORE_FAILURE_CODE.MATCH_NOT_FOUND,
			SET_TARGET_SCORE_FAILURE_CODE.SCORING_STARTED,
			SET_TIMER_DURATION_FAILURE_CODE.SCORING_STARTED,
			START_TIMER_FAILURE_CODE.NOT_CONFIGURED,
			SWAP_MATCH_PLAYER_FAILURE_CODE.MATCH_NOT_FOUND,
		];
		expect(outcomes).toHaveLength(expectedCodes.length);
		outcomes.forEach((outcome, index) => {
			expect(outcome.ok, `第 ${index} 個結果應為失敗`).toBe(false);
			expect(outcome.code, `第 ${index} 個結果的 code`).toBe(expectedCodes[index]);
			expect(messageKeyOf(outcome), `第 ${index} 個結果的 messageKey`).toBe("noActiveRound");
			expect("message" in outcome, `第 ${index} 個結果不應帶 message`).toBe(false);
		});
		expect(Object.keys(zhTW.roundStore)).toContain("noActiveRound");
	});
});

const REMOTE_ROUND_PATH = "/api/matchmaker/round";
const REMOTE_SLOTS_PATH = "/api/matchmaker/slots";

function jsonResponse(body: unknown): Response {
	return new Response(JSON.stringify(body), {
		status: 200,
		headers: { "Content-Type": "application/json" },
	});
}

function mockSession(snapshot: "loading" | "guest" | "user"): void {
	const refresh = vi.fn();
	if (snapshot === "loading") {
		vi.mocked(useSession).mockReturnValue({ status: "loading", refresh });
		return;
	}
	vi.mocked(useSession).mockReturnValue({
		status: "ready",
		authEnabled: true,
		user: snapshot === "user" ? { id: "u1", email: "a@example.com", name: "測試" } : null,
		refresh,
	});
}

describe("useRoundStore 的儲存模式選擇器", () => {
	const fetchMock = vi.fn<typeof fetch>();
	const applyRemotePlayers = vi.fn();
	const reloadRemotePlayers = vi.fn();
	const players: Player[] = [
		makePlayer({ id: "p1" }),
		makePlayer({ id: "p2" }),
		makePlayer({ id: "p3" }),
		makePlayer({ id: "p4" }),
	];

	beforeEach(() => {
		localStorage.clear();
		fetchMock.mockReset();
		applyRemotePlayers.mockReset();
		reloadRemotePlayers.mockReset();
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

	function renderStore() {
		return renderHook(() =>
			useRoundStore({ players, updatePlayer: vi.fn(), applyRemotePlayers, reloadRemotePlayers }),
		);
	}

	it("雲端模式下產生對戰不寫入本機回合與歷史", async () => {
		mockSession("user");
		fetchMock.mockImplementation((input, init) => {
			const method = init?.method ?? "GET";
			if (method === "GET" && String(input) === REMOTE_ROUND_PATH) {
				return Promise.resolve(jsonResponse({ data: null, version: 0 }));
			}
			if (method === "GET" && String(input) === REMOTE_SLOTS_PATH) {
				return Promise.resolve(jsonResponse({ items: [] }));
			}
			if (method === "PUT" && String(input) === REMOTE_ROUND_PATH) {
				const { data } = JSON.parse(String(init?.body));
				return Promise.resolve(jsonResponse({ data, version: 1 }));
			}
			return Promise.reject(new Error(`unexpected fetch: ${method} ${String(input)}`));
		});
		const { result } = renderStore();
		await waitFor(() => expect(result.current.syncStatus).toBe("synced"));

		act(() => {
			result.current.generateRound({ format: "doubles", courtCount: 1 });
		});
		await waitFor(() => expect(result.current.syncStatus).toBe("synced"));

		expect(result.current.round).not.toBeNull();
		expect(localStorage.getItem(ROUND_STORAGE_KEY)).toBeNull();
		expect(localStorage.getItem(HISTORY_STORAGE_KEY)).toBeNull();
		const puts = fetchMock.mock.calls.filter(
			([input, init]) => String(input) === REMOTE_ROUND_PATH && init?.method === "PUT",
		);
		expect(puts).toHaveLength(1);
	});

	it("已登入時改用雲端回合並回傳 syncStatus 與雲端分槽", async () => {
		mockSession("user");
		const created = createRound({
			players,
			format: "doubles",
			courtCount: 1,
			previousRound: null,
			now: "2026-08-23T00:00:00.000Z",
			newMatchId: () => "match-1",
		});
		if (!created.ok) throw new Error("測試前置失敗：createRound 未成功");
		const slot = { ...createInitialState(), matchId: "match-1" };
		fetchMock.mockImplementation((input) => {
			if (String(input) === REMOTE_ROUND_PATH) {
				return Promise.resolve(jsonResponse({ data: created.round, version: 2 }));
			}
			if (String(input) === REMOTE_SLOTS_PATH) {
				return Promise.resolve(jsonResponse({ items: [{ data: slot, version: 1 }] }));
			}
			return Promise.reject(new Error(`unexpected fetch: ${String(input)}`));
		});

		const { result } = renderStore();
		await waitFor(() => expect(result.current.syncStatus).toBe("synced"));

		expect(result.current.round).toEqual(created.round);
		expect(result.current.remoteMatchSlots).toEqual({ "match-1": slot });
		expect(result.current.history).toEqual([]);
	});

	it("session 載入中或訪客時走本機回合且 syncStatus 為 local", async () => {
		for (const snapshot of ["loading", "guest"] as const) {
			localStorage.clear();
			mockSession(snapshot);
			const { result, unmount } = renderStore();

			act(() => {
				result.current.generateRound({ format: "doubles", courtCount: 1 });
			});

			expect(result.current.syncStatus).toBe("local");
			expect(result.current.remoteMatchSlots).toBeNull();
			expect(result.current.round).not.toBeNull();
			expect(localStorage.getItem(ROUND_STORAGE_KEY)).not.toBeNull();
			unmount();
		}
		expect(fetchMock).not.toHaveBeenCalled();
	});
	it("選擇器把名單 port、名單狀態與 401 處理交給雲端實作", async () => {
		const updatePlayer = vi.fn();
		const refresh = vi.fn();
		vi.mocked(useSession).mockReturnValue({
			status: "ready",
			authEnabled: true,
			user: { id: "u1", email: "a@example.com", name: "測試" },
			refresh,
		});
		const round = createRound({
			players,
			format: "doubles",
			courtCount: 1,
			previousRound: null,
			now: "2026-08-23T00:00:00.000Z",
			newMatchId: () => "match-1",
		});
		if (!round.ok) throw new Error("測試前置失敗：createRound 未成功");
		const scored = submitScore({
			round: round.round,
			players,
			matchId: "match-1",
			rawScoreA: "11",
			rawScoreB: "7",
			now: "2026-08-23T00:05:00.000Z",
		});
		if (!scored.ok) throw new Error("測試前置失敗：submitScore 未成功");
		fetchMock.mockImplementation((input, init) => {
			const method = init?.method ?? "GET";
			if (method === "GET" && String(input) === REMOTE_ROUND_PATH) {
				return Promise.resolve(jsonResponse({ data: round.round, version: 3 }));
			}
			if (method === "GET" && String(input) === REMOTE_SLOTS_PATH) {
				return Promise.resolve(jsonResponse({ items: [] }));
			}
			if (method === "POST") {
				return Promise.resolve(
					jsonResponse({
						round: { data: scored.round, version: 4 },
						players: scored.playerPatches.map((patch) => ({
							data: { ...players.find((player) => player.id === patch.id)!, rating: patch.rating },
							version: 2,
						})),
						historyEntry: scored.historyEntry,
						boundaryHits: [],
					}),
				);
			}
			return Promise.reject(new Error(`unexpected fetch: ${method} ${String(input)}`));
		});

		// 名單載入中：雲端 submitScore 不送出
		const { result, rerender } = renderHook(
			(props: { rosterSyncStatus: "loading" | "synced" }) =>
				useRoundStore({
					players,
					updatePlayer,
					applyRemotePlayers,
					reloadRemotePlayers,
					rosterSyncStatus: props.rosterSyncStatus,
				}),
			{ initialProps: { rosterSyncStatus: "loading" } },
		);
		await waitFor(() => expect(result.current.syncStatus).toBe("synced"));
		let blocked: SubmitScoreResult | undefined;
		act(() => {
			blocked = result.current.submitScore("match-1", "11", "7");
		});
		expect(blocked?.ok).toBe(false);
		expect(fetchMock.mock.calls.filter(([, init]) => init?.method === "POST")).toHaveLength(0);

		// 名單就緒後送出成功，回應的參賽者交給 applyRemotePlayers
		rerender({ rosterSyncStatus: "synced" });
		act(() => {
			result.current.submitScore("match-1", "11", "7");
		});
		await waitFor(() => expect(applyRemotePlayers).toHaveBeenCalledTimes(1));
		expect(updatePlayer).not.toHaveBeenCalled();

		// 401 交給 session.refresh
		fetchMock.mockReset();
		fetchMock.mockImplementation(() => Promise.resolve(new Response(null, { status: 401 })));
		const second = renderStore();
		await waitFor(() => expect(refresh).toHaveBeenCalled());
		second.unmount();
	});

	it("雲端 PUT 回 409 時選擇器呼叫 reloadRemotePlayers", async () => {
		mockSession("user");
		const paths: string[] = [];
		fetchMock.mockImplementation((input, init) => {
			const method = init?.method ?? "GET";
			paths.push(`${method} ${String(input)}`);
			if (method === "PUT") return Promise.resolve(new Response(null, { status: 409 }));
			if (String(input) === REMOTE_ROUND_PATH) {
				return Promise.resolve(jsonResponse({ data: null, version: 0 }));
			}
			return Promise.resolve(jsonResponse({ items: [] }));
		});
		const { result } = renderStore();
		await waitFor(() => expect(result.current.syncStatus).toBe("synced"));

		act(() => {
			result.current.generateRound({ format: "doubles", courtCount: 1 });
		});
		await waitFor(() => expect(result.current.syncStatus).toBe("conflict"));
		expect(reloadRemotePlayers).toHaveBeenCalledTimes(1);
	});
	it("雲端模式產生下一輪時，上一輪休息者的休息次數在 PUT 成功後經 updatePlayer 結算", async () => {
		mockSession("user");
		const six = Array.from({ length: 6 }, (_, index) => makePlayer({ id: `q${index + 1}` }));
		const previous = createRound({
			players: six,
			format: "singles",
			courtCount: 1,
			previousRound: null,
			now: "2026-08-23T00:00:00.000Z",
			newMatchId: () => "match-1",
		});
		if (!previous.ok) throw new Error("測試前置失敗：createRound 未成功");
		fetchMock.mockImplementation((input, init) => {
			const method = init?.method ?? "GET";
			if (method === "GET" && String(input) === REMOTE_ROUND_PATH) {
				return Promise.resolve(jsonResponse({ data: previous.round, version: 2 }));
			}
			if (method === "GET" && String(input) === REMOTE_SLOTS_PATH) {
				return Promise.resolve(jsonResponse({ items: [] }));
			}
			if (method === "PUT" && String(input) === REMOTE_ROUND_PATH) {
				const { data } = JSON.parse(String(init?.body));
				return Promise.resolve(jsonResponse({ data, version: 3 }));
			}
			return Promise.reject(new Error(`unexpected fetch: ${method} ${String(input)}`));
		});
		const updatePlayer = vi.fn();
		const { result } = renderHook(() =>
			useRoundStore({ players: six, updatePlayer, applyRemotePlayers, reloadRemotePlayers }),
		);
		await waitFor(() => expect(result.current.syncStatus).toBe("synced"));

		act(() => {
			result.current.generateRound({ format: "singles", courtCount: 1 });
		});
		expect(updatePlayer).not.toHaveBeenCalled();
		await waitFor(() => expect(updatePlayer).toHaveBeenCalled());
		const resting = previous.round.restingPlayerIds;
		expect(updatePlayer).toHaveBeenCalledTimes(resting.length);
		for (const id of resting) {
			expect(updatePlayer).toHaveBeenCalledWith(id, { restCount: 1 });
		}
	});

	it("雲端模式不使用訪客時期的本機回合與歷史", async () => {
		const created = createRound({
			players,
			format: "doubles",
			courtCount: 1,
			previousRound: null,
			now: "2026-08-23T00:00:00.000Z",
			newMatchId: () => "match-1",
		});
		if (!created.ok) throw new Error("測試前置失敗：createRound 未成功");
		const scored = submitScore({
			round: created.round,
			players,
			matchId: "match-1",
			rawScoreA: "11",
			rawScoreB: "7",
			now: "2026-08-23T00:05:00.000Z",
		});
		if (!scored.ok) throw new Error("測試前置失敗：submitScore 未成功");
		writeRound(scored.round);
		writeHistory([scored.historyEntry]);

		mockSession("user");
		fetchMock.mockImplementation((input) => {
			if (String(input) === REMOTE_ROUND_PATH) {
				return Promise.resolve(jsonResponse({ data: null, version: 0 }));
			}
			return Promise.resolve(jsonResponse({ items: [] }));
		});
		const { result } = renderStore();
		await waitFor(() => expect(result.current.syncStatus).toBe("synced"));

		expect(result.current.round).toBeNull();
		expect(result.current.history).toEqual([]);
		// 雲端模式不動訪客時期留在本機的資料
		expect(readRound()).toEqual(scored.round);
		expect(readHistory().entries).toEqual([scored.historyEntry]);
	});

	it("選擇器把 session 的 user id 傳給雲端 hook", async () => {
		const sessionOf = (id: string) =>
			({
				status: "ready",
				authEnabled: true,
				user: { id, email: `${id}@example.com`, name: id },
				refresh: vi.fn(),
			}) as const;
		function expectedUsers(path: string): Array<string | null> {
			return fetchMock.mock.calls
				.filter(([input]) => String(input) === path)
				.map(([, init]) => new Headers(init?.headers).get("X-Expected-User-Id"));
		}
		fetchMock.mockImplementation((input) => {
			if (String(input) === REMOTE_ROUND_PATH) {
				return Promise.resolve(jsonResponse({ data: null, version: 0 }));
			}
			return Promise.resolve(jsonResponse({ items: [] }));
		});

		vi.mocked(useSession).mockReturnValue(sessionOf("user-a"));
		const { result, rerender, unmount } = renderStore();
		await waitFor(() => expect(result.current.syncStatus).toBe("synced"));
		expect(expectedUsers(REMOTE_ROUND_PATH)).toEqual(["user-a"]);
		expect(expectedUsers(REMOTE_SLOTS_PATH)).toEqual(["user-a"]);
		vi.mocked(useSession).mockReturnValue(sessionOf("user-b"));
		rerender();
		await waitFor(() => expect(expectedUsers(REMOTE_ROUND_PATH)).toEqual(["user-a", "user-b"]));
		expect(expectedUsers(REMOTE_SLOTS_PATH)).toEqual(["user-a", "user-b"]);
		unmount();

		// session 載入中與訪客沒有任何使用者資料請求
		fetchMock.mockClear();
		for (const snapshot of ["loading", "guest"] as const) {
			mockSession(snapshot);
			renderStore().unmount();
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

	function seedLocalRound() {
		const created = createRound({
			players,
			format: "doubles",
			courtCount: 1,
			previousRound: null,
			now: "2026-08-23T00:00:00.000Z",
			newMatchId: () => "match-1",
		});
		if (!created.ok) throw new Error("測試前置失敗：createRound 未成功");
		writeRound(created.round);
		return created.round;
	}

	it("session 等待中時不回傳本機回合與歷史、syncStatus 為 pending 且操作不生效", () => {
		// 5 位參賽者：雙打 1 場會有 1 人休息，本機版 swapMatchPlayer 才能成功，
		// 等待中若誤走本機路徑，換人結果會變 ok: true 而讓測試轉紅
		const swapPlayers: Player[] = Array.from({ length: 5 }, (_, index) =>
			makePlayer({ id: `p${index + 1}` }),
		);
		const created = createRound({
			players: swapPlayers,
			format: "doubles",
			courtCount: 1,
			previousRound: null,
			now: "2026-08-23T00:00:00.000Z",
			newMatchId: () => "match-1",
		});
		if (!created.ok) throw new Error("測試前置失敗：createRound 未成功");
		writeRound(created.round);
		const localRound = created.round;
		const submitted = submitScore({
			round: localRound,
			players: swapPlayers,
			matchId: localRound.matches[0].id,
			rawScoreA: "11",
			rawScoreB: "5",
			now: "2026-08-23T00:05:00.000Z",
		});
		if (!submitted.ok) throw new Error("測試前置失敗：submitScore 未成功");
		writeHistory([submitted.historyEntry]);
		const roundBefore = JSON.parse(localStorage.getItem(ROUND_STORAGE_KEY)!);
		const historyBefore = JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY)!);
		vi.mocked(useSession).mockReturnValue(pendingSession);
		const updatePlayer = vi.fn();

		const { result } = renderHook(() =>
			useRoundStore({ players: swapPlayers, updatePlayer, applyRemotePlayers, reloadRemotePlayers }),
		);

		expect(result.current.round).toBeNull();
		expect(result.current.history).toEqual([]);
		expect(result.current.droppedCount).toBe(0);
		expect(result.current.syncStatus).toBe("pending");
		expect(result.current.remoteMatchSlots).toBeNull();

		let generated: ReturnType<typeof result.current.generateRound> | undefined;
		act(() => {
			generated = result.current.generateRound({ format: "doubles", courtCount: 1 });
		});

		// 其餘六個操作同樣必須回 ok: false，且不碰本機 key、不通知名單、不發請求
		const otherResults: Array<{ ok: boolean }> = [];
		act(() => {
			otherResults.push(
				result.current.resetIncompleteMatches(),
				result.current.submitScore(localRound.matches[0].id, "11", "5"),
				result.current.setTargetScore(15),
				result.current.setTimerDuration(10),
				result.current.startTimer(),
				result.current.swapMatchPlayer(
					localRound.matches[0].id,
					localRound.matches[0].teams[0].playerIds[0],
					localRound.restingPlayerIds[0],
				),
			);
		});
		expect(otherResults).toHaveLength(6);
		expect(otherResults.every((r) => r.ok === false)).toBe(true);

		expect(generated?.ok).toBe(false);
		expect(result.current.round).toBeNull();
		expect(JSON.parse(localStorage.getItem(ROUND_STORAGE_KEY)!)).toEqual(roundBefore);
		expect(JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY)!)).toEqual(historyBefore);
		expect(updatePlayer).not.toHaveBeenCalled();
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("本機回合讀入前 syncStatus 為 pending，讀入後為 local 且無資料時也會轉為 local", () => {
		vi.mocked(useSession).mockReturnValue(guestSession);

		// 第一輪：有一輪本機回合
		seedLocalRound();
		const seen: Array<[string, boolean]> = [];
		const first = renderHook(() => {
			const store = useRoundStore({ players, updatePlayer: vi.fn() });
			// 於 render 階段（effect 執行前）同步記錄，第一筆即為讀入前的值
			seen.push([store.syncStatus, store.round !== null]);
			return store;
		});
		expect(seen[0][0]).toBe("pending");
		expect(seen[seen.length - 1]).toEqual(["local", true]);
		expect(seen).not.toContainEqual(["local", false]);
		first.unmount();

		// 第二輪：沒有本機資料，讀入旗標仍要標記
		localStorage.clear();
		const seenEmpty: string[] = [];
		renderHook(() => {
			const store = useRoundStore({ players, updatePlayer: vi.fn() });
			seenEmpty.push(store.syncStatus);
			return store;
		});
		expect(seenEmpty[0]).toBe("pending");
		expect(seenEmpty[seenEmpty.length - 1]).toBe("local");
	});

	it("session 無法確認時 syncStatus 為 unavailable 且不回傳本機回合與歷史", () => {
		// 5 位參賽者的 fixture 與上一條相同：等待中若誤走本機路徑，換人結果會變 ok: true
		const swapPlayers: Player[] = Array.from({ length: 5 }, (_, index) =>
			makePlayer({ id: `p${index + 1}` }),
		);
		const created = createRound({
			players: swapPlayers,
			format: "doubles",
			courtCount: 1,
			previousRound: null,
			now: "2026-08-23T00:00:00.000Z",
			newMatchId: () => "match-1",
		});
		if (!created.ok) throw new Error("測試前置失敗：createRound 未成功");
		writeRound(created.round);
		const localRound = created.round;
		const submitted = submitScore({
			round: localRound,
			players: swapPlayers,
			matchId: localRound.matches[0].id,
			rawScoreA: "11",
			rawScoreB: "5",
			now: "2026-08-23T00:05:00.000Z",
		});
		if (!submitted.ok) throw new Error("測試前置失敗：submitScore 未成功");
		writeHistory([submitted.historyEntry]);
		const roundBefore = JSON.parse(localStorage.getItem(ROUND_STORAGE_KEY)!);
		const historyBefore = JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY)!);
		vi.mocked(useSession).mockReturnValue({
			status: "loading",
			signedInHint: true,
			unavailable: true,
			hydrated: true,
			refresh: vi.fn(),
		});

		const { result } = renderHook(() =>
			useRoundStore({
				players: swapPlayers,
				updatePlayer: vi.fn(),
				applyRemotePlayers,
				reloadRemotePlayers,
				rosterSyncStatus: "unavailable",
			}),
		);

		expect(result.current.round).toBeNull();
		expect(result.current.history).toEqual([]);
		expect(result.current.syncStatus).toBe("unavailable");
		expect(result.current.remoteMatchSlots).toBeNull();

		let generated: ReturnType<typeof result.current.generateRound> | undefined;
		act(() => {
			generated = result.current.generateRound({ format: "doubles", courtCount: 1 });
		});

		expect(generated?.ok).toBe(false);
		expect(JSON.parse(localStorage.getItem(ROUND_STORAGE_KEY)!)).toEqual(roundBefore);
		expect(JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY)!)).toEqual(historyBefore);
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
