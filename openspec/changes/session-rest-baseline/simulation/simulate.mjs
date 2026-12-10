// session-rest-baseline 的 propose 前模擬：量化「休息次數沒有歸零途徑」造成的餓死，並驗算定案規則。
//
// 執行（repo root）：node openspec/changes/session-rest-baseline/simulation/simulate.mjs
//
// 本腳本**直接載入核心套件的原始碼**（`packages/pickball-core/src/matchmaker/round.ts` 的 createRound／submitScore），
// 不自行重寫排序：出場名單由 candidates.ts 的 sortCandidates（restCount 遞減 → rating 遞減 → 穩定排序）決定，
// 休息結算由 round.ts 的 computeRestSettlements（上一輪休息者 +1，於產生新一輪時套用）決定。
// 腳本只模擬「頁面層」的動作：產生新一輪後套用 restSettlements、逐場送出比分並套用 playerPatches
// （與 nextjs-pickball/hooks/useRoundStore.ts 的 useLocalRoundStore 相同的套用順序）。
//
// 比賽結果為決定性：平均評分高的一隊以 11:7 獲勝，相同時 A 隊勝。不進產品碼、不被任何測試匯入。

import { register } from "node:module";

register("./resolve-ts.mjs", import.meta.url);

const { createRound, submitScore } = await import("../../../../packages/pickball-core/src/matchmaker/round.ts");

const FORMAT = "doubles";
const COURT_COUNT = 2;
const NOW = "2026-12-10T10:00:00.000Z";

// 定案規則（D1 ②，coordinator 傾向的精確語意）：起算值 = max(本人原值, 目前出場中其他參賽者的最小值)；
// 沒有其他出場中的參賽者時維持本人原值。新增的人原值為 0，所以等於「在場最小值」。
function restBaseline(players, selfId) {
	const others = players.filter((p) => p.isActive && p.id !== selfId).map((p) => p.restCount);
	return others.length === 0 ? null : Math.min(...others);
}

function joinRestCount(players, selfId, ownRestCount) {
	const baseline = restBaseline(players, selfId);
	return baseline === null ? ownRestCount : Math.max(ownRestCount, baseline);
}

function makePlayer(id, rating, restCount = 0, isActive = true) {
	return {
		id,
		name: id,
		gender: "other",
		colorFrom: "#000000",
		colorTo: "#ffffff",
		rating,
		restCount,
		gamesPlayed: 0,
		isActive,
		createdAt: NOW,
	};
}

function patch(players, id, fields) {
	return players.map((p) => (p.id === id ? { ...p, ...fields } : p));
}

function average(ids, players) {
	const ratings = ids.map((id) => players.find((p) => p.id === id).rating);
	return ratings.reduce((a, b) => a + b, 0) / ratings.length;
}

/** 產生一輪並打完所有場次；回傳新狀態與本輪出場者 id。 */
function playOneRound(state) {
	let counter = state.matchCounter;
	const created = createRound({
		players: state.players,
		format: FORMAT,
		courtCount: COURT_COUNT,
		previousRound: state.round,
		now: NOW,
		newMatchId: () => `m${(counter += 1)}`,
	});
	if (!created.ok) throw new Error(`createRound 失敗：${created.code}`);

	let players = state.players;
	for (const s of created.restSettlements) players = patch(players, s.id, { restCount: s.restCount });

	let round = created.round;
	const playing = round.matches.flatMap((m) => m.teams.flatMap((t) => t.playerIds));
	for (const match of created.round.matches) {
		const [a, b] = match.teams;
		const aWins = average(a.playerIds, players) >= average(b.playerIds, players);
		const result = submitScore({
			round,
			players,
			matchId: match.id,
			rawScoreA: aWins ? "11" : "7",
			rawScoreB: aWins ? "7" : "11",
			now: NOW,
		});
		if (!result.ok) throw new Error(`submitScore 失敗：${result.code}`);
		round = result.round;
		for (const p of result.playerPatches) players = patch(players, p.id, { rating: p.rating, gamesPlayed: p.gamesPlayed });
	}
	return { players, round, matchCounter: counter, playing };
}

/**
 * 跑一場球聚。events[k] 在「第 k 輪打完、第 k+1 輪產生之前」執行（k=0 為第 1 輪之前）。
 * watch：要觀察的參賽者 id；回傳每人「加入（或恢復）後第幾輪首次上場」與加入後的出場數。
 */
function runSession({ players, rounds, events = {}, watch, joinedAt = {} }) {
	let state = { players, round: null, matchCounter: 0 };
	const firstPlay = {};
	const gamesAfterJoin = Object.fromEntries(watch.map((id) => [id, 0]));
	const lineups = [];
	for (let r = 1; r <= rounds; r += 1) {
		const event = events[r - 1];
		if (event) state = { ...state, ...event(state) };
		state = playOneRound(state);
		lineups.push(state.playing);
		for (const id of watch) {
			const start = joinedAt[id] ?? 1;
			if (r < start) continue;
			if (state.playing.includes(id)) {
				gamesAfterJoin[id] += 1;
				if (firstPlay[id] === undefined) firstPlay[id] = r - start + 1;
			}
		}
	}
	return { firstPlay, gamesAfterJoin, lineups, final: state.players };
}

function fmtFirst(value, limit) {
	return value === undefined ? `> ${limit} 輪仍未上場` : `第 ${value} 輪（前面休 ${value - 1} 輪）`;
}

const VETERAN_RATINGS = [4.6, 4.4, 4.2, 4.0, 3.8, 3.6, 3.4, 3.2, 3.0];

// ---------------- 情境 ①：舊成員帶著累積的 restCount，新加入 3 人 ----------------
function scenarioVeterans({ label, vetRest, mode, newcomerRatings }) {
	const veterans = VETERAN_RATINGS.map((rating, i) => makePlayer(`V${i + 1}`, rating, vetRest[i]));
	let roster = veterans;
	const newcomers = newcomerRatings.map((rating, i) => `N${i + 1}`);
	for (const [i, id] of newcomers.entries()) {
		const own = 0;
		const restCount = mode === "baseline" ? joinRestCount(roster, id, own) : own;
		roster = [...roster, makePlayer(id, newcomerRatings[i], restCount)];
	}
	if (mode === "new-session") roster = roster.map((p) => ({ ...p, restCount: 0 }));
	const ROUNDS = 60;
	const { firstPlay, gamesAfterJoin } = runSession({ players: roster, rounds: ROUNDS, watch: newcomers });
	const firstTwelve = runSession({ players: roster, rounds: 12, watch: [...newcomers, ...veterans.map((v) => v.id)] });
	const vetGames12 = veterans.map((v) => firstTwelve.gamesAfterJoin[v.id]);
	console.log(`\n[情境 ①] ${label}`);
	for (const id of newcomers) {
		console.log(`  ${id}（評分 ${roster.find((p) => p.id === id).rating}）首次上場：${fmtFirst(firstPlay[id], ROUNDS)}`);
	}
	console.log(
		`  前 12 輪出場數：新加入者 ${newcomers.map((id) => firstTwelve.gamesAfterJoin[id]).join("／")}；` +
			`舊成員 ${Math.min(...vetGames12)}～${Math.max(...vetGames12)}`,
	);
	return { firstPlay, gamesAfterJoin };
}

// ---------------- 情境 ②：從零開始的球聚，第 N 輪後一位暫停者恢復出場 ----------------
function scenarioResume({ resumeAfter, resumerRating, mode, pausedRest = 0 }) {
	const base = [4.6, 4.4, 4.2, 4.0, 3.8, 3.6, 3.4, 3.2, 3.0, 2.8, 2.6, 2.4].map((rating, i) => makePlayer(`P${i + 1}`, rating, 0));
	const resumer = makePlayer("R", resumerRating, pausedRest, false);
	const players = [...base, resumer];
	const ROUNDS = resumeAfter + 30;
	const events = {
		[resumeAfter]: (state) => {
			const me = state.players.find((p) => p.id === "R");
			const restCount = mode === "baseline" ? joinRestCount(state.players, "R", me.restCount) : me.restCount;
			return { players: patch(state.players, "R", { isActive: true, restCount }) };
		},
	};
	const { firstPlay, gamesAfterJoin, final } = runSession({
		players,
		rounds: ROUNDS,
		events,
		watch: ["R"],
		joinedAt: { R: resumeAfter + 1 },
	});
	return { firstPlay: firstPlay.R, games12: undefined, final, limit: ROUNDS - resumeAfter };
}

function scenarioResumeGames({ resumeAfter, resumerRating, mode }) {
	const base = [4.6, 4.4, 4.2, 4.0, 3.8, 3.6, 3.4, 3.2, 3.0, 2.8, 2.6, 2.4].map((rating, i) => makePlayer(`P${i + 1}`, rating, 0));
	const players = [...base, makePlayer("R", resumerRating, 0, false)];
	const events = {
		[resumeAfter]: (state) => {
			const me = state.players.find((p) => p.id === "R");
			const restCount = mode === "baseline" ? joinRestCount(state.players, "R", me.restCount) : me.restCount;
			return { players: patch(state.players, "R", { isActive: true, restCount }) };
		},
	};
	const watch = ["R", ...base.map((p) => p.id)];
	const joinedAt = Object.fromEntries(watch.map((id) => [id, resumeAfter + 1]));
	const { gamesAfterJoin } = runSession({ players, rounds: resumeAfter + 13, events, watch, joinedAt });
	const others = base.map((p) => gamesAfterJoin[p.id]);
	return { mine: gamesAfterJoin.R, min: Math.min(...others), max: Math.max(...others) };
}

// ---------------- 情境 ③：短暫暫停後恢復（只升不降是否造成插隊或扣回） ----------------
function scenarioShortPause({ mode }) {
	const base = [4.6, 4.4, 4.2, 4.0, 3.8, 3.6, 3.4, 3.2, 3.0, 2.8, 2.6, 2.4].map((rating, i) => makePlayer(`P${i + 1}`, rating, 0));
	// P12（評分最低）在第 4 輪打完後暫停兩輪，第 6 輪打完後恢復
	const events = {
		4: (state) => ({ players: patch(state.players, "P12", { isActive: false }) }),
		6: (state) => {
			const me = state.players.find((p) => p.id === "P12");
			let restCount = me.restCount;
			if (mode === "baseline") restCount = joinRestCount(state.players, "P12", me.restCount);
			// 對照組：不取較大者、直接設為在場最小值（會把短暫暫停者的休息次數扣回去）
			if (mode === "min-only") restCount = restBaseline(state.players, "P12") ?? me.restCount;
			return { players: patch(state.players, "P12", { isActive: true, restCount }) };
		},
	};
	let info;
	const wrapped = {
		...events,
		6: (state) => {
			const out = events[6](state);
			info = { own: state.players.find((p) => p.id === "P12").restCount, set: out.players.find((p) => p.id === "P12").restCount, min: restBaseline(state.players, "P12") };
			return { players: out.players };
		},
	};
	const { firstPlay } = runSession({ players: base, rounds: 30, events: wrapped, watch: ["P12"], joinedAt: { P12: 7 } });
	return { firstPlay: firstPlay.P12, info };
}

// ---------------- 情境 ④：球聚中途新增一位（從零開始的球聚） ----------------
function scenarioMidAdd({ addAfter, rating, mode }) {
	const base = [4.6, 4.4, 4.2, 4.0, 3.8, 3.6, 3.4, 3.2, 3.0, 2.8, 2.6, 2.4].map((r, i) => makePlayer(`P${i + 1}`, r, 0));
	const events = {
		[addAfter]: (state) => {
			const restCount = mode === "baseline" ? joinRestCount(state.players, "X", 0) : 0;
			return { players: [...state.players, makePlayer("X", rating, restCount)] };
		},
	};
	const { firstPlay } = runSession({ players: base, rounds: addAfter + 30, events, watch: ["X"], joinedAt: { X: addAfter + 1 } });
	return firstPlay.X;
}

// ---------------- 情境 ⑤：結算時機（上一輪休息者在下一輪選人時尚未 +1） ----------------
function scenarioLag() {
	const base = [4.6, 4.4, 4.2, 4.0, 3.8, 3.6, 3.4, 3.2, 3.0, 2.8, 2.6, 2.4].map((r, i) => makePlayer(`P${i + 1}`, r, 0));
	const { lineups } = runSession({ players: base, rounds: 4, watch: [] });
	const ids = base.map((p) => p.id);
	console.log("\n[情境 ⑤] 12 人全新球聚的前 4 輪休息名單（驗證既有結算時機）");
	lineups.forEach((playing, i) => {
		const resting = ids.filter((id) => !playing.includes(id));
		console.log(`  第 ${i + 1} 輪休息：${resting.join("、")}`);
	});
}

console.log("=== session-rest-baseline 模擬（12 人、2 面雙打場地，每輪 8 人上場）===");

const flat30 = Array(9).fill(30);
const spread = [40, 38, 35, 33, 30, 28, 25, 22, 20];
for (const [vetLabel, vetRest] of [
	["9 位舊成員 restCount 皆 30", flat30],
	["9 位舊成員 restCount 20～40 不等", spread],
]) {
	scenarioVeterans({ label: `${vetLabel}；新加入 3 人（評分 2.5／3.5／4.5）— 現況`, vetRest, mode: "current", newcomerRatings: [2.5, 3.5, 4.5] });
	scenarioVeterans({ label: `${vetLabel}；新加入 3 人 — 新規則：新增時以在場最小值起算（未按開新球聚）`, vetRest, mode: "baseline", newcomerRatings: [2.5, 3.5, 4.5] });
	scenarioVeterans({ label: `${vetLabel}；新加入 3 人 — 新規則：先按「開新球聚」全部歸零`, vetRest, mode: "new-session", newcomerRatings: [2.5, 3.5, 4.5] });
}

console.log("\n[情境 ②] 從零開始的球聚（12 人出場＋1 人暫停），第 N 輪打完後暫停者 R 恢復出場");
console.log("  N | R 評分 | 現況首次上場 | 新規則首次上場 | 恢復後 13 輪出場數（R／其他人範圍）現況 → 新規則");
for (const resumeAfter of [4, 8, 12]) {
	for (const resumerRating of [2.2, 3.5, 4.8]) {
		const cur = scenarioResume({ resumeAfter, resumerRating, mode: "current" });
		const neu = scenarioResume({ resumeAfter, resumerRating, mode: "baseline" });
		const gCur = scenarioResumeGames({ resumeAfter, resumerRating, mode: "current" });
		const gNew = scenarioResumeGames({ resumeAfter, resumerRating, mode: "baseline" });
		console.log(
			`  ${String(resumeAfter).padStart(2)} | ${resumerRating} | ${fmtFirst(cur.firstPlay, cur.limit)} | ${fmtFirst(neu.firstPlay, neu.limit)} | ` +
				`${gCur.mine}（${gCur.min}～${gCur.max}） → ${gNew.mine}（${gNew.min}～${gNew.max}）`,
		);
	}
}

console.log("\n[情境 ③] 12 人球聚，P12 在第 4 輪後暫停、第 6 輪後恢復（只升不降）");
const SHORT_PAUSE_LABEL = { current: "現況", baseline: "新規則（取較大者）", "min-only": "對照：直接設為最小值" };
for (const mode of ["current", "baseline", "min-only"]) {
	const { firstPlay, info } = scenarioShortPause({ mode });
	console.log(
		`  ${SHORT_PAUSE_LABEL[mode]}：恢復時本人原值 ${info.own}、在場最小值 ${info.min}、設為 ${info.set}；恢復後首次上場：${fmtFirst(firstPlay, 30)}`,
	);
}

console.log("\n[情境 ④] 從零開始的球聚（12 人），第 N 輪打完後新增一位 X");
for (const addAfter of [4, 8, 12]) {
	for (const rating of [2.2, 4.8]) {
		const cur = scenarioMidAdd({ addAfter, rating, mode: "current" });
		const neu = scenarioMidAdd({ addAfter, rating, mode: "baseline" });
		console.log(`  N=${addAfter}、X 評分 ${rating}：現況 ${fmtFirst(cur, 30)}；新規則 ${fmtFirst(neu, 30)}`);
	}
}

scenarioLag();
