# Design: add-score-call-drill

## Context

路徑除另註明外皆在 `nextjs-pickball/` 下。以「排在前面的 change 都已合併封存」的程式碼為基準。

| # | 項目 | 查證結果（2026-12-23） |
|---|---|---|
| 1 | 報分規則 | 規則書 6.B.1、6.B.2：單打兩個數字、雙打三個數字，都是發球方在前；開局 0-0-2 |
| 2 | 核心可直接用 | `createInitialState`、`scoreboardReducer`、`resolveServeSide` 足以推出所有報分與發球側，零瀏覽器 API；三者都不會把 zod 帶進前端 |
| 3 | 只有發球方得分 | 接球方贏球永遠不會結束比賽，所以「改成接球方贏」一定能避開比賽結束的局面 |
| 4 | 亂數介面 | `lib/quiz/shuffle.ts` 匯出 `shuffleArray(items, random)` 與 `RandomSource` |
| 5 | 分享 | `lib/share/share-text.ts` 的 `shareText`、`browserShareDeps`；版面範本為 `components/quiz/DailyResultSummary.tsx` |
| 6 | 翻譯範圍 | `CLIENT_NAMESPACES.quiz` 恰為 `["quiz"]`；key 深度上限為 3，`quiz.scoreCall.heading` 剛好 3 層 |
| 7 | 新增公開頁 | 要同步 `i18n/seo.ts` 的 `PUBLIC_PATHS`、`i18n/page-metadata.ts` 的 `PageNamespace`、`canonical.test.ts`、`sitemap.test.ts`、`layout.metadata.test.ts`、`no-cjk.spec.ts` |
| 8 | 導覽 | `lib/navActive.ts` 以 `href + "/"` 判定子路由，本頁自動標示「測驗」為目前頁 |
| 9 | 既有定位器 | 既有 E2E 以「測驗」「計分板」「Quiz」「Scoreboard」等名稱找連結，新連結文字都不含這些字 |
| 10 | 題庫匯入守門 | `question-bank-imports.test.ts` 會自動檢查 `lib/quiz/` 與 `components/quiz/` 的新檔；本 change 不匯入題庫 |
| 11 | hooks 清單 | 新增 hook 檔必須改主 spec；本 change 不新增 hook |

試跑：2026-12-23 在 repo 外以本文件的程式碼執行（沒有跑專案測試、沒有開瀏覽器）。八種題目各 20,000 個種子都恰有三個（發球側題兩個）互異選項；另以不經 reducer 的算式核對 40,000 題，正解全部一致；正解位置平均分布在三個選項。`tsc`（專案設定）與 ESLint 皆 0 錯誤。以 happy-dom 中英各跑完一整輪（鍵盤作答、焦點、成績、寫入紀錄、再試一次）。

## Goals

- 每一題都是真的會發生的局面，答案和計分板一致。
- 一題幾秒：看、選、看原因、下一題；重來零等待。
- 一個可以比較與分享的數字。

## Non-Goals

- 限時、名次、同題挑戰、帳號同步。
- 落地得分制；教學動畫（由 `add-serve-rotation-demo` 負責）。
- 重構每日挑戰的分享區。

## Decisions

### D1：出題

**Choice**：新增 `lib/quiz/score-call/question.ts`，全文：

```ts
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
			? playRandomRallies(playToTenAll(start), randomInt(random, 0, 8), random)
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
```

- **局面**：隨機打 4 到 20 球；延長題先打到 10 比 10 再隨機 0 到 2 球。需要特定發球員編號時，再讓接球方贏一球即可換到，不必重試。
- **錯誤選項**：去掉重複與等於正解者後隨機取兩個。同分時「兩隊分數報反」會等於正解，其餘候選仍夠。
- **發球側題**：畫面會告訴你這一球從哪一側發，所以推得出答案，不必猜。
- **順序是推估**：每種 2 題是為了讓第一輪大約一到兩分鐘就碰到所有情形，不是有數據的難度分級。之後只需改 `SCORED_STAGES` 一個陣列。

**Alternatives considered**：
- 直接亂數產生比分：可能出現打不出來的局面，發球側也無從推算。
- 一直隨機打到符合條件為止：次數沒有上限，測試用固定亂數時可能停不下來。
- 固定題庫：會背答案，也要人工校對。

### D2：一輪的進度

**Choice**：新增 `lib/quiz/score-call/session.ts`，全文：

```ts
// 報分練習一輪的進度：前幾題可為不計分的練習題，之後答錯三題就結束。
import type { RandomSource } from "@/lib/quiz/shuffle";
import {
	createQuestion,
	PRACTICE_STAGES,
	stageAt,
	topicOf,
	type DrillQuestion,
	type DrillTopic,
} from "./question";

export const MAX_MISSES = 3;

export interface DrillSession {
	/** 剩下幾題練習題，含目前這題；0 代表目前是計分題。 */
	practiceLeft: number;
	question: DrillQuestion;
	/** 目前這題選了哪個選項；還沒作答為 `null`。 */
	selected: number | null;
	correctCount: number;
	/** 計分題中答錯的類別，依發生順序。 */
	missedTopics: readonly DrillTopic[];
	isFinished: boolean;
}

export function startSession(random: RandomSource, options: { withPractice: boolean }): DrillSession {
	const practiceLeft = options.withPractice ? PRACTICE_STAGES.length : 0;
	return {
		practiceLeft,
		question: createQuestion(options.withPractice ? PRACTICE_STAGES[0] : stageAt(0), random),
		selected: null,
		correctCount: 0,
		missedTopics: [],
		isFinished: false,
	};
}

/** 作答。已作答、已結束或沒有這個選項時原樣回傳。 */
export function answerQuestion(session: DrillSession, optionIndex: number): DrillSession {
	const { question } = session;
	if (session.selected !== null || session.isFinished || optionIndex >= question.options.length) return session;

	const answered = { ...session, selected: optionIndex };
	if (session.practiceLeft > 0) return answered;
	if (optionIndex === question.correctIndex) return { ...answered, correctCount: session.correctCount + 1 };
	return { ...answered, missedTopics: [...session.missedTopics, topicOf(question)] };
}

/** 作答後前往下一題；已經錯滿三題則結束這一輪。 */
export function nextQuestion(session: DrillSession, random: RandomSource): DrillSession {
	if (session.selected === null || session.isFinished) return session;
	if (session.missedTopics.length >= MAX_MISSES) return finishSession(session);

	const practiceLeft = Math.max(session.practiceLeft - 1, 0);
	const stage =
		practiceLeft > 0
			? PRACTICE_STAGES[PRACTICE_STAGES.length - practiceLeft]
			: stageAt(session.correctCount + session.missedTopics.length);
	return { ...session, practiceLeft, question: createQuestion(stage, random), selected: null };
}

export function finishSession(session: DrillSession): DrillSession {
	return { ...session, isFinished: true };
}

/** 錯最多次的類別；次數相同時取最近錯的。沒有錯題時為 `null`。 */
export function weakestTopic(missedTopics: readonly DrillTopic[]): DrillTopic | null {
	const countOf = (topic: DrillTopic) => missedTopics.filter((missed) => missed === topic).length;
	let weakest: DrillTopic | null = null;
	for (const topic of missedTopics) {
		if (weakest === null || countOf(topic) >= countOf(weakest)) weakest = topic;
	}
	return weakest;
}
```

**Rationale**：純函式，不碰 React 與儲存；元件只負責畫面。最多三個錯題，類別統計用陣列就夠。

### D3：最佳紀錄

**Choice**：新增 `lib/quiz/score-call/storage.ts`，全文：

```ts
// 報分練習的最佳紀錄：只存在這台裝置，儲存不可用時當作沒有紀錄，仍可練習。
export const SCORE_CALL_BEST_KEY = "quiz:score-call:best:v1";

export function loadBestScore(): number {
	try {
		const parsed: unknown = JSON.parse(localStorage.getItem(SCORE_CALL_BEST_KEY) ?? "0");
		return typeof parsed === "number" && Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
	} catch {
		return 0;
	}
}

/** 只在超過目前紀錄時寫入；每次都重新讀取，另一個分頁寫入的較高紀錄才不會被蓋掉。 */
export function saveBestScore(score: number): void {
	if (score <= loadBestScore()) return;
	try {
		localStorage.setItem(SCORE_CALL_BEST_KEY, JSON.stringify(score));
	} catch {
		// 無痕模式或儲存空間被禁用時只是不保存紀錄，不影響練習
	}
}
```

元件在每次刷新當下寫入，不等到結束，中途離開也不會遺失。同一次造訪的最佳紀錄另留在記憶體，儲存不可用時下一輪仍能比較。

### D4：作答畫面

**Choice**：新增 `components/quiz/ScoreCallDrill.tsx`，全文：

```tsx
"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	answerQuestion,
	finishSession,
	MAX_MISSES,
	nextQuestion,
	startSession,
	type DrillSession,
} from "@/lib/quiz/score-call/session";
import { PRACTICE_STAGES, type DrillQuestion, type RallyOutcome } from "@/lib/quiz/score-call/question";
import { loadBestScore, saveBestScore } from "@/lib/quiz/score-call/storage";
import type { RandomSource } from "@/lib/quiz/shuffle";
import { cn } from "@/lib/utils";
import { ScoreCallResult } from "./ScoreCallResult";

const DOUBLES_REASONS = {
	point: "reasonPoint",
	secondServer: "reasonSecondServer",
	sideOut: "reasonSideOut",
} as const satisfies Record<RallyOutcome, string>;
const SIDE_REASONS = {
	point: "reasonSidePoint",
	secondServer: "reasonSideSecondServer",
	sideOut: "reasonSideSideOut",
} as const satisfies Record<RallyOutcome, string>;

function reasonKeyOf(question: DrillQuestion) {
	if (question.ask === "side") return SIDE_REASONS[question.outcome];
	if (question.mode === "doubles") return DOUBLES_REASONS[question.outcome];
	// 單打沒有第二發球員，不是得分就是換發
	return question.outcome === "point" ? "reasonSinglesPoint" : "reasonSinglesSideOut";
}

function optionStyle(index: number, correctIndex: number, selected: number | null): string {
	if (selected === null) return "";
	if (index === correctIndex) {
		return "border-green-500 bg-green-50 text-green-800 hover:bg-green-50 hover:text-green-800";
	}
	if (index === selected) {
		return "border-red-500 bg-red-50 text-red-800 hover:bg-red-50 hover:text-red-800";
	}
	return "opacity-50";
}

interface ScoreCallDrillProps {
	/** 亂數來源；測試傳入固定種子。 */
	random?: RandomSource;
}

/** 報分練習本體。會讀 localStorage 與亂數，只能在 `ssr: false` 之下渲染。 */
export function ScoreCallDrill({ random = Math.random }: ScoreCallDrillProps) {
	const t = useTranslations("quiz.scoreCall");
	const tQuiz = useTranslations("quiz");
	// 這一輪開始前的最佳紀錄；同時留在記憶體，儲存不可用時同一次造訪內仍能比較
	const [previousBest, setPreviousBest] = useState(loadBestScore);
	// 有紀錄代表玩過，直接從計分題開始
	const [session, setSession] = useState<DrillSession>(() => startSession(random, { withPractice: previousBest === 0 }));
	const headingRef = useRef<HTMLHeadingElement>(null);
	const nextButtonRef = useRef<HTMLButtonElement>(null);
	const hintId = useId();
	const focusedSession = useRef(session);

	const { question, selected, isFinished } = session;
	const isAnswered = selected !== null;
	const isPractice = session.practiceLeft > 0;
	const missesLeft = MAX_MISSES - session.missedTopics.length;

	// 作答後焦點移到「下一題」、換題後移到題目，鍵盤與讀屏才能連續作答；剛載入時不搶焦點
	useEffect(() => {
		const previous = focusedSession.current;
		focusedSession.current = session;
		if (previous === session || session.isFinished) return;
		if (session.selected !== null) {
			nextButtonRef.current?.focus({ preventScroll: true });
			// 螢幕較矮時「下一題」與上方的原因可能在畫面外
			nextButtonRef.current?.scrollIntoView({ block: "nearest" });
			return;
		}
		headingRef.current?.focus({ preventScroll: true });
		headingRef.current?.scrollIntoView({ block: "nearest" });
	}, [session]);

	function handleAnswer(index: number) {
		const answered = answerQuestion(session, index);
		if (answered.correctCount > session.correctCount) {
			// 答對就存，中途離開頁面也不會遺失；沒破紀錄時 saveBestScore 不會寫入
			saveBestScore(answered.correctCount);
		}
		setSession(answered);
	}

	function handleRetry() {
		setPreviousBest(Math.max(previousBest, session.correctCount));
		setSession(startSession(random, { withPractice: false }));
	}

	// 只在焦點位於練習區內時有效（WCAG 2.1.4），不會搶走頁面其他地方的按鍵
	function handleKeyDown(event: KeyboardEvent) {
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
		if (/^[1-3]$/.test(event.key)) handleAnswer(Number(event.key) - 1);
	}

	if (isFinished) {
		return (
			<ScoreCallResult
				correctCount={session.correctCount}
				missedTopics={session.missedTopics}
				previousBest={previousBest}
				onRetry={handleRetry}
			/>
		);
	}

	function optionLabel(index: number): string {
		return question.ask === "side" ? t(question.options[index]) : question.options[index];
	}

	let feedback = "";
	if (isAnswered) {
		feedback =
			selected === question.correctIndex
				? tQuiz("correctFeedback")
				: t("wrongFeedback", { answer: optionLabel(question.correctIndex) });
	}

	return (
		<div
			role="group"
			aria-label={t("heading")}
			// 點一下練習區就能用數字鍵；不進 Tab 順序
			tabIndex={-1}
			className="flex flex-col gap-5 outline-none"
			onKeyDown={handleKeyDown}
		>
			{/* 「結束這一輪」放在這裡而不是「下一題」旁邊：換題後版面高度會變，連點「下一題」才不會誤按 */}
			<div className="flex min-h-11 items-center justify-between gap-3">
				<p className="text-sm font-medium text-muted-foreground">
					{isPractice
						? t("practice", {
								current: PRACTICE_STAGES.length - session.practiceLeft + 1,
								total: PRACTICE_STAGES.length,
							})
						: t("status", { correct: session.correctCount, left: missesLeft })}
				</p>
				{!isPractice && missesLeft > 0 && (
					<Button variant="ghost" className="h-11" onClick={() => setSession(finishSession(session))}>
						{t("finish")}
					</Button>
				)}
			</div>

			<h2
				ref={headingRef}
				tabIndex={-1}
				aria-describedby={isPractice ? hintId : undefined}
				className="scroll-mt-24 text-center text-lg leading-snug font-semibold"
			>
				{/* 每段結尾留空白，讀屏與可及名稱才不會把各段黏在一起 */}
				<span className="block text-sm font-medium text-muted-foreground">
					{t("currentCall", { mode: question.mode })}{" "}
				</span>
				<span className="block font-outfit text-6xl leading-tight font-bold tabular-nums">
					{question.currentCall}{" "}
				</span>
				{/* 寫在標題內：換題後焦點在標題，讀屏才會讀到作答需要的發球側 */}
				{question.ask === "side" && (
					<span className="block text-sm font-normal text-muted-foreground">
						{t("currentSide", { side: question.currentSide })}{" "}
					</span>
				)}
				<span className="block">
					{question.outcome === "point" ? t("rallyWon") : t("rallyLost")}{" "}
					{question.ask === "side" ? t("askSide") : t("askCall")}
				</span>
			</h2>
			{isPractice && (
				<p id={hintId} className="text-center text-sm text-muted-foreground">
					{question.mode === "singles" ? t("hintSingles") : t("hintDoubles")}
				</p>
			)}

			<div className={cn("grid gap-2", question.ask === "side" ? "grid-cols-2" : "sm:grid-cols-3")}>
				{question.options.map((option, index) => (
					<Button
						key={option}
						variant="outline"
						aria-disabled={isAnswered}
						className={cn(
							"h-12 text-xl font-bold tabular-nums aria-disabled:cursor-default",
							optionStyle(index, question.correctIndex, selected),
						)}
						onClick={() => handleAnswer(index)}
					>
						<span aria-hidden="true" className="hidden text-xs font-medium text-muted-foreground sm:inline">
							{index + 1}
						</span>
						{/* 結尾的空白讓可及名稱讀成「1-2 正確答案」；按鈕是 flex 容器，空白不影響版面 */}
						{optionLabel(index)}{" "}
						{isAnswered && index === question.correctIndex && (
							<Check className="size-5" role="img" aria-label={tQuiz("correctAnswerBadge")} />
						)}
						{isAnswered && index === selected && index !== question.correctIndex && (
							<X className="size-5" role="img" aria-label={tQuiz("yourAnswerBadge")} />
						)}
					</Button>
				))}
			</div>

			{/* 容器先存在且高度固定：讀屏才會讀出結果，下方的按鈕也不會跳動 */}
			<div role="status" className="min-h-30 text-sm leading-6 sm:min-h-18">
				{isAnswered && (
					<>
						<p className="font-semibold">{feedback}</p>
						<p>{t(reasonKeyOf(question))}</p>
					</>
				)}
			</div>

			<div className="min-h-11">
				{isAnswered && (
					<Button ref={nextButtonRef} className="h-11 w-full scroll-mb-4" onClick={() => setSession(nextQuestion(session, random))}>
						{missesLeft === 0 ? tQuiz("seeResults") : tQuiz("nextQuestion")}
					</Button>
				)}
			</div>

			<p className="hidden text-sm text-muted-foreground sm:block">{t("keyboardHint")}</p>
		</div>
	);
}
```

- **焦點**：作答後移到「下一題」，按 Enter 就換題，換題後回到題目，所以鍵盤可以「2、Enter、1、Enter」連續作答。這和測驗頁「作答後焦點留在選項」不同，因為這裡是重複練習，每題少按幾次 Tab 有意義。首次載入不搶焦點。
- **數字鍵**：監聽掛在練習區而不是整個頁面，符合 WCAG 2.1.4（單一字元快捷鍵只在該元件有焦點時有效）。按鈕前的數字只在 `sm` 以上顯示並對報讀器隱藏，選項名稱只有報分。
- **報讀器**：狀態容器一開始就存在；對錯以文字、圖示與可及名稱表示。
- **版面**：選項在窄螢幕直排、`sm` 以上三欄，高 48px；狀態區固定最小高度（窄螢幕 5 行、`sm` 以上 3 行），「下一題」不會跳動。375 寬時由狀態列到「下一題」約 550px 高（推算），換題時把題目捲到導覽列下方，375 × 667 內就看得到「下一題」；螢幕更矮時，作答後再把「下一題」捲進畫面，不必自己往下找。
- **減少動態**：沒有自訂動畫；載入中的骨架與既有測驗頁相同。
- 練習題不顯示「結束這一輪」；第三次答錯後只剩「看結果」。

**Alternatives considered**：
- 答對自動跳下一題：看不到原因，報讀器也來不及讀完。
- 選項用單選鈕加送出：每題多一個動作。
- 沿用 `QuestionCard`：它綁定題庫型別、題號與總題數，這裡沒有總題數，也有發球側題；硬套會讓兩邊都變複雜。

### D5：成績畫面

**Choice**：新增 `components/quiz/ScoreCallResult.tsx`，全文：

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { getPathname, Link } from "@/i18n/navigation";
import type { DrillTopic } from "@/lib/quiz/score-call/question";
import { weakestTopic } from "@/lib/quiz/score-call/session";
import { browserShareDeps, shareText, type ShareTextResult } from "@/lib/share/share-text";

const TOPICS = {
	singles: { labelKey: "topicSingles", anchor: "scoring" },
	point: { labelKey: "topicPoint", anchor: "scoring" },
	secondServer: { labelKey: "topicSecondServer", anchor: "serve" },
	sideOut: { labelKey: "topicSideOut", anchor: "serve" },
	side: { labelKey: "topicSide", anchor: "serve" },
} as const satisfies Record<DrillTopic, { labelKey: string; anchor: "scoring" | "serve" }>;

const REVIEW_LINK_KEYS = { scoring: "reviewScoring", serve: "reviewServe" } as const;

interface ScoreCallResultProps {
	correctCount: number;
	missedTopics: readonly DrillTopic[];
	/** 這一輪開始前的最佳紀錄；沒有紀錄為 0。 */
	previousBest: number;
	onRetry: () => void;
}

/** 報分練習一輪結束的成績。會讀 `window`，只能在 `ssr: false` 之下渲染。 */
export function ScoreCallResult({ correctCount, missedTopics, previousBest, onRetry }: ScoreCallResultProps) {
	const t = useTranslations("quiz.scoreCall");
	const tQuiz = useTranslations("quiz");
	const locale = useLocale();
	const headingRef = useRef<HTMLHeadingElement>(null);
	const [isSharing, setIsSharing] = useState(false);
	const [shareResult, setShareResult] = useState<ShareTextResult | null>(null);

	useEffect(() => {
		headingRef.current?.focus({ preventScroll: true });
		headingRef.current?.scrollIntoView({ block: "nearest" });
	}, []);

	const weakest = weakestTopic(missedTopics);
	const text = t("shareText", { count: correctCount });
	const url = `${window.location.origin}${getPathname({ href: "/quiz/score-call", locale })}`;

	async function handleShare() {
		// 分享進行中再按一次會讓 navigator.share 丟 InvalidStateError
		if (isSharing) return;
		setIsSharing(true);
		// 先清空，再次複製時讀屏才會重新讀出結果
		setShareResult(null);
		setShareResult(await shareText({ text, url }, browserShareDeps()));
		setIsSharing(false);
	}

	let shareMessage = "";
	if (shareResult === "copied") shareMessage = tQuiz("daily.shareCopied");
	if (shareResult === "failed") shareMessage = tQuiz("daily.shareFailed");

	return (
		<div className="flex flex-col items-center gap-5 text-center">
			<div>
				<h2 ref={headingRef} tabIndex={-1} className="scroll-mt-32 text-2xl font-bold">
					{t("resultHeading", { count: correctCount })}
				</h2>
				{Math.max(correctCount, previousBest) > 0 && (
					<p className="mt-2 text-muted-foreground">
						{correctCount > previousBest ? t("newBest") : t("best", { count: previousBest })}
					</p>
				)}
			</div>

			<Button size="lg" className="h-11 w-full max-w-xs" onClick={onRetry}>
				{tQuiz("result.retry")}
			</Button>

			{weakest !== null && (
				<p>
					{t("weakSpot", { topic: t(TOPICS[weakest].labelKey) })}{" "}
					<Link
						href={`/#${TOPICS[weakest].anchor}`}
						transitionTypes={["nav-back"]}
						className="font-medium underline underline-offset-4"
					>
						{t(REVIEW_LINK_KEYS[TOPICS[weakest].anchor])}
					</Link>
				</p>
			)}

			<div className="flex w-full max-w-xs flex-col gap-3">
				{/* 與實際送出的內容相同；點一下即全選，供無法自動複製時手動複製 */}
				<p className="rounded-lg border bg-muted px-4 py-3 text-left text-sm break-words whitespace-pre-line select-all">
					{`${text}\n${url}`}
				</p>
				<Button
					variant="secondary"
					// 不用 disabled：分享選單開啟期間按鈕會失去焦點。重複點擊由 handleShare 擋下
					aria-disabled={isSharing}
					className="h-11 w-full aria-disabled:cursor-default aria-disabled:text-foreground/50"
					onClick={() => void handleShare()}
				>
					{tQuiz("daily.share")}
				</Button>
				<p role="status" className="min-h-5 text-sm text-muted-foreground">
					{shareMessage}
				</p>
			</div>
		</div>
	);
}
```

- 「再試一次」固定是第一個按鈕。文字沿用 `quiz.result.retry`，分享按鈕與提示沿用 `quiz.daily.share`、`shareCopied`、`shareFailed`。
- 分享區與 `DailyResultSummary` 約有 30 行相似。兩者的版面與內容不同，抽成共用元件要改動已驗收的每日挑戰，這次不做。

### D6：頁面

**Choice**：`app/[locale]/quiz/score-call/page.tsx` 全文：

```tsx
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { CLIENT_NAMESPACES } from "@/i18n/client-namespaces";
import { pageMetadata } from "@/i18n/page-metadata";
import { pickMessages } from "@/i18n/pick-messages";
import type { Locale } from "@/i18n/routing";
import { canonicalFor } from "@/i18n/seo";
import { ScoreCallClient } from "./ScoreCallClient";

interface ScoreCallPageProps {
	params: Promise<{ locale: Locale }>;
}

export async function generateMetadata({ params }: ScoreCallPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "quiz.scoreCall", { alternates: canonicalFor(locale, "/quiz/score-call") });
}

export default async function ScoreCallPage({ params }: ScoreCallPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "quiz.scoreCall" });
	const messages = await getMessages();
	return (
		<main className="min-h-screen bg-background pt-14">
			<div className="mx-auto max-w-[640px] px-6 py-12">
				<div className="mb-8">
					<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
					<p className="mt-2 text-muted-foreground">{t("intro")}</p>
					<p className="mt-2 text-sm text-muted-foreground">{t("recordNote")}</p>
				</div>
				<NextIntlClientProvider messages={pickMessages(messages, CLIENT_NAMESPACES.quiz)}>
					<ScoreCallClient />
				</NextIntlClientProvider>
			</div>
		</main>
	);
}
```

`app/[locale]/quiz/score-call/ScoreCallClient.tsx` 全文：

```tsx
"use client";

import dynamic from "next/dynamic";

// 練習會用亂數與 localStorage，以 ssr: false 載入避免 hydration 不一致；
// ssr: false 只允許在 Client Component 中使用，所以另立 wrapper。
const ScoreCallDrill = dynamic(
	() => import("@/components/quiz/ScoreCallDrill").then((m) => m.ScoreCallDrill),
	{
		ssr: false,
		loading: () => <div className="h-64 animate-pulse rounded-lg bg-muted" />,
	},
);

export function ScoreCallClient() {
	return <ScoreCallDrill />;
}
```

- `i18n/seo.ts`：`PUBLIC_PATHS` 在最後一個 `/quiz/type/…` 之後加 `"/quiz/score-call",`
- `i18n/page-metadata.ts`：`PageNamespace` 在 `| "quiz.daily"` 之後加 `| "quiz.scoreCall"`

### D7：入口

`app/[locale]/quiz/page.tsx` 在球友類型測驗的 `Link` 之後加：

```tsx
<Link
	href="/quiz/score-call"
	transitionTypes={["nav-forward"]}
	className="mt-2 block w-fit text-sm font-medium underline underline-offset-4"
>
	{t("scoreCall.entryLink")}
</Link>
```

`components/guide/ScoringSection.tsx` 匯入 `Link`（`@/i18n/navigation`），在 `HighlightBox` 之後、p2 之前加：

```tsx
<p data-print="hide">
	<Link
		href="/quiz/score-call"
		transitionTypes={["nav-forward"]}
		className="inline-flex min-h-11 items-center font-semibold text-foreground underline underline-offset-4"
	>
		{t("scoring.drillLink")}
	</Link>
</p>
```

**Rationale**：測驗頁三個入口維持同一種樣式，新的排最後，不和主要的測驗內容搶位置。指南的入口緊接在唱報說明之後，剛讀完就能練。

### D8：測試用亂數與文件

新增 `tests/helpers/seeded-random.ts`，全文：

```ts
import type { RandomSource } from "@/lib/quiz/shuffle";

/** 固定種子的亂數（mulberry32），同一個種子永遠得到同一串數字。 */
export function createSeededRandom(seed: number): RandomSource {
	let state = seed;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let value = Math.imul(state ^ (state >>> 15), 1 | state);
		value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
	};
}
```

與 `lib/quiz/daily/challenge.ts` 內的私有函式同一種演算法。該函式不可變更（會改掉每日題組），所以不為了測試把它匯出。

`CLAUDE.md`「目錄約定」在球友類型測驗一條之後新增：

```
- **報分練習**（`/quiz/score-call`）：`lib/quiz/score-call/question.ts` 用核心 reducer 打出合法局面再出題，正解就是 reducer 的下一個狀態，發球側取 `resolveServeSide`，**不要另寫規則或加入落地得分制**（左右場規則待使用者裁決）；題目順序只改 `SCORED_STAGES`。一輪的進度在 `session.ts`，最佳紀錄只存 `localStorage` 的 `quiz:score-call:best:v1`（`storage.ts`）。元件的 `random` prop 供測試傳入 `tests/helpers/seeded-random.ts` 的固定種子。數字鍵只在焦點位於練習區內時有效，不要改掛到 `window`
```

### D9：審查處置

獨立審查沒有發現出題或規則錯誤（八種題目各抽 20,000 題與另寫的模型比對，0 個錯誤）。意見全部處理：

- **換題後連點誤按「結束這一輪」**：按鈕移到題目上方的狀態列。
- **讀屏聽不到發球側與欄位說明**：發球側寫進題目標題；欄位說明以 `aria-describedby` 連結。
- **鍵盤提示一進頁面就不成立**：首次載入仍不搶焦點，改文案為「點一下題目後，可按 1、2、3 作答」。
- **兩個分頁互相蓋掉紀錄**：`saveBestScore` 每次重新讀取，只寫入更高的紀錄。
- **延長題只有四種報分**：10-10 之後再打的球數由最多 2 球改為最多 8 球，500 個種子有 13 種報分，含發球方落後。
- **文案**：英文「雙打發球方得分」改為 points won by the serving side in doubles；沒有紀錄又答對 0 題時不顯示紀錄。
- **測試缺口**：發球側題、較低分不覆寫、平紀錄、雙打原因、綜合題種類、按住不放，都補上檢查。
- **E2E 讀取選項時併入編號**：helper 先移除 `aria-hidden` 的編號。

## 使用者可見文案

中英各 42 個 key，原樣貼入。`quiz.scoreCall` 41 個，放在 `quiz.type` 之後。

zh-TW：

```json
"scoreCall": {
	"metaTitle": "報分練習 | 匹克球指南",
	"metaDescription": "看目前比分和這球誰贏，選出下一球怎麼報。從單打練到雙打換邊發球，答錯三題就結束。",
	"heading": "報分練習",
	"intro": "看目前的報分和這球誰贏，選出下一球怎麼報。答錯三題就結束。",
	"recordNote": "採用發球方才能得分的計分方式，打到 11 分、領先 2 分獲勝。最佳紀錄只存在這台裝置的瀏覽器。",
	"entryLink": "報分練習：看這球誰贏，選下一球怎麼報",
	"practice": "練習題 {current}／{total}，不計分",
	"status": "答對 {correct} 題，{left, plural, =0 {這一輪結束} other {再錯 # 題就結束}}",
	"currentCall": "{mode, select, singles {單打} other {雙打}}，現在報",
	"rallyWon": "發球方贏了這一球。",
	"rallyLost": "發球方輸了這一球。",
	"askCall": "下一球怎麼報？",
	"askSide": "下一球從哪一側發？",
	"currentSide": "這一球是從{side, select, right {右側} other {左側}}發的（以面向球網為準）。",
	"hintDoubles": "三個數字依序是：發球方分數、接球方分數、第幾位發球員",
	"hintSingles": "兩個數字依序是：發球方分數、接球方分數",
	"left": "左側",
	"right": "右側",
	"wrongFeedback": "答錯了，正確答案是 {answer}",
	"reasonSinglesPoint": "發球方贏球得 1 分，先報自己的分數，再報對方的分數。",
	"reasonSinglesSideOut": "接球方贏球不得分，只換發球權。新的發球方先報自己的分數，所以兩個數字對調。",
	"reasonPoint": "發球方贏球得 1 分，同一個人繼續發，最後一個數字不變。",
	"reasonSecondServer": "第一發球員輸球，兩隊都不加分，換隊友發，最後一個數字變成 2。",
	"reasonSideOut": "第二發球員輸球就換邊發球，兩隊都不加分。新的發球方先報自己的分數，最後一個數字變成 1。",
	"reasonSidePoint": "發球方得分後，兩位隊友互換左右，同一個人換到另一側發。",
	"reasonSideSecondServer": "換第二發球員時大家站的位置不變，隊友站在另一側，就從那一側發。",
	"reasonSideSideOut": "換邊發球後，一律由站在右側的人先發。",
	"keyboardHint": "點一下題目後，可按 1、2、3 作答，按 Enter 到下一題",
	"finish": "結束這一輪",
	"resultHeading": "這一輪答對 {count} 題",
	"best": "這台裝置的最佳紀錄是 {count} 題",
	"newBest": "這是這台裝置的最佳紀錄",
	"weakSpot": "最常錯的是「{topic}」。",
	"topicSingles": "單打報分",
	"topicPoint": "雙打發球方得分",
	"topicSecondServer": "換第二發球員",
	"topicSideOut": "雙打換邊發球",
	"topicSide": "從哪一側發球",
	"reviewServe": "複習發球規則",
	"reviewScoring": "複習計分方式",
	"shareText": "匹克球報分練習，我這一輪答對 {count} 題。換你報報看："
}
```

en：

```json
"scoreCall": {
	"metaTitle": "Score-Calling Practice | Pickleball Guide",
	"metaDescription": "See the score and who won the rally, then pick the next call. Start with singles and work up to doubles side outs. Three misses end the round.",
	"heading": "Score-Calling Practice",
	"intro": "See the score and who won the rally, then pick the next call. Three misses end the round.",
	"recordNote": "Uses side-out scoring, where only the serving side can score. Games go to 11, win by 2. Your best round is saved only in this browser.",
	"entryLink": "Score-calling practice: see who won the rally, pick the next call",
	"practice": "Practice {current} of {total}, not counted",
	"status": "{correct} correct · {left, plural, =0 {round over} one {# more miss ends the round} other {# more misses end the round}}",
	"currentCall": "{mode, select, singles {Singles} other {Doubles}}: the score is",
	"rallyWon": "The serving side won this rally.",
	"rallyLost": "The serving side lost this rally.",
	"askCall": "What's the next call?",
	"askSide": "Which side does the next serve come from?",
	"currentSide": "This serve came from the {side, select, right {right} other {left}}, as the server faces the net.",
	"hintDoubles": "The three numbers are the serving side's score, the receiving side's score, and the server number",
	"hintSingles": "The two numbers are the server's score and the receiver's score",
	"left": "Left",
	"right": "Right",
	"wrongFeedback": "Incorrect. The answer is {answer}",
	"reasonSinglesPoint": "The server won the rally and scores 1 point. Call your own score first, then your opponent's.",
	"reasonSinglesSideOut": "The receiver won the rally but doesn't score; only the serve changes. The new server's score comes first, so the two numbers switch.",
	"reasonPoint": "The serving side won the rally and scores 1 point. The same player keeps serving, so the last number stays the same.",
	"reasonSecondServer": "Server 1 lost the rally, so no one scores. Their partner serves next, and the last number becomes 2.",
	"reasonSideOut": "Server 2 lost the rally: side out, and no one scores. The new serving side's score comes first, and the last number becomes 1.",
	"reasonSidePoint": "After scoring, the partners swap sides, so the same player serves from the other side.",
	"reasonSideSecondServer": "No one moves when the serve goes to server 2. The partner is already on the other side and serves from there.",
	"reasonSideSideOut": "After a side out, the player on the right always serves first.",
	"keyboardHint": "Click the question, then press 1, 2 or 3 to answer and Enter to continue",
	"finish": "End this round",
	"resultHeading": "{count, plural, one {# correct call} other {# correct calls}} this round",
	"best": "Your best round on this device: {count}",
	"newBest": "That's your best round on this device",
	"weakSpot": "Most missed: {topic}.",
	"topicSingles": "calling singles scores",
	"topicPoint": "points won by the serving side in doubles",
	"topicSecondServer": "switching to server 2",
	"topicSideOut": "side outs in doubles",
	"topicSide": "which side to serve from",
	"reviewServe": "Review the serving rules",
	"reviewScoring": "Review scoring",
	"shareText": "Pickleball score-calling practice: I got {count} right this round. Your turn:"
}
```

`guide.scoring.drillLink`（放在 `calloutRule` 之後）：

- zh-TW：「練習報分：看這球誰贏，選下一球怎麼報」
- en：「Practice calling the score」

## 新增翻譯用語

| 中文 | 英文 | 說明 |
|---|---|---|
| 報分練習 | Score-calling practice（標題用 Score-Calling Practice） | 功能名稱 |
| 練習題（不計分） | Practice {n} of {total}, not counted | 第一次使用時的前三題 |
| 最佳紀錄（報分練習） | best round | 以一輪答對題數計 |

「第一／第二發球員」在測驗範圍沿用 server 1／server 2；「換邊發球」沿用 side out。

## 授權修改的既有測試

| 檔案 | 允許的修改 |
|---|---|
| `app/[locale]/canonical.test.ts` | 匯入本頁的 `generateMetadata`，`PUBLIC_CASES` 加 `/quiz/score-call` 一筆（期望網址寫死） |
| `app/sitemap.test.ts` | 期望網址加兩筆，總數 34 改為 36 |
| `app/[locale]/layout.metadata.test.ts` | `PAGE_GENERATORS` 加 `quiz/score-call` 一筆 |
| `tests/e2e/i18n/no-cjk.spec.ts` | `ROUTES` 在球友類型結果頁之後加 `/en/quiz/score-call`，等待「Practice 1 of 3, not counted」可見 |
| `app/[locale]/__snapshots__/page.zh-text.test.tsx.snap` | 以 `-u` 更新；差異只能是 `text` 與計分段落所屬的 `blocks` 項目多出入口文字，`ariaLabels`、`emphasis` 不變 |

其他既有測試轉紅時停下回報，不改測試遷就。

## TDD 分層與預期紅燈

| 檔案 | 層級 | it | RED 時的結果 |
|---|---|---|---|
| `lib/quiz/score-call/question.test.ts` | 純函式 | 5 | 整檔載入失敗（1 個 failed suite、0 個 it） |
| `lib/quiz/score-call/session.test.ts` | 純函式 | 5 | 整檔載入失敗 |
| `lib/quiz/score-call/storage.test.ts` | I/O 薄層 | 2 | 整檔載入失敗 |
| `components/quiz/ScoreCallResult.test.tsx` | 元件 | 5 | 整檔載入失敗 |
| `components/quiz/ScoreCallDrill.test.tsx` | 元件 | 10 | 整檔載入失敗 |
| `app/[locale]/quiz/score-call/page.test.tsx` | 頁面 | 2 | 整檔載入失敗 |
| `app/[locale]/quiz/score-call-entry.test.tsx` | 頁面 | 1 | 1 failed：找不到連結 |
| `components/guide/ScoringSection.drill-link.test.tsx` | 元件 | 1 | 1 failed：找不到連結 |

合計 8 檔、31 個 it，全部是真紅燈。`canonical.test.ts`（整檔載入失敗）與 `sitemap.test.ts`（1 failed／1 passed）加入新路由後同樣先紅，隨頁面實作轉綠。`layout.metadata.test.ts` 加一筆為 regression guard。E2E 由合併前 gate 驗收，不宣稱紅燈。

## Risks / Trade-offs

- [Risk] 難度與一輪時間是推估 → Mitigation：驗收時中英各試玩兩輪並記錄題數與時間；要調整只改 `SCORED_STAGES`。
- [Risk] 作答後移動焦點，部分報讀器可能先讀「下一題」再讀結果，或打斷結果 → Mitigation：結果在 `role="status"` 內，讀完按鈕後仍會播報，也能往回讀；實機確認列在 tasks 7.10。
- [Risk] 測驗頁有三個入口，注意力分散 → Mitigation：三個都是小字連結，新的排最後；日後入口再增加時應重新整理測驗頁，不在本 change 處理。
- [Risk] 沒有題數上限，全對的人停不下來 → Mitigation：「結束這一輪」隨時可看成績。
- [Risk] 開發模式的 Strict Mode 會讓第一題的亂數多跑一次 → Mitigation：只影響開發時看到哪一題，不影響正確性；正式版不會發生。

## Migration Plan

純前端新增，部署即生效；回退只需還原 commit，瀏覽器內殘留的紀錄不影響其他功能。

## Open Questions

1. 落地得分制的左右場規則（規則書 14.A.4 與現行裁決不同）由使用者決定後，才考慮加入該制的題目；不阻擋合併。
2. 難度順序與文案請使用者在推送前試玩一次。
