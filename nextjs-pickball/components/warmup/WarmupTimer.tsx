"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { WARMUP_MOVES } from "@/data/warmup";
import { holdScreenWakeLock } from "@/lib/scoreboard/screen-wake-lock";
import {
	elapsedAt,
	goToMove,
	pauseClock,
	positionAt,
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
	const sectionRef = useRef<HTMLElement>(null);
	const mainButtonRef = useRef<HTMLButtonElement>(null);
	const skipButtonRef = useRef<HTMLButtonElement>(null);

	const position = positionAt(elapsedAt(clock, now));
	const isDone = position === null;
	const isIdle = clock === STOPPED_CLOCK;
	const isRunning = clock.startedAt !== null && !isDone;

	// 時鐘與目前時間要一起更新，畫面才不會用舊的時間算新的時鐘
	function show(nextClock: WarmupClock, at: number) {
		const willFinish = positionAt(elapsedAt(nextClock, at)) === null;
		// 做完後「跳過這個」會消失，焦點先移到還在的按鈕
		if (willFinish && document.activeElement === skipButtonRef.current) mainButtonRef.current?.focus();
		setClock(nextClock);
		setNow(at);
	}

	const tick = useEffectEvent(() => show(clock, Date.now()));

	useEffect(() => {
		if (!isRunning) return;
		const intervalId = setInterval(() => tick(), TICK_MS);
		const releaseWakeLock = holdScreenWakeLock();
		return () => {
			clearInterval(intervalId);
			releaseWakeLock();
		};
	}, [isRunning]);

	function handleMain() {
		const at = Date.now();
		// 開始後手機會立在旁邊，先把整個計時區帶到畫面內，不必再伸手滑
		if (isIdle || isDone) sectionRef.current?.scrollIntoView({ block: "start" });
		if (isDone) show(startClock(STOPPED_CLOCK, at), at);
		else if (isRunning) show(pauseClock(clock, at), at);
		else show(startClock(clock, at), at);
	}

	function handleSkip() {
		if (position === null) return;
		const at = Date.now();
		// 以畫面上的動作為準：畫面最多落後一次取樣，用目前時間算會多跳一個
		show(goToMove(clock, position.index + 1, at), at);
	}

	let mainLabel = t("resume");
	if (isDone) mainLabel = t("again");
	else if (isRunning) mainLabel = t("pause");
	else if (isIdle) mainLabel = t("start");

	const move = position === null ? null : WARMUP_MOVES[position.index];
	const nextMove = position === null ? undefined : WARMUP_MOVES[position.index + 1];
	let announcement = "";
	if (move === null) announcement = t("doneTitle");
	else if (!isIdle) announcement = `${t(`${move}.name`)} ${t(`${move}.text`)}`;

	// 秒數與按鈕放在說明文字之上：每個動作的文字長短不同，放在下面按鈕會跟著跳動
	return (
		<section ref={sectionRef} aria-label={t("timerLabel")} className="mt-6 scroll-mt-18 rounded-lg border p-6 text-center">
			<p role="status" className="sr-only">
				{announcement}
			</p>
			{position !== null && (
				<>
					<p className="text-muted-foreground">
						{t("progress", { current: position.index + 1, total: WARMUP_MOVES.length })}
					</p>
					<p role="timer" className="mt-1 whitespace-nowrap">
						{t.rich("seconds", {
							count: position.secondsLeft,
							big: (chunks) => <span className="text-7xl font-bold tabular-nums">{chunks}</span>,
						})}
					</p>
				</>
			)}
			<div className="mt-4 flex justify-center gap-3">
				<Button ref={mainButtonRef} type="button" className="h-12 px-5 text-base" onClick={handleMain}>
					{mainLabel}
				</Button>
				{!isIdle && !isDone && (
					<Button
						ref={skipButtonRef}
						type="button"
						variant="outline"
						className="h-12 px-5 text-base"
						onClick={handleSkip}
					>
						{t("skip")}
					</Button>
				)}
			</div>
			<h2 className="mt-6 text-4xl font-bold">{move === null ? t("doneTitle") : t(`${move}.name`)}</h2>
			<p className="mx-auto mt-3 max-w-[520px] text-lg leading-relaxed sm:text-2xl sm:leading-relaxed">
				{move === null ? t("doneText") : t(`${move}.text`)}
			</p>
			{move !== null && (
				<p className="mt-4 text-muted-foreground">
					{nextMove === undefined ? t("last") : t("next", { name: t(`${nextMove}.name`) })}
				</p>
			)}
		</section>
	);
}
