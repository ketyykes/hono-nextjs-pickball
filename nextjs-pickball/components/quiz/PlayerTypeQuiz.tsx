"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { PLAYER_TYPE_SLUGS, resolvePlayerType } from "@/lib/quiz/player-type";
import { cn } from "@/lib/utils";

/** 換題後多久內不接受選擇。連點兩下的第二下會落在下一題，最後一題選完又沒有「上一題」可以補救 */
const SELECT_LOCK_MS = 300;

export interface PlayerTypeQuestionText {
	prompt: string;
	options: readonly string[];
}

interface PlayerTypeQuizProps {
	/** 由伺服器端依語系取好的題目，順序與 TYPE_QUESTIONS 相同 */
	questions: readonly PlayerTypeQuestionText[];
}

export function PlayerTypeQuiz({ questions }: PlayerTypeQuizProps) {
	const t = useTranslations("quiz");
	const router = useRouter();
	const [answers, setAnswers] = useState<readonly number[]>([]);
	const [isLocked, setIsLocked] = useState(false);
	const headingRef = useRef<HTMLHeadingElement>(null);

	const total = questions.length;
	const isFinished = answers.length === total;
	// 選完最後一題後停在該題，直到結果頁載入
	const currentIndex = Math.min(answers.length, total - 1);
	const previousIndexRef = useRef(currentIndex);
	const question = questions[currentIndex];

	// 與前一題比較而不是用「是否首次執行」判斷，理由同 QuizShell：Strict Mode 會重跑 effect
	useEffect(() => {
		if (previousIndexRef.current === currentIndex) return;
		previousIndexRef.current = currentIndex;
		headingRef.current?.focus({ preventScroll: true });
		headingRef.current?.scrollIntoView({ block: "nearest" });
	}, [currentIndex]);

	useEffect(() => {
		if (!isLocked) return;
		const timer = setTimeout(() => setIsLocked(false), SELECT_LOCK_MS);
		return () => clearTimeout(timer);
	}, [isLocked]);

	// 整頁載入結果頁後按上一頁，瀏覽器可能還原選完的畫面，此時沒有任何可按的按鈕
	useEffect(() => {
		function handlePageShow(event: PageTransitionEvent) {
			if (event.persisted) setAnswers([]);
		}
		window.addEventListener("pageshow", handlePageShow);
		return () => window.removeEventListener("pageshow", handlePageShow);
	}, []);

	function handleSelect(option: number) {
		if (isFinished || isLocked) return;
		setIsLocked(true);
		const nextAnswers = [...answers, option];
		setAnswers(nextAnswers);
		if (nextAnswers.length === total) {
			const slug = PLAYER_TYPE_SLUGS[resolvePlayerType(nextAnswers)];
			router.push(`/quiz/type/${slug}`, { transitionTypes: ["nav-forward"] });
		}
	}

	return (
		<div className="flex flex-col gap-6">
			<div
				role="progressbar"
				aria-label={t("progressBarLabel")}
				aria-valuemin={0}
				aria-valuemax={total}
				aria-valuenow={answers.length}
				className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
			>
				<div
					className="h-full rounded-full bg-primary transition-all duration-300"
					style={{ width: `${(answers.length / total) * 100}%` }}
				/>
			</div>

			<p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
				{t("progress", { current: currentIndex + 1, total })}
			</p>
			<h2 ref={headingRef} tabIndex={-1} className="scroll-mt-32 text-xl font-semibold leading-snug">
				{question.prompt}
			</h2>
			{/* 換題時整組重新掛載，剛按過的選項才不會把 hover 或焦點樣式留在下一題 */}
			<div key={currentIndex} className="flex flex-col gap-3">
				{question.options.map((option, index) => (
					<button
						key={option}
						type="button"
						// 不用 disabled：按下的選項會失去焦點；也不用 opacity：焦點框會跟著變淡
						aria-disabled={isFinished || isLocked}
						onClick={() => handleSelect(index)}
						className={cn(
							"w-full rounded-lg border bg-background px-4 py-3 text-left text-sm font-medium transition-colors",
							isFinished
								? "cursor-default border-border/50 text-foreground/50"
								: "border-border hover:border-slate-400 hover:bg-muted",
						)}
					>
						{option}
					</button>
				))}
			</div>

			{answers.length > 0 && !isFinished && (
				<Button variant="ghost" className="self-start max-md:min-h-11" onClick={() => setAnswers(answers.slice(0, -1))}>
					{t("type.previous")}
				</Button>
			)}
			<p role="status" className="min-h-5 text-sm text-muted-foreground">
				{isFinished ? t("type.loadingResult") : ""}
			</p>
		</div>
	);
}
