"use client";

import { useEffect, useEffectEvent, useId, useRef, useState, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { parseChallenge, type ScoreCallChallenge } from "@/lib/quiz/score-call/challenge";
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

/** 報分練習本體。會讀 localStorage、網址片段與亂數，只能在 `ssr: false` 之下渲染。 */
export function ScoreCallDrill({ random = Math.random }: ScoreCallDrillProps) {
	const t = useTranslations("quiz.scoreCall");
	const tQuiz = useTranslations("quiz");
	// 這一輪開始前的最佳紀錄；同時留在記憶體，儲存不可用時同一次造訪內仍能比較
	const [previousBest, setPreviousBest] = useState(loadBestScore);
	const [challenge, setChallenge] = useState(() => parseChallenge(window.location.hash));
	// 有紀錄代表玩過，直接從計分題開始
	const [session, setSession] = useState<DrillSession>(() =>
		startSession(random, { withPractice: previousBest === 0, seed: challenge?.seed }),
	);
	const headingRef = useRef<HTMLHeadingElement>(null);
	const nextButtonRef = useRef<HTMLButtonElement>(null);
	const hintId = useId();
	const noticeId = useId();
	const focusedSession = useRef(session);

	const { question, selected, isFinished } = session;
	const isAnswered = selected !== null;
	const isPractice = session.practiceLeft > 0;
	const missesLeft = MAX_MISSES - session.missedTopics.length;
	const isOpeningQuestion = isPractice
		? session.practiceLeft === PRACTICE_STAGES.length
		: session.correctCount + session.missedTopics.length === 0;
	// 換題後焦點直接到標題，標題外的說明要連過來才聽得到；挑戰提示只在開頭讀，不必每題重複
	const headingNotes = [challenge !== null && isOpeningQuestion ? noticeId : "", isPractice ? hintId : ""].filter(Boolean);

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

	function startRound(nextChallenge: ScoreCallChallenge | null) {
		const best = Math.max(previousBest, session.correctCount);
		setPreviousBest(best);
		setChallenge(nextChallenge);
		// 還在做練習題就改開挑戰連結的人，仍要看得到欄位說明
		setSession(startSession(random, { withPractice: isPractice && best === 0, seed: nextChallenge?.seed }));
	}

	// 停留在頁面時貼上另一個挑戰連結，只會改變網址片段、不會重新載入
	const handleHashChange = useEffectEvent(() => {
		const nextChallenge = parseChallenge(window.location.hash);
		if (nextChallenge === null) return;
		// 改變網址片段產生的歷史紀錄沒有 Next.js 的狀態，不補上的話，離開後按上一頁只會換網址、不換畫面
		window.history.replaceState(null, "", window.location.href);
		startRound(nextChallenge);
	});
	useEffect(() => {
		const listener = () => handleHashChange();
		window.addEventListener("hashchange", listener);
		return () => window.removeEventListener("hashchange", listener);
	}, []);

	function handleRetry() {
		// 同一組題目已經看過答案，再試一次就換題；網址不清掉的話，重新整理會回到挑戰
		if (challenge !== null) {
			window.history.replaceState(null, "", window.location.pathname + window.location.search);
		}
		startRound(null);
	}

	// 只在焦點位於練習區內時有效（WCAG 2.1.4），不會搶走頁面其他地方的按鍵
	function handleKeyDown(event: KeyboardEvent) {
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
		if (/^[1-3]$/.test(event.key)) handleAnswer(Number(event.key) - 1);
	}

	if (isFinished) {
		return (
			<ScoreCallResult
				seed={session.seed}
				correctCount={session.correctCount}
				missedTopics={session.missedTopics}
				previousBest={previousBest}
				challengeScore={challenge?.score ?? null}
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
			{challenge !== null && (
				<p id={noticeId} className="rounded-lg border bg-muted px-4 py-3 text-sm">
					{t("challengeNotice", { count: challenge.score })}
				</p>
			)}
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
				aria-describedby={headingNotes.join(" ") || undefined}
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
