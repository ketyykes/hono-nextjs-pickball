import type { ScoreboardState, ServeSide, Team, TargetScore } from "./types";

// 單打的發球位置：發球方當局分數偶數 → 右場，奇數 → 左場。
// 落地得分制也沿用；雙打發球得分制不能直接用，請呼叫 resolveServeSide
export function getServeSide(servingTeamScore: number): ServeSide {
	return servingTeamScore % 2 === 0 ? "right" : "left";
}

// 勝利判定：任一方達目標分數且差距 ≥ 2（延長賽持續到差距 ≥ 2，不設分數上限）。
// targetScore 為必填參數且刻意不給預設值——給了預設值會讓漏傳的呼叫點靜默退回 11 分制，
// 且既有測試會直接通過而失去 TDD 紅燈。
export function isGameWon(
	scores: { us: number; them: number },
	targetScore: TargetScore,
): {
	won: boolean;
	winner: Team | null;
} {
	const { us, them } = scores;
	const max = Math.max(us, them);
	if (max < targetScore) return { won: false, winner: null };
	const diff = Math.abs(us - them);
	if (diff < 2) return { won: false, winner: null };
	return { won: true, winner: us > them ? "us" : "them" };
}

// 套用一次 rally 結果，回傳更新後 state（不變更傳入物件）
export function applyRallyResult(
	state: ScoreboardState,
	rallyWinner: Team,
): ScoreboardState {
	// 落地得分制：贏球方一律 +1 並保有／取得發球權；沒有第二發球員，serverNumber 恆為 1，
	// 讓字幕與提示讀到的發球員編號不會是殘留的錯值
	if (state.scoringMode === "rally") {
		return {
			...state,
			scores: { ...state.scores, [rallyWinner]: state.scores[rallyWinner] + 1 },
			servingTeam: rallyWinner,
			serverNumber: 1,
			isFirstServiceOfGame: false,
		};
	}
	// 發球方贏 → 該方 +1
	if (rallyWinner === state.servingTeam) {
		return {
			...state,
			scores: { ...state.scores, [rallyWinner]: state.scores[rallyWinner] + 1 },
			isFirstServiceOfGame: false,
		};
	}
	// 接發方贏
	// 雙打 + 非開賽起手 + 目前是 #1 → 同隊 #2 接手
	if (
		state.mode === "doubles" &&
		!state.isFirstServiceOfGame &&
		state.serverNumber === 1
	) {
		return {
			...state,
			serverNumber: 2,
			isFirstServiceOfGame: false,
		};
	}
	// 其餘情況 → side-out
	return {
		...state,
		servingTeam: rallyWinner,
		serverNumber: 1,
		isFirstServiceOfGame: false,
	};
}

/**
 * 依完整對戰狀態判定發球位置。
 *
 * 雙打發球得分制（規則書 5.B）：每次換發後由站在右側的球員先發，之後每得一分左右交替，
 * 所以看的是「本次取得發球權後得了幾分」，不是該隊總分；第二發球員是隊友，站在另一側。
 * 得分數由 history 重播得出，不另存欄位，舊紀錄因此直接適用。
 */
export function resolveServeSide(state: ScoreboardState): ServeSide {
	const servingScore = state.scores[state.servingTeam];
	if (state.mode === "singles" || state.scoringMode === "rally") {
		return getServeSide(servingScore);
	}

	// 從 0-0-2 開局重播；scoreAtSideOut 為發球方最近一次取得發球權時的分數，尚未換發過則為 null
	let replayed: ScoreboardState = {
		...state,
		scores: { us: 0, them: 0 },
		servingTeam: state.firstServer,
		serverNumber: 2,
		isFirstServiceOfGame: true,
	};
	let scoreAtSideOut: number | null = null;
	for (const event of state.history) {
		const next = applyRallyResult(replayed, event.winner);
		if (next.servingTeam !== replayed.servingTeam) {
			scoreAtSideOut = next.scores[next.servingTeam];
		}
		replayed = next;
	}

	const matchesHistory =
		replayed.scores.us === state.scores.us &&
		replayed.scores.them === state.scores.them &&
		replayed.servingTeam === state.servingTeam &&
		replayed.serverNumber === state.serverNumber;
	// 開局第一輪只有先發球員一人發球，位置由該隊分數決定（5.B.3）；
	// 歷史對不上時無從得知本輪得分，同樣以分數奇偶代替
	if (scoreAtSideOut === null || !matchesHistory) return getServeSide(servingScore);

	const firstServerSide = getServeSide(servingScore - scoreAtSideOut);
	if (state.serverNumber === 1) return firstServerSide;
	return firstServerSide === "right" ? "left" : "right";
}
