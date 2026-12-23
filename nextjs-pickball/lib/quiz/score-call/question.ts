// 報分練習的出題：用核心套件的計分規則打出合法的局面，再問下一球怎麼報或從哪一側發。
import { createInitialState, scoreboardReducer } from "@pickball/core/scoreboard/reducer";
import { resolveServeSide } from "@pickball/core/scoreboard/rules";
import type { Mode, ScoreboardState, ServeSide, Team } from "@pickball/core/scoreboard/types";
import { shuffleArray, type RandomSource } from "@/lib/quiz/shuffle";

export type DrillStage =
	| "singles"
	| "point"
	| "secondServer"
	| "sideOut"
	| "opening"
	| "deuce"
	| "side"
	| "mixed";

export type RallyOutcome = "point" | "secondServer" | "sideOut";

export type DrillTopic = "singles" | RallyOutcome | "side";

interface QuestionBase {
	mode: Mode;
	/** 這一球開打前的報分，例如「3-5-2」；單打只有兩個數字。 */
	currentCall: string;
	/** 這一球從哪一側發。 */
	currentSide: ServeSide;
	outcome: RallyOutcome;
	correctIndex: number;
}

export type DrillQuestion =
	| (QuestionBase & { ask: "call"; options: readonly string[] })
	| (QuestionBase & { ask: "side"; options: readonly ServeSide[] });

export const PRACTICE_STAGES: readonly DrillStage[] = ["singles", "point", "sideOut"];

// 計分題由易到難；用完之後在 LATE_STAGES 之間輪流，沒有題數上限
const SCORED_STAGES: readonly DrillStage[] = [
	"singles",
	"singles",
	"point",
	"point",
	"secondServer",
	"secondServer",
	"sideOut",
	"sideOut",
	"opening",
	"deuce",
];
const LATE_STAGES: readonly DrillStage[] = ["side", "mixed"];
const MIXED_STAGES: readonly DrillStage[] = ["point", "secondServer", "sideOut", "deuce"];

const SIDE_OPTIONS: readonly ServeSide[] = ["left", "right"];

/** 第幾題計分題（從 0 起算）要出哪一種題目。 */
export function stageAt(scoredIndex: number): DrillStage {
	if (scoredIndex < SCORED_STAGES.length) return SCORED_STAGES[scoredIndex];
	return LATE_STAGES[(scoredIndex - SCORED_STAGES.length) % LATE_STAGES.length];
}

export function topicOf(question: DrillQuestion): DrillTopic {
	if (question.ask === "side") return "side";
	if (question.mode === "singles") return "singles";
	return question.outcome;
}

function randomInt(random: RandomSource, min: number, max: number): number {
	return min + Math.floor(random() * (max - min + 1));
}

function randomTeam(random: RandomSource): Team {
	return random() < 0.5 ? "us" : "them";
}

function receivingTeamOf(state: ScoreboardState): Team {
	return state.servingTeam === "us" ? "them" : "us";
}

function winRally(state: ScoreboardState, winner: Team): ScoreboardState {
	return scoreboardReducer(state, { type: "RALLY_WON", winner });
}

// 比賽結束後就沒有下一次報分，所以會讓比賽結束的那一球一律改成接球方贏（接球方贏球不得分，不會結束）
function avoidGameEnd(state: ScoreboardState, winner: Team): Team {
	return winRally(state, winner).status === "finished" ? receivingTeamOf(state) : winner;
}

function playRandomRallies(state: ScoreboardState, count: number, random: RandomSource): ScoreboardState {
	let current = state;
	for (let i = 0; i < count; i++) {
		current = winRally(current, avoidGameEnd(current, randomTeam(random)));
	}
	return current;
}

// 先發方連得 10 分後失球換發，對方再連得 10 分；只在雙打開局（只有一位發球員）時呼叫
function playToTenAll(state: ScoreboardState): ScoreboardState {
	const first = state.servingTeam;
	const second = receivingTeamOf(state);
	const winners: Team[] = [...Array<Team>(10).fill(first), second, ...Array<Team>(10).fill(second)];
	return winners.reduce(winRally, state);
}

interface Situation {
	state: ScoreboardState;
	winner: Team;
}

function buildSituation(stage: DrillStage, random: RandomSource): Situation {
	const mode: Mode = stage === "singles" ? "singles" : "doubles";
	const start = createInitialState({ mode, firstServer: randomTeam(random) });
	if (stage === "opening") return { state: start, winner: randomTeam(random) };

	let state =
		stage === "deuce"
			? playRandomRallies(playToTenAll(start), randomInt(random, 0, 2), random)
			: playRandomRallies(start, randomInt(random, 4, 20), random);

	switch (stage) {
		case "point":
			// 正在局點時得分會結束比賽，先讓發球權換到對方
			while (winRally(state, state.servingTeam).status === "finished") {
				state = winRally(state, receivingTeamOf(state));
			}
			return { state, winner: state.servingTeam };
		case "secondServer":
			if (state.serverNumber === 2) state = winRally(state, receivingTeamOf(state));
			return { state, winner: receivingTeamOf(state) };
		case "sideOut":
			if (state.serverNumber === 1) state = winRally(state, receivingTeamOf(state));
			return { state, winner: receivingTeamOf(state) };
		default:
			return { state, winner: avoidGameEnd(state, randomTeam(random)) };
	}
}

function callOf(state: ScoreboardState): string {
	const numbers = [state.scores[state.servingTeam], state.scores[receivingTeamOf(state)]];
	if (state.mode === "doubles") numbers.push(state.serverNumber);
	return numbers.join("-");
}

function outcomeOf(before: ScoreboardState, after: ScoreboardState): RallyOutcome {
	if (before.servingTeam !== after.servingTeam) return "sideOut";
	return before.serverNumber === after.serverNumber ? "point" : "secondServer";
}

/** 常見的報錯方式，去掉重複與剛好等於正解的；任何局面都至少剩兩個。 */
function wrongCalls(before: ScoreboardState, after: ScoreboardState): string[] {
	const correct = callOf(after);
	const serving = after.scores[after.servingTeam];
	const receiving = after.scores[receivingTeamOf(after)];
	const isDoubles = after.mode === "doubles";
	const withServer = (first: number, second: number, server: number = after.serverNumber) =>
		isDoubles ? `${first}-${second}-${server}` : `${first}-${second}`;

	const candidates = [
		callOf(before), // 忘了更新，照上一球報
		withServer(receiving, serving), // 兩隊分數報反
		withServer(serving + 1, receiving), // 多算一分給發球方（把接球方贏球當成得分）
		withServer(serving, receiving + 1), // 多算一分給接球方
	];
	if (isDoubles) candidates.push(withServer(serving, receiving, after.serverNumber === 1 ? 2 : 1)); // 發球員編號錯
	return [...new Set(candidates)].filter((call) => call !== correct);
}

export function createQuestion(stage: DrillStage, random: RandomSource): DrillQuestion {
	if (stage === "mixed") {
		return createQuestion(MIXED_STAGES[randomInt(random, 0, MIXED_STAGES.length - 1)], random);
	}

	const { state, winner } = buildSituation(stage, random);
	const after = winRally(state, winner);
	const base = {
		mode: state.mode,
		currentCall: callOf(state),
		currentSide: resolveServeSide(state),
		outcome: outcomeOf(state, after),
	};
	if (stage === "side") {
		const correctIndex = SIDE_OPTIONS.indexOf(resolveServeSide(after));
		return { ...base, ask: "side", options: SIDE_OPTIONS, correctIndex };
	}

	const correct = callOf(after);
	const wrong = shuffleArray(wrongCalls(state, after), random).slice(0, 2);
	const options = shuffleArray([correct, ...wrong], random);
	return { ...base, ask: "call", options, correctIndex: options.indexOf(correct) };
}
