"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { absoluteUrlFor } from "@/i18n/seo";
import { browserShareDeps, shareText, type ShareTextResult } from "@/lib/share/share-text";
import {
	drawOrder,
	drawRounds,
	findDuplicate,
	parseTeams,
	TEAM_LIMITS,
	type DrawMatch,
	type DrawSide,
	type TournamentFormat,
} from "@/lib/tournament/draw";
import { loadDraw, saveDraw, TEAM_DRAW_KEY, type DrawResult, type TeamDrawState } from "@/lib/tournament/draw-storage";
import { KNOCKOUT_ROUNDS } from "@/lib/tournament/schedule";

const FORMATS = [
	{ value: "round-robin", label: "roundRobin" },
	{ value: "knockout", label: "knockout" },
] as const satisfies readonly { value: TournamentFormat; label: string }[];

/** 這段時間內再按一次視為連點，避免剛抽出的結果馬上被換掉。 */
const DOUBLE_TAP_MS = 500;

/** 隊伍（不論順序）與賽制都相同。 */
function isSameDraw(result: DrawResult, format: TournamentFormat, teams: readonly string[]): boolean {
	return result.format === format && JSON.stringify([...result.order].sort()) === JSON.stringify([...teams].sort());
}

/** 會讀 localStorage，只能在瀏覽器端渲染。 */
export function TeamDraw() {
	const t = useTranslations("tournamentDraw");
	const tTournament = useTranslations("tournament");
	const locale = useLocale();
	const teamsId = useId();
	const countId = useId();
	const errorId = useId();
	const headingRef = useRef<HTMLHeadingElement>(null);
	const lastDrawAtRef = useRef(-Infinity);
	// 每次抽籤加 1：分享完成時，若已重抽就不顯示舊結果的訊息
	const revisionRef = useRef(0);
	const [state, setState] = useState(loadDraw);
	const [error, setError] = useState("");
	const [isSharing, setIsSharing] = useState(false);
	const [shareResult, setShareResult] = useState<ShareTextResult | null>(null);
	const { result } = state;
	const teams = parseTeams(state.text);

	// 其他分頁抽籤後同步結果，否則這個分頁下次存檔會把它蓋掉；由上一頁回來（bfcache）時收不到 storage 事件
	useEffect(() => {
		function syncResult() {
			setState((current) => ({ ...current, result: loadDraw().result }));
			setShareResult(null);
			revisionRef.current += 1;
		}
		function handleStorage({ key }: StorageEvent) {
			if (key === TEAM_DRAW_KEY || key === null) syncResult();
		}
		function handlePageShow({ persisted }: PageTransitionEvent) {
			if (persisted) syncResult();
		}
		window.addEventListener("storage", handleStorage);
		window.addEventListener("pageshow", handlePageShow);
		return () => {
			window.removeEventListener("storage", handleStorage);
			window.removeEventListener("pageshow", handlePageShow);
		};
	}, []);

	const formatName = (format: TournamentFormat) => tTournament(format === "knockout" ? "knockout" : "roundRobin");

	function update(patch: Partial<TeamDrawState>) {
		const next = { ...state, ...patch };
		setState(next);
		saveDraw(next);
		setError("");
	}

	function showError(text: string) {
		// 先清空，同樣的錯誤再出現一次時讀屏才會重新讀出
		flushSync(() => setError(""));
		setError(text);
	}

	function handleDraw({ timeStamp }: MouseEvent) {
		if (timeStamp - lastDrawAtRef.current < DOUBLE_TAP_MS) return;
		const { format } = state;
		const { min, max } = TEAM_LIMITS[format];
		if (teams.length < min || teams.length > max) {
			showError(t("outOfRange", { format: formatName(format), min, max, count: teams.length }));
			return;
		}
		const duplicate = findDuplicate(teams);
		if (duplicate !== undefined) {
			showError(t("duplicate", { name: duplicate }));
			return;
		}
		const count = result && isSameDraw(result, format, teams) ? result.count + 1 : 1;
		lastDrawAtRef.current = timeStamp;
		revisionRef.current += 1;
		// 結果在手機上位於文字框下方：先完成渲染再移動焦點，畫面會捲過去，讀屏也會讀出第幾次
		flushSync(() => {
			update({ result: { format, order: drawOrder(teams), count } });
			setShareResult(null);
		});
		headingRef.current?.focus();
	}

	function sideText(side: DrawSide): string {
		return typeof side === "string" ? side : tTournament("winnerOf", { match: side.winnerOf });
	}

	function matchText({ number, sides: [upper, lower] }: DrawMatch): string {
		const sides = { a: sideText(upper), b: sideText(lower) };
		return number === undefined ? tTournament("pairing", sides) : t("match", { match: number, ...sides });
	}

	/** 畫面與分享文字共用，兩邊的內容才會一致。 */
	function describe({ format, order }: DrawResult) {
		const rounds = drawRounds(format, order);
		return {
			numbers: order.map((name, index) => t("numbered", { number: index + 1, name })),
			rounds: rounds.map(({ matches, byes }, index) => ({
				title:
					format === "knockout"
						? tTournament(KNOCKOUT_ROUNDS[rounds.length - 1 - index])
						: t("round", { round: index + 1 }),
				lines: [...matches.map(matchText), ...byes.map((team) => tTournament("bye", { team }))],
			})),
		};
	}

	const shown = result && describe(result);

	async function handleShare() {
		// 分享進行中再按一次會讓 navigator.share 丟 InvalidStateError
		if (!result || !shown || isSharing) return;
		setIsSharing(true);
		// 先清空，再次複製時讀屏才會重新讀出結果
		setShareResult(null);
		const title = t("shareTitle", {
			format: formatName(result.format),
			count: result.count,
			teams: result.order.length,
		});
		const text = [
			[title, ...shown.numbers],
			...shown.rounds.map((round) => [round.title, ...round.lines]),
			[t("shareSchedule", { url: `${absoluteUrlFor(locale, "/tournament")}#${result.format}` })],
		]
			.map((lines) => lines.join("\n"))
			.join("\n\n");
		const revision = revisionRef.current;
		const outcome = await shareText({ text }, browserShareDeps());
		setIsSharing(false);
		if (revision === revisionRef.current) setShareResult(outcome);
	}

	let message = "";
	if (shareResult === "copied") message = t("copied");
	if (shareResult === "failed") message = t("failed");

	return (
		<>
			<div className="flex flex-col gap-4">
				<div className="flex flex-col gap-1.5">
					<Label htmlFor={teamsId}>{t("teams")}</Label>
					<Textarea
						id={teamsId}
						value={state.text}
						onChange={(event) => update({ text: event.target.value })}
						placeholder={t("teamsExample")}
						aria-invalid={error !== ""}
						aria-describedby={`${countId} ${errorId}`}
						className="min-h-40 md:text-base"
					/>
					<p id={countId} className="text-sm text-muted-foreground">
						{t("teamCount", { count: teams.length })}
					</p>
				</div>
				<fieldset>
					<legend className="text-sm font-medium">{t("format")}</legend>
					<div className="mt-1 flex flex-wrap gap-x-6">
						{FORMATS.map(({ value, label }) => (
							<label key={value} className="flex min-h-11 items-center gap-2">
								<input
									type="radio"
									name="format"
									value={value}
									checked={state.format === value}
									onChange={() => update({ format: value })}
									className="size-4 shrink-0 accent-primary"
								/>
								{tTournament(label)}
							</label>
						))}
					</div>
				</fieldset>
				<div>
					<Button size="lg" variant={result ? "outline" : "default"} className="min-h-11" onClick={handleDraw}>
						{result ? t("redraw") : t("draw")}
					</Button>
					<p id={errorId} role="alert" className="mt-2 min-h-6 text-destructive break-words">
						{error}
					</p>
				</div>
			</div>

			{shown && result && (
				<section className="mt-6 break-words">
					<h2 ref={headingRef} tabIndex={-1} className="scroll-mt-20 text-xl font-bold outline-none">
						{t("resultTitle", { count: result.count, teams: result.order.length })}
					</h2>
					<p className="mt-1 text-muted-foreground">{formatName(result.format)}</p>
					{/* 放在對戰之前：16 隊的結果很長，公布前不必捲到最下面 */}
					<Button
						size="lg"
						// 不用 disabled：分享選單開啟期間按鈕會失去焦點。重複點擊由 handleShare 擋下。
						aria-disabled={isSharing}
						className="mt-3 min-h-11 aria-disabled:cursor-default aria-disabled:bg-primary/50"
						onClick={() => void handleShare()}
					>
						{t("share")}
					</Button>
					<p role="status" className="mt-2 min-h-5 text-sm text-muted-foreground">
						{message}
					</p>
					<ul className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2">
						{shown.numbers.map((line) => (
							<li key={line} data-draw-line className="min-w-0 font-medium">
								{line}
							</li>
						))}
					</ul>
					<div className="mt-6 grid gap-5 sm:grid-cols-2">
						{shown.rounds.map(({ title, lines }) => (
							<div key={title} className="min-w-0">
								<h3 data-draw-line className="font-semibold">
									{title}
								</h3>
								<ul className="mt-1 space-y-1">
									{lines.map((line) => (
										<li key={line} data-draw-line>
											{line}
										</li>
									))}
								</ul>
							</div>
						))}
					</div>
				</section>
			)}
		</>
	);
}
