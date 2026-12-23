"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Dialog } from "radix-ui";
import { useTranslations } from "next-intl";
import type { LiveBoard } from "@pickball/core/api/live-board";
import { LiveShareQr } from "@/components/matchmaker/LiveShareQr";
import { Button } from "@/components/ui/button";
import { displayLayout } from "@/lib/live-board/display-layout";
import { liveBoardUrl } from "@/lib/live-board/share-url";
import { pickTextColor } from "@/lib/matchmaker/colors";
import { holdScreenWakeLock } from "@/lib/scoreboard/screen-wake-lock";

type BoardPlayers = LiveBoard["players"];
type BoardMatch = NonNullable<LiveBoard["round"]>["matches"][number];

interface LiveBoardDisplayProps {
	board: LiveBoard;
	/** 讀取失敗、畫面是上次的內容 */
	retrying: boolean;
}

function leaveFullscreen(): void {
	if (document.fullscreenElement) document.exitFullscreen()?.catch(() => {});
}

/** 下一輪會上場的人：整層都排得進的優先；一層都沒有時，改列第一個可能上場的層。 */
function pickNextUp(tiers: LiveBoard["nextUp"]): { titleKey: "nextUp" | "nextUpPartial"; indices: number[] } {
	const play = tiers.filter((tier) => tier.outlook === "play").flatMap((tier) => tier.players);
	if (play.length > 0) return { titleKey: "nextUp", indices: play };
	return { titleKey: "nextUpPartial", indices: tiers.find((tier) => tier.outlook === "partial")?.players ?? [] };
}

/** 序號只由後端投影產生；萬一資料損壞，略過該位置而不是讓整個看板崩潰。 */
function pickPlayers(indices: readonly number[], players: BoardPlayers): { index: number; player: BoardPlayers[number] }[] {
	return indices.flatMap((index) => (index in players ? [{ index, player: players[index] }] : []));
}

function CourtPlayers({ indices, players }: { indices: readonly number[]; players: BoardPlayers }) {
	const t = useTranslations("liveBoard");
	return (
		<ul className="flex min-w-0 flex-col items-start gap-[0.2em]">
			{pickPlayers(indices, players).map(({ index, player: { name, colorFrom, colorTo } }) => {
				const style: CSSProperties =
					colorFrom === null || colorTo === null
						? {}
						: { background: `linear-gradient(135deg, ${colorFrom}, ${colorTo})`, color: pickTextColor(colorFrom, colorTo) };
				return (
					<li key={index} className="line-clamp-2 max-w-full rounded-[0.3em] bg-muted px-[0.4em] py-[0.1em] leading-snug font-semibold wrap-anywhere" style={style}>
						{name ?? t("leftRoster")}
					</li>
				);
			})}
		</ul>
	);
}

function DisplayCourt({ match, players }: { match: BoardMatch; players: BoardPlayers }) {
	const t = useTranslations("liveBoard");
	const titleId = `live-board-display-court-${match.courtNumber}`;
	const status = match.winner === "draw" ? t("draw") : t(match.status === "completed" ? "completed" : "inProgress");
	return (
		<section aria-labelledby={titleId} className="flex min-w-0 flex-col justify-center gap-[0.4em] rounded-[0.5em] border p-[0.5em]">
			<div className="flex items-baseline justify-between gap-[0.5em]">
				<h3 id={titleId} className="font-outfit font-bold">
					{t("courtTitle", { number: match.courtNumber })}
				</h3>
				<span className="shrink-0 text-[0.7em] text-muted-foreground">{status}</span>
			</div>
			{(["teamA", "teamB"] as const).map((team, side) => (
				<div
					key={team}
					role="group"
					aria-label={t(team)}
					className="flex items-center justify-between gap-[0.4em] border-t pt-[0.4em]"
				>
					<CourtPlayers indices={match.teams[side]} players={players} />
					{match.score !== null && (
						<div className="flex shrink-0 flex-col items-center">
							<span className="font-outfit text-[1.6em] leading-none font-bold tabular-nums">{match.score[team]}</span>
							{match.winner === team && <span className="text-[0.7em] font-semibold">{t("win")}</span>}
						</div>
					)}
				</div>
			))}
		</section>
	);
}

function DisplayList({ id, title, indices, players }: { id: string; title: string; indices: readonly number[]; players: BoardPlayers }) {
	const t = useTranslations("liveBoard");
	return (
		<section aria-labelledby={id} className="flex flex-col gap-[0.2em]">
			<h3 id={id} className="font-outfit font-bold">
				{title}
			</h3>
			{/* 人數多，不加色塊才放得下 */}
			<ul className="flex flex-wrap gap-x-[0.9em] leading-tight">
				{pickPlayers(indices, players).map(({ index, player }) => (
					<li key={index} className="max-w-full truncate">
						{player.name ?? t("leftRoster")}
					</li>
				))}
			</ul>
		</section>
	);
}

function DisplayContent({ board, retrying }: LiveBoardDisplayProps) {
	const t = useTranslations("liveBoard");
	const { round, players } = board;
	const layout = displayLayout(round?.matches.length ?? 0);
	const nextUp = pickNextUp(board.nextUp);
	const layoutStyle = {
		"--court-columns": layout.columns,
		"--court-font": layout.fontSize,
		"--court-columns-portrait": layout.portraitColumns,
		"--court-font-portrait": layout.portraitFontSize,
	} as CSSProperties;
	// 只取分享碼，不帶社群 App 加上的查詢字串（個人點擊的追蹤碼）
	const boardUrl = liveBoardUrl(window.location.origin, window.location.pathname, window.location.hash.slice(1));

	return (
		<Dialog.Content
			aria-describedby={undefined}
			className="fixed inset-0 z-[130] flex flex-col gap-[2vmin] overflow-y-auto bg-background p-[2vmin] outline-none"
		>
			<div className="flex items-center justify-between gap-4">
				<Dialog.Title className="font-outfit text-[max(1.5rem,4vmin)] leading-tight font-bold">
					{round === null ? t("heading") : t("roundTitle", { roundNumber: round.roundNumber })}
				</Dialog.Title>
				<div className="flex items-center gap-4">
					{retrying && (
						<p role="status" className="text-muted-foreground">
							{t("retrying")}
						</p>
					)}
					<Dialog.Close asChild>
						<Button variant="outline" className="min-h-11">
							{t("display.close")}
						</Button>
					</Dialog.Close>
				</div>
			</div>
			<div className="grid grow gap-[2vmin] landscape:grid-cols-[minmax(0,1fr)_22vw] portrait:grid-rows-[1fr_auto]">
				{round === null ? (
					<p className="self-center text-center text-[max(1.25rem,5vmin)] text-muted-foreground">{t("noRound")}</p>
				) : (
					<div
						className="grid grid-cols-[repeat(var(--court-columns),minmax(0,1fr))] gap-[1.5vmin] text-(length:--court-font) portrait:grid-cols-[repeat(var(--court-columns-portrait),minmax(0,1fr))] portrait:text-(length:--court-font-portrait)"
						style={layoutStyle}
					>
						{round.matches.map((match) => (
							<DisplayCourt key={match.courtNumber} match={match} players={players} />
						))}
					</div>
				)}
				{/* 橫放在右側由上往下；直放在下方，名單與 QR code 並排，QR code 才不會落在畫面外 */}
				<div className="flex flex-col gap-[2vmin] text-[max(14px,min(2.4vh,1.4vw))] portrait:flex-row portrait:text-[max(14px,min(1.4vh,2.4vw))]">
					<div className="flex min-w-0 grow flex-col gap-[2vmin]">
						{round !== null && round.resting.length > 0 && (
							<DisplayList id="live-board-display-resting" title={t("restingTitle")} indices={round.resting} players={players} />
						)}
						{nextUp.indices.length > 0 && (
							<DisplayList
								id="live-board-display-next-up"
								title={t(`display.${nextUp.titleKey}`)}
								indices={nextUp.indices}
								players={players}
							/>
						)}
					</div>
					<div className="mt-auto flex shrink-0 flex-col items-center gap-1 text-center leading-tight portrait:w-min">
						<LiveShareQr url={boardUrl} label={t("display.qrLabel")} className="size-[clamp(120px,26vh,20vw)] max-w-none portrait:size-[max(120px,17vw)]" />
						<p>{t("display.qrNote")}</p>
					</div>
				</div>
			</div>
		</Dialog.Content>
	);
}

/** 給場邊電視或平板的版面。直放的手機放不下，按鈕只在寬 768px 以上顯示。 */
export function LiveBoardDisplay({ board, retrying }: LiveBoardDisplayProps) {
	const t = useTranslations("liveBoard.display");
	const [open, setOpen] = useState(false);
	// 全螢幕的進出都有轉場，完成時大螢幕模式可能已經關閉或重新開啟，因此另外記錄這一次走到哪裡
	const stage = useRef<"closed" | "entering" | "entered">("closed");

	useEffect(() => {
		if (!open) return;
		// 開發模式會重跑 effect，cleanup 把它設回 closed 後要還原
		if (stage.current === "closed") stage.current = "entering";
		// 全螢幕時按 Esc 由瀏覽器處理，網頁只收到 fullscreenchange；上一次離開的通知可能晚到，尚未進入前一律略過
		const onFullscreenChange = () => {
			if (!document.fullscreenElement && stage.current === "entered") setOpen(false);
		};
		const releaseWakeLock = holdScreenWakeLock();
		document.addEventListener("fullscreenchange", onFullscreenChange);
		return () => {
			stage.current = "closed";
			document.removeEventListener("fullscreenchange", onFullscreenChange);
			releaseWakeLock();
			// 看板失效而整個卸載時也要離開，不能把人留在全螢幕
			leaveFullscreen();
		};
	}, [open]);

	/** 必須在使用者的點擊事件內呼叫。不支援或被拒絕時只換版面，不提示。 */
	function enterFullscreen(): void {
		stage.current = "entering";
		document.documentElement.requestFullscreen?.()?.then(
			() => {
				if (stage.current === "closed") leaveFullscreen();
				else stage.current = "entered";
			},
			() => {},
		);
	}

	return (
		<Dialog.Root
			open={open}
			onOpenChange={(next) => {
				if (next) enterFullscreen();
				setOpen(next);
			}}
		>
			<div className="flex flex-col items-start gap-1.5 max-md:hidden">
				<Dialog.Trigger asChild>
					<Button variant="outline" className="min-h-11">
						{t("open")}
					</Button>
				</Dialog.Trigger>
				<p className="text-sm text-muted-foreground">{t("openNote")}</p>
			</div>
			<Dialog.Portal>
				{/* 沒有 Overlay 就不會鎖住背景頁的捲動 */}
				<Dialog.Overlay className="fixed inset-0 z-[130] bg-background" />
				<DisplayContent board={board} retrying={retrying} />
			</Dialog.Portal>
		</Dialog.Root>
	);
}
