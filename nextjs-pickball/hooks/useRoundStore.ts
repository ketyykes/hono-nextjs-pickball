// hooks/useRoundStore.ts
"use client";

import { useEffect, useReducer, useRef } from "react";
import {
	createRound,
	resetIncompleteMatches as resetIncompleteMatchesPure,
	submitScore as submitScorePure,
	setTargetScore as setTargetScorePure,
	setScoringMode as setScoringModePure,
	setTimerDuration as setTimerDurationPure,
	startTimer as startTimerPure,
	swapMatchPlayer as swapMatchPlayerPure,
	SUBMIT_SCORE_FAILURE_CODE,
	SET_TARGET_SCORE_FAILURE_CODE,
	SET_SCORING_MODE_FAILURE_CODE,
	SET_TIMER_DURATION_FAILURE_CODE,
	START_TIMER_FAILURE_CODE,
	SWAP_MATCH_PLAYER_FAILURE_CODE,
} from "@pickball/core/matchmaker/round";
import { newSessionRestResets } from "@pickball/core/matchmaker/rest-baseline";
import { clearDiscardedMatchSlots } from "@/lib/matchmaker/scoreboard-binding";
import { clearAllMatchSlots } from "@/lib/scoreboard/match-slots";
import type { CreateRoundInput } from "@pickball/core/matchmaker/round";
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
import { readRound, writeRound, readHistory, writeHistory } from "@/lib/matchmaker/round-storage";
import type { UpdatePlayerPatch } from "@/lib/matchmaker/roster";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import type {
	Round,
	RoundScoringMode,
	RoundTargetScore,
	RoundTimerDurationMinutes,
} from "@pickball/core/matchmaker/round-types";
import type { Player } from "@pickball/core/matchmaker/types";
import type { ScoreboardState } from "@pickball/core/scoreboard/types";
import { useSession } from "@/hooks/useSession";
import { useRemoteRoundStore } from "@/hooks/useRemoteRoundStore";
import { pendingDataStatus, resolveStorageMode } from "@/lib/sync/storage-mode";
import { localDataStatus, type DataStatus, type SyncStatus } from "@/lib/sync/sync-status";

// 回合 store 的 state 形狀。history 由兩條路徑寫入：mount 時 hydrate 既有歷史，
// 送出比分時（submitScore）把新完成的一場附加進來。droppedCount 只由 hydrate
// 路徑寫入，對外暴露讀取持久化資料時被丟棄的損壞筆數——比照 useRosterStore 已
// 匯出 droppedCount 的既有做法。現況：對戰頁尚未在畫面上消費這個值，是已知缺口。
interface RoundStoreState {
	round: Round | null;
	history: MatchHistoryEntry[];
	droppedCount: number;
}

// HYDRATE：mount 後把 localStorage 讀到的回合與歷史灌入 state（沿用 useRosterStore
// 的 SSR/CSR 一致性理由）。GENERATE_ROUND／RESET_INCOMPLETE_MATCHES：只取代 round，
// 對應的名單／休息次數 patch 不經過本 reducer——那些 patch 屬於名單（roster port），
// 本 store 不擁有名單狀態。SUBMIT_SCORE：取代 round 並把新完成
// 的一場附加進 history；playerPatches 同樣不經過本 reducer，套用方式見下方 submitScore。
type RoundStoreAction =
	| { type: "HYDRATE"; round: Round | null; history: MatchHistoryEntry[]; droppedCount: number }
	| { type: "GENERATE_ROUND"; round: Round }
	| { type: "RESET_INCOMPLETE_MATCHES"; round: Round }
	| { type: "SUBMIT_SCORE"; round: Round; historyEntry: MatchHistoryEntry }
	| { type: "SET_TARGET_SCORE"; round: Round }
	| { type: "SET_SCORING_MODE"; round: Round }
	| { type: "SET_TIMER_DURATION"; round: Round }
	| { type: "START_TIMER"; round: Round }
	| { type: "SWAP_MATCH_PLAYER"; round: Round }
	| { type: "CLEAR_ROUND" };

function createInitialState(): RoundStoreState {
	return { round: null, history: [], droppedCount: 0 };
}

function roundStoreReducer(state: RoundStoreState, action: RoundStoreAction): RoundStoreState {
	switch (action.type) {
		case "HYDRATE":
			return { round: action.round, history: action.history, droppedCount: action.droppedCount };
		case "GENERATE_ROUND":
			return { ...state, round: action.round };
		case "RESET_INCOMPLETE_MATCHES":
			return { ...state, round: action.round };
		case "SUBMIT_SCORE":
			return { ...state, round: action.round, history: [...state.history, action.historyEntry] };
		case "SET_TARGET_SCORE":
			return { ...state, round: action.round };
		case "SET_SCORING_MODE":
			return { ...state, round: action.round };
		case "SET_TIMER_DURATION":
			return { ...state, round: action.round };
		case "START_TIMER":
			return { ...state, round: action.round };
		case "SWAP_MATCH_PLAYER":
			return { ...state, round: action.round };
		case "CLEAR_ROUND":
			// 只清回合：歷史是跨球聚的長期資料，不在開新球聚的清除範圍
			return { ...state, round: null };
		default:
			return state;
	}
}

/** useRoundStore 的注入埠：本 store 不擁有名單，`updatePlayer`
 * 的簽章與 `useRosterStore` 匯出的同名函式逐字相同，頁面層直接把後者的回傳值傳入即可。
 * SHALL NOT 在本 hook 內部呼叫 `useRosterStore()`——那會產生第二個名單 reducer 實例，
 * 兩個實例各自寫回同一個 LocalStorage key，最後寫的會贏，是典型的靜默資料遺失。 */
export interface UseRoundStoreOptions {
	readonly players: readonly Player[];
	readonly updatePlayer: (id: string, patch: UpdatePlayerPatch) => void;
	/** 雲端模式用：後端寫入評分後，把回應中的參賽者套進畫面（由 `useRosterStore` 提供）。
	 * 選填是為了讓只用本機模式的既有呼叫端不必改動；省略時為不做事的函式。 */
	readonly applyRemotePlayers?: (items: { data: Player; version: number }[]) => void;
	/** 雲端模式用：回合衝突時重新載入雲端名單（由 `useRosterStore` 提供）。省略時為不做事的函式。 */
	readonly reloadRemotePlayers?: () => void;
	/** 雲端模式用：名單的同步狀態。名單載入中或載入失敗時雲端 submitScore 不送出，
	 * 頁面也應把它列入自動回填 effect 的依賴，讓載入完成後重跑。 */
	readonly rosterSyncStatus?: DataStatus;
}

/** generateRound 對外的輸入：`players`／`previousRound` 取自 hook 目前握有的狀態，
 * `now`／`newMatchId` 由本 hook 注入——`round.ts` 的 `createRound` 是純函式，其註解載明
 * 「時間與場次 id 一律由呼叫端注入」，而本 hook 就是那個呼叫端。呼叫端因此不需要
 * 自己產生時間戳記或場次 id。 */
export type GenerateRoundInput = Omit<CreateRoundInput, "players" | "previousRound" | "now" | "newMatchId">;

// 泛型參數是 syncStatus 的值域：雲端 hook 只會回報 SyncStatus（預設值），
// 只有選擇器會多回報 pending，所以選擇器才宣告 UseRoundStoreResult<DataStatus>。
export interface UseRoundStoreResult<Status extends DataStatus = SyncStatus> {
	round: Round | null;
	history: MatchHistoryEntry[];
	/** 讀取持久化歷史時被丟棄的損壞筆數，> 0 時 UI 需提示使用者。 */
	droppedCount: number;
	/** 產生新一輪：失敗時（`ok: false`）不套用任何變動，回傳值即失敗結果供 UI 顯示訊息。 */
	generateRound: (input: GenerateRoundInput) => CreateRoundResult;
	/** 重排本輪尚未比賽的人：委派 round.ts 的 resetIncompleteMatches，失敗
	 * （`ok: false`）時不套用任何變動。 */
	resetIncompleteMatches: () => ResetIncompleteMatchesResult;
	/** 送出一場比分：委派 round.ts 的 submitScore，成功時依序完成三件事——套用
	 * 新回合、把 historyEntry 併入歷史、把每筆 playerPatches 交給 roster port 的
	 * updatePlayer；失敗（`ok: false`）時三者皆不觸碰，不會出現部分更新。 */
	submitScore: (matchId: string, rawScoreA: string, rawScoreB: string) => SubmitScoreResult;
	/** 更改本輪目標分數：委派 round.ts 的 setTargetScore（該輪所有場次皆為 pending
	 * 時才允許），失敗（`ok: false`）時不套用任何變動（match-stage
	 * 「目標分數選擇器在開始計分前可更改」——8.6 起才有非測試呼叫端接上這個原本懸空的純函式）。 */
	setTargetScore: (targetScore: RoundTargetScore) => SetTargetScoreResult;
	/** 更改本輪計分方式：委派 round.ts 的 setScoringMode（鎖定條件與 setTargetScore 相同，
	 * 該輪所有場次皆為 pending 時才允許），失敗（`ok: false`）時不套用任何變動。 */
	setScoringMode: (scoringMode: RoundScoringMode) => SetScoringModeResult;
	/** 更改本輪計時長度：委派 round.ts 的 setTimerDuration（鎖定條件與 setTargetScore 相同，
	 * 該輪所有場次仍為 pending 時才允許），失敗（`ok: false`）時不套用任何變動；成功時一律
	 * 得到全新的 timer 物件（`startedAt` 重置為 `null`，見 round.ts 該函式的註解）；傳入 `null`
	 * 則取消計時（`timer` 變為 `null`）。 */
	setTimerDuration: (durationMinutes: RoundTimerDurationMinutes | null) => SetTimerDurationResult;
	/** 開始本輪計時：委派 round.ts 的 startTimer（本輪已設定計時長度且尚未開始時才允許，
	 * 與是否已開始計分無關），`now` 由本 hook 以 `new Date().toISOString()` 注入；失敗
	 * （`ok: false`）時不套用任何變動。 */
	startTimer: () => StartTimerResult;
	/** 臨時換人：委派 round.ts 的 swapMatchPlayer，把某場 pending 場次中一位在場球員換成
	 * 休息名單中的另一位球員，失敗（`ok: false`）時不套用任何變動。 */
	swapMatchPlayer: (matchId: string, outPlayerId: string, inPlayerId: string) => SwapMatchPlayerResult;
	/** 開新球聚：清除目前回合與所有場次分槽，並把休息次數大於 0 的參賽者（含暫停出場者）歸零。
	 * 不改動強度分數、出場數、出場狀態、歷史與獨立計分板；沒有失敗結果——本機模式不可能失敗，
	 * 雲端模式的失敗以同步狀態呈現。雲端模式在尚未載入完成時不動作。 */
	startNewSession: () => void;
	/** 本機模式在回合讀入前為 pending、讀入後恆為 local；儲存模式未定時為 pending；
	 * 雲端模式反映載入與儲存狀態。 */
	syncStatus: Status;
	/** 雲端模式為雲端目前回合的場次分槽；本機模式恆為 null（呼叫端沿用 `readMatchSlots()`）。 */
	remoteMatchSlots: Record<string, ScoreboardState> | null;
}

// 本機實作不知道同步狀態，由選擇器補上；hydrated 是本機回合與歷史是否已讀入，
// 供選擇器決定 syncStatus 要回 pending 還是 local。
type LocalRoundStoreResult = Omit<
	UseRoundStoreResult<DataStatus>,
	"syncStatus" | "remoteMatchSlots"
> & { hydrated: boolean };

function doNothing(): void {}

// 整合 reducer 與 localStorage，結構比照 useRosterStore.ts：write effect 放前面
// （mount 時 ref=false 故跳過）、read/hydrate effect 放後面，避免 read 前就被
// write effect 用初始（空）state 覆蓋 localStorage 的競態。
export function useLocalRoundStore(options: UseRoundStoreOptions): LocalRoundStoreResult {
	const { players, updatePlayer } = options;

	// 惰性初始化用 createInitialState 本身（不取參數），不用 `(_arg) => createInitialState()`
	// 包一層——後者會多出一個未使用的形參，觸發 no-unused-vars（useRosterStore.ts 已有此
	// 既存 warning，本檔沿用同一慣例但改以無參數函式直接滿足 useReducer 的惰性初始化簽章，
	// 不重蹈同一個 warning）。
	const [state, dispatch] = useReducer(roundStoreReducer, undefined, createInitialState);
	const hasHydratedRef = useRef(false);
	// 讀入旗標是獨立 state，不放進 reducer：無資料時不 dispatch HYDRATE 是為了不產生新的
	// state 參考（否則 write effect 會把初始值寫回 localStorage），旗標則不影響 state 參考。
	// 用 useReducer 而非 useState：react-hooks/set-state-in-effect 不適用於 dispatch。
	const [hydrated, markHydrated] = useReducer(() => true, false);

	useEffect(() => {
		if (!hasHydratedRef.current) return;
		writeRound(state.round);
	}, [state.round]);

	// 歷史的寫入 effect，結構比照上面的回合寫入 effect：只在 hydrate 完成後才寫回，
	// 避免 mount 時以初始（空）history 覆蓋 localStorage 既有資料。submitScore 因此
	// 不需要自己呼叫 writeHistory——dispatch 後 state.history 變動，本 effect 自動接手。
	useEffect(() => {
		if (!hasHydratedRef.current) return;
		writeHistory(state.history);
	}, [state.history]);

	useEffect(() => {
		const round = readRound();
		const { entries, droppedCount } = readHistory();
		// 沒有任何持久化資料時不 dispatch，避免無意義的 state 參考變動
		// （呼應 useRosterStore 的 `if (players.length > 0 || droppedCount > 0)` 寫法）。
		if (round !== null || entries.length > 0 || droppedCount > 0) {
			dispatch({ type: "HYDRATE", round, history: entries, droppedCount });
		}
		hasHydratedRef.current = true;
		// 無論有沒有本機資料都標記，讀入後選擇器才會從 pending 轉為 local
		markHydrated();
		return () => {
			// React Strict Mode 下 dev 會 unmount 再重新 mount，重置 ref 使下一次 mount
			// 的 write effect 不會以初始（空）state 覆蓋 localStorage。
			hasHydratedRef.current = false;
		};
	}, []);

	// 已知限制（留給接上按鈕的 milestone）：本函式在 render scope 讀 state.round，
	// 同一次 render 內連呼兩次會共用同一份舊值，第二次的 previousRound 仍是上上輪，
	// 結果是輪次編號少前進一次。休息結算本身不受影響——restSettlements 帶的是
	// 「原值 + 1」的絕對值 patch 而非差值，重複套用同一份結果相同。不改用「把
	// state.round 的讀取搬進 reducer」來根治：那會迫使 reducer 呼叫 crypto.randomUUID()
	// 與 new Date() 而不再是純函式，也讓本函式無法同步回傳 CreateRoundResult 供 UI
	// 判斷 ok。UI 端 MUST 確保一次互動只呼叫一次。resetIncompleteMatches／submitScore／
	// swapMatchPlayer 同樣讀 render scope 的 state.round，適用同一條限制（換人尤其明顯：
	// 同一次 render 內連換兩次，第二次會以換人前的回合為基底，第一次的換人結果被覆蓋掉）。
	//
	// 「本輪結束」＝產生新一輪的那一刻：createRound() 一次算出
	// 新回合與 restSettlements，本函式在同一次同步呼叫內依序 dispatch 新回合、
	// 並把每筆 restSettlement 交給 roster port 的 updatePlayer——失敗（result.ok
	// 為 false）時兩者皆不觸碰，不會出現「休息次數已加但回合沒換」的中途狀態。
	function generateRound(input: GenerateRoundInput): CreateRoundResult {
		const result = createRound({
			...input,
			players,
			previousRound: state.round,
			now: new Date().toISOString(),
			newMatchId: () => crypto.randomUUID(),
		});

		if (result.ok) {
			dispatch({ type: "GENERATE_ROUND", round: result.round });
			for (const settlement of result.restSettlements) {
				updatePlayer(settlement.id, { restCount: settlement.restCount });
			}
		}

		return result;
	}

	// 重排本輪尚未比賽的人：resetIncompleteMatches 回傳值
	// 刻意不含 restCount patch（重排不是本輪結束，見 round.ts 該函式的註解），本函式因此
	// 只需 dispatch 新回合，不需要像 generateRound 那樣額外套用休息結算。
	//
	// 先保留 dispatch 前的 state.round（重排前回合）：resetIncompleteMatchesPure 成功時
	// 保證呼叫當下 state.round 不為 null（否則會回傳 NO_ROUND 失敗），但型別上
	// 仍是 Round | null，故在此以區域變數收斂——清槽（round-lifecycle 的清槽
	// Requirement）需要「重排前」與「重排後」兩份回合比對出被丟棄的場次 id，
	// 清除範圍的判斷只在 clearDiscardedMatchSlots 一處定義，本函式只負責接線。
	//
	// `previousRound !== null` 這個型別收斂目前是不可達分支（純函式契約保證 ok 時
	// previousRound 必不為 null），只用來滿足 clearDiscardedMatchSlots 的參數型別，
	// 因此判斷範圍只包住清槽這一條語句：dispatch 只依賴 result.ok，不受此收斂牽連。
	// 這樣一來，若日後純函式契約改變而真的出現「ok 為 true 但 previousRound 為 null」
	// 的情況，頂多是清槽被跳過，成功的重排仍會照常 dispatch、回合仍會更新——不會因為
	// 一個本來只為型別安全而設的判斷，把整次成功的重排連同 dispatch 一起靜默吞掉。
	function resetIncompleteMatches(): ResetIncompleteMatchesResult {
		const previousRound = state.round;
		const result = resetIncompleteMatchesPure(previousRound, players, {
			newMatchId: () => crypto.randomUUID(),
		});

		if (result.ok) {
			dispatch({ type: "RESET_INCOMPLETE_MATCHES", round: result.round });
			if (previousRound !== null) {
				clearDiscardedMatchSlots(previousRound, result.round);
			}
		}

		return result;
	}

	// 原子性由「失敗時不套用任何變動」保證（round.ts submitScore 把 validateScoreInput
	// 放在最前面完成，失敗時回傳值裡沒有 historyEntry／playerPatches 可用）：本函式只在
	// result.ok 為 true 時才 dispatch 並呼叫 updatePlayer，失敗時 round／history／名單
	// 三者皆不觸碰。round／history 的持久化寫入交給上方兩個 write effect 各自對應
	// state.round／state.history 的變動自動處理，本函式不重複呼叫 writeRound／writeHistory
	// （比照 generateRound／resetIncompleteMatches 已建立的模式）。
	function submitScore(matchId: string, rawScoreA: string, rawScoreB: string): SubmitScoreResult {
		// 本機回合不存在時，submitScore／setTargetScore／setTimerDuration／startTimer／
		// swapMatchPlayer 五個操作共用同一種防線（失敗只帶 roundStore 的 key，由對戰頁翻譯）。
		// 「找不到目前回合」與 round.ts 的 MATCH_NOT_FOUND（回合存在但 matchId 過期）是不同情境：
		// 這些操作只會在畫面已渲染出對應元件（只存在於 round !== null 的畫面）時被呼叫，
		// 所以此分支在目前的 UI 接線下不可達，純為型別安全而設。
		// 各處借用的 code 只是型別上相對貼切的成員，不代表情境真的是該 code 的語意：
		// setTargetScore／setScoringMode／setTimerDuration 只有 SCORING_STARTED 一個成員；
		// startTimer 的 ALREADY_STARTED 隱含計時已在跑，與回合不存在矛盾，故用 NOT_CONFIGURED；
		// swapMatchPlayer 與 submitScore 同樣借用 MATCH_NOT_FOUND。
		if (state.round === null) {
			return { ok: false, code: SUBMIT_SCORE_FAILURE_CODE.MATCH_NOT_FOUND, messageKey: "noActiveRound" };
		}

		const result = submitScorePure({
			round: state.round,
			players,
			matchId,
			rawScoreA,
			rawScoreB,
			now: new Date().toISOString(),
		});

		if (result.ok) {
			dispatch({ type: "SUBMIT_SCORE", round: result.round, historyEntry: result.historyEntry });
			for (const patch of result.playerPatches) {
				updatePlayer(patch.id, { rating: patch.rating, gamesPlayed: patch.gamesPlayed });
			}
		}

		return result;
	}

	// 更改本輪目標分數（match-stage「目標分數選擇器在開始計分前可更改」）：委派 round.ts 的
	// 純函式，成功時 dispatch 新回合；失敗（該輪已有場次非 pending）時不套用任何變動，
	// 形態比照 resetIncompleteMatches 的「呼叫純函式 → 判 ok → dispatch」。
	function setTargetScore(targetScore: RoundTargetScore): SetTargetScoreResult {
		if (state.round === null) {
			return {
				ok: false,
				code: SET_TARGET_SCORE_FAILURE_CODE.SCORING_STARTED,
				messageKey: "noActiveRound",
			};
		}

		const result = setTargetScorePure(state.round, targetScore);
		if (result.ok) {
			dispatch({ type: "SET_TARGET_SCORE", round: result.round });
		}

		return result;
	}

	// 更改本輪計分方式：委派 round.ts 的純函式，成功時 dispatch 新回合；失敗（該輪已有
	// 場次非 pending）時不套用任何變動，形態比照 setTargetScore 的
	// 「呼叫純函式 → 判 ok → dispatch」。
	function setScoringMode(scoringMode: RoundScoringMode): SetScoringModeResult {
		if (state.round === null) {
			return {
				ok: false,
				code: SET_SCORING_MODE_FAILURE_CODE.SCORING_STARTED,
				messageKey: "noActiveRound",
			};
		}

		const result = setScoringModePure(state.round, scoringMode);
		if (result.ok) {
			dispatch({ type: "SET_SCORING_MODE", round: result.round });
		}

		return result;
	}

	// 更改本輪計時長度：委派 round.ts 的純函式，成功時 dispatch 新回合；失敗（該輪已有
	// 場次非 pending）時不套用任何變動，形態比照 setTargetScore 的
	// 「呼叫純函式 → 判 ok → dispatch」。
	function setTimerDuration(durationMinutes: RoundTimerDurationMinutes | null): SetTimerDurationResult {
		if (state.round === null) {
			return {
				ok: false,
				code: SET_TIMER_DURATION_FAILURE_CODE.SCORING_STARTED,
				messageKey: "noActiveRound",
			};
		}

		const result = setTimerDurationPure(state.round, durationMinutes);
		if (result.ok) {
			dispatch({ type: "SET_TIMER_DURATION", round: result.round });
		}

		return result;
	}

	// 開始本輪計時：委派 round.ts 的純函式，`now` 由本 hook（呼叫端）以
	// `new Date().toISOString()` 注入——round.ts 的 startTimer 是純函式，時間一律由呼叫端
	// 提供；成功時 dispatch 新回合，失敗（尚未設定計時長度／已經開始計時）時不套用任何
	// 變動，形態比照 setTargetScore。
	function startTimer(): StartTimerResult {
		if (state.round === null) {
			return {
				ok: false,
				code: START_TIMER_FAILURE_CODE.NOT_CONFIGURED,
				messageKey: "noActiveRound",
			};
		}

		const result = startTimerPure(state.round, new Date().toISOString());
		if (result.ok) {
			dispatch({ type: "START_TIMER", round: result.round });
		}

		return result;
	}

	// 臨時換人（round-lifecycle 的「臨時換人（球員與休息名單互換）」Requirement）：委派
	// round.ts 的純函式，成功時 dispatch 新回合；失敗（五項前置條件任一不成立）時不套用
	// 任何變動，形態比照 setTargetScore 的「呼叫純函式 → 判 ok → dispatch」。
	function swapMatchPlayer(matchId: string, outPlayerId: string, inPlayerId: string): SwapMatchPlayerResult {
		if (state.round === null) {
			return {
				ok: false,
				code: SWAP_MATCH_PLAYER_FAILURE_CODE.MATCH_NOT_FOUND,
				messageKey: "noActiveRound",
			};
		}

		const result = swapMatchPlayerPure(state.round, matchId, outPlayerId, inPlayerId, players);
		if (result.ok) {
			dispatch({ type: "SWAP_MATCH_PLAYER", round: result.round });
		}

		return result;
	}

	// 開新球聚（本機）：下一輪的 previousRound 為 null，視為首輪、不結算休息次數；
	// 清除回合後 write effect 會把 `round: null` 寫回 matchmaker:round:v1。
	// 分槽整個 key 移除，但不碰獨立計分板 scoreboard:current:v1。
	// 歸零名單由核心純函式決定，經 updatePlayer port 寫入，與休息結算同一條路徑。
	function startNewSession(): void {
		dispatch({ type: "CLEAR_ROUND" });
		clearAllMatchSlots();
		for (const reset of newSessionRestResets(players)) {
			updatePlayer(reset.id, { restCount: reset.restCount });
		}
	}

	return {
		round: state.round,
		history: state.history,
		droppedCount: state.droppedCount,
		generateRound,
		resetIncompleteMatches,
		submitScore,
		setTargetScore,
		setScoringMode,
		setTimerDuration,
		startTimer,
		swapMatchPlayer,
		startNewSession,
		hydrated,
	};
}

// 儲存模式選擇器：本機 hook 在其他模式下仍會 mount（hooks 規則不允許條件呼叫），
// 它只會讀取並把同一份本機回合與歷史寫回，使用者動作一律走雲端 hook 或等待中結果，不會改到本機資料。
// 等待中（儲存模式未定，含 session 無法確認）沿用未啟用的雲端 hook 結果：未啟用時雲端回合 hook
// 的 round 與 remoteMatchSlots 為 null、操作回 ok: false，沒有殘留資料。
// 不回傳本機結果，否則對戰頁的分槽回填 effect 會在等待中把本機分槽寫進本機歷史。
export function useRoundStore(options: UseRoundStoreOptions): UseRoundStoreResult<DataStatus> {
	const session = useSession();
	const local = useLocalRoundStore(options);
	const mode = resolveStorageMode(session);
	// 雲端 store 以這個帳號為世代界線；loading 或訪客時為 null（此時也不會啟用雲端）
	const userId = session.status === "ready" ? (session.user?.id ?? null) : null;
	// 雲端 hook 只認 SyncStatus：名單等待中對它而言與載入中相同（名單尚不可用）
	let rosterSyncStatus: SyncStatus | undefined;
	if (options.rosterSyncStatus === "pending" || options.rosterSyncStatus === "unavailable") {
		rosterSyncStatus = "loading";
	} else {
		rosterSyncStatus = options.rosterSyncStatus;
	}
	const remote = useRemoteRoundStore({
		enabled: mode === "remote",
		userId,
		players: options.players,
		updatePlayer: options.updatePlayer,
		applyRemotePlayers: options.applyRemotePlayers ?? doNothing,
		reloadRemotePlayers: options.reloadRemotePlayers ?? doNothing,
		onUnauthorized: session.refresh,
		rosterSyncStatus,
	});

	if (mode === "remote") {
		return remote;
	}
	if (mode === "pending") {
		return { ...remote, syncStatus: pendingDataStatus(session) };
	}
	const { hydrated, ...localStore } = local;
	return { ...localStore, syncStatus: localDataStatus(hydrated), remoteMatchSlots: null };
}
