"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { WARMUP_MOVES } from "@/data/warmup";
import { holdScreenWakeLock } from "@/lib/scoreboard/screen-wake-lock";
import {
	elapsedAt,
	pauseClock,
	positionAt,
	skipMove,
	startClock,
	STOPPED_CLOCK,
	type WarmupClock,
} from "@/lib/warmup/clock";

// 畫面以秒為單位，取樣密一點，換秒才不會看起來忽快忽慢
const TICK_MS = 200;

/** 跟著做的暖身計時。手機立在旁邊看，所以字要大，計時中螢幕不熄滅。 */
export function WarmupTimer() {
	const t = useTranslations("warmup");
	const [clock, setClock] = useState(STOPPED_CLOCK);
	const [now, setNow] = useState(0);
	const mainButtonRef = useRef<HTMLButtonElement>(null);

	const elapsedMs = elapsedAt(clock, now);
	const position = positionAt(elapsedMs);
	const isDone = position === null;
	const isIdle = clock === STOPPED_CLOCK;
	const isRunning = clock.startedAt !== null && !isDone;

	useEffect(() => {
		if (!isRunning) return;
		const intervalId = setInterval(() => setNow(Date.now()), TICK_MS);
		const releaseWakeLock = holdScreenWakeLock();
		return () => {
			clearInterval(intervalId);
			releaseWakeLock();
		};
	}, [isRunning]);

	// 時鐘與目前時間要一起更新，畫面才不會用舊的時間算新的時鐘
	function update(change: (current: WarmupClock, at: number) => WarmupClock) {
		const at = Date.now();
		setClock(change(clock, at));
		setNow(at);
		return at;
	}

	function handleMain() {
		if (isDone) update((_, at) => startClock(STOPPED_CLOCK, at));
		else update(isRunning ? pauseClock : startClock);
	}

	function handleSkip() {
		const isLastMove = position?.index === WARMUP_MOVES.length - 1;
		update(skipMove);
		// 做完後「跳過這個」會消失，先把焦點移到還在的按鈕
		if (isLastMove) mainButtonRef.current?.focus();
	}

	const mainLabel = isDone ? t("again") : isRunning ? t("pause") : isIdle ? t("start") : t("resume");
	const move = position === null ? null : WARMUP_MOVES[position.index];
	const nextMove = position === null ? undefined : WARMUP_MOVES[position.index + 1];
	let announcement = "";
	if (move === null) announcement = t("doneTitle");
	else if (!isIdle) announcement = `${t(`${move}.name`)} ${t(`${move}.text`)}`;

	return (
		<section aria-label={t("timerLabel")} className="mt-6 rounded-lg border p-6 text-center">
			<p role="status" className="sr-only">
				{announcement}
			</p>
			{position === null || move === null ? (
				<>
					<h2 className="text-3xl font-bold">{t("doneTitle")}</h2>
					<p className="mt-3 leading-relaxed">{t("doneText")}</p>
				</>
			) : (
				<>
					<p className="text-muted-foreground">
						{t("progress", { current: position.index + 1, total: WARMUP_MOVES.length })}
					</p>
					<h2 className="mt-1 text-4xl font-bold">{t(`${move}.name`)}</h2>
					{/* 高度固定，換動作時按鈕不會上下跳動 */}
					<p className="mx-auto mt-3 min-h-24 max-w-[480px] text-lg leading-relaxed">{t(`${move}.text`)}</p>
					<p role="timer" className="text-6xl font-bold tabular-nums">
						{t("seconds", { count: position.secondsLeft })}
					</p>
					<p className="mt-3 text-muted-foreground">
						{nextMove === undefined ? t("last") : t("next", { name: t(`${nextMove}.name`) })}
					</p>
				</>
			)}
			<div className="mt-6 flex flex-wrap justify-center gap-3">
				<Button ref={mainButtonRef} type="button" className="h-12 px-6 text-base" onClick={handleMain}>
					{mainLabel}
				</Button>
				{!isIdle && !isDone && (
					<Button type="button" variant="outline" className="h-12 px-6 text-base" onClick={handleSkip}>
						{t("skip")}
					</Button>
				)}
			</div>
		</section>
	);
}
