"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { LiveBoard } from "@pickball/core/api/live-board";
import { pickTextColor } from "@/lib/matchmaker/colors";
import { loadMyName, saveMyName } from "@/lib/live-board/my-name-storage";
import { findMyStatus } from "@/lib/live-board/my-status";
import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { LiveBoardDisplay } from "./LiveBoardDisplay";
import { MyStatusPanel } from "./MyStatusPanel";

/** 看板頁的畫面狀態；invalid（沒有或格式不符的分享碼）由容器對應成 unavailable。 */
export type LiveBoardViewState =
	| { status: "loading"; /** 第一次讀取就失敗時為 true，畫面仍停在載入中但補上重試提示 */ retrying?: boolean }
	| { status: "unavailable" }
	| { status: "ready"; board: LiveBoard; updatedAt: Date }
	// 讀取失敗但保留上次的內容
	| { status: "retrying"; board: LiveBoard; updatedAt: Date };

export interface LiveBoardViewProps {
	state: LiveBoardViewState;
}

type BoardPlayer = LiveBoard["players"][number];
type BoardMatch = NonNullable<LiveBoard["round"]>["matches"][number];

// 使用者選出的自己在看板內的序號；名單隔了幾層元件，用 context 不必逐層傳遞
const MyIndexContext = createContext<number | null>(null);

// 公開頁沒有強度分數可顯示，也刻意不重用對戰頁帶強度分數或操作的元件；
// 色塊只取姓名與漸層，已離開名單者用中性灰底。
function PlayerChip({ player, isMe }: { player: BoardPlayer; isMe: boolean }) {
	const t = useTranslations("liveBoard");
	const { name, colorFrom, colorTo } = player;
	if (name === null || colorFrom === null || colorTo === null) {
		return (
			<span className="rounded-md bg-muted px-2 py-1 text-sm text-muted-foreground">
				{name ?? t("leftRoster")}
			</span>
		);
	}
	const style: CSSProperties = {
		background: `linear-gradient(135deg, ${colorFrom}, ${colorTo})`,
		color: pickTextColor(colorFrom, colorTo),
	};
	return (
		<span
			className={cn(
				"rounded-md px-2 py-1 text-sm font-semibold",
				isMe && "ring-2 ring-foreground ring-offset-2 ring-offset-background",
			)}
			style={style}
		>
			{isMe ? t("my.me", { name }) : name}
		</span>
	);
}

function PlayerChips({ indices, players }: { indices: readonly number[]; players: LiveBoard["players"] }) {
	const myIndex = useContext(MyIndexContext);
	return (
		<div className="flex flex-wrap gap-1.5">
			{indices.map((index) => {
				// 序號只由後端投影產生，不該越界；萬一資料損壞，略過該位置而不是讓整個看板崩潰
				const player: BoardPlayer | undefined = players[index];
				return player === undefined ? null : <PlayerChip key={index} player={player} isMe={index === myIndex} />;
			})}
		</div>
	);
}

function TeamColumn({
	team,
	indices,
	players,
	match,
}: {
	team: "teamA" | "teamB";
	indices: readonly number[];
	players: LiveBoard["players"];
	match: BoardMatch;
}) {
	const t = useTranslations("liveBoard");
	const label = t(team);
	const score = match.score === null ? null : match.score[team];
	return (
		<div role="group" aria-label={label} className="flex flex-col gap-2 rounded-lg border p-3">
			<div className="flex items-center justify-between gap-2">
				<span className="text-xs text-muted-foreground">{label}</span>
				{score !== null && (
					<span className="flex items-center gap-2">
						{match.winner === team && (
							<span className="rounded-full bg-foreground px-2 py-0.5 text-xs font-semibold text-background">
								{t("win")}
							</span>
						)}
						<span className="font-outfit text-2xl font-bold tabular-nums">{score}</span>
					</span>
				)}
			</div>
			<PlayerChips indices={indices} players={players} />
		</div>
	);
}

function CourtSection({ match, players }: { match: BoardMatch; players: LiveBoard["players"] }) {
	const t = useTranslations("liveBoard");
	const titleId = `live-board-court-${match.courtNumber}`;
	return (
		<section aria-labelledby={titleId} className="flex flex-col gap-3 rounded-xl border p-4">
			<div className="flex items-center justify-between gap-2">
				<h3 id={titleId} className="font-outfit text-lg font-semibold">
					{t("courtTitle", { number: match.courtNumber })}
				</h3>
				<div className="flex items-center gap-2 text-sm text-muted-foreground">
					{/* 平手沒有勝方可標，改在場地層級標示 */}
					{match.winner === "draw" && <span className="font-semibold text-foreground">{t("draw")}</span>}
					<span>{match.status === "completed" ? t("completed") : t("inProgress")}</span>
				</div>
			</div>
			<div className="grid gap-3 sm:grid-cols-2">
				<TeamColumn team="teamA" indices={match.teams[0]} players={players} match={match} />
				<TeamColumn team="teamB" indices={match.teams[1]} players={players} match={match} />
			</div>
		</section>
	);
}

function RestingSection({ resting, players }: { resting: readonly number[]; players: LiveBoard["players"] }) {
	const t = useTranslations("liveBoard");
	return (
		<section aria-labelledby="live-board-resting" className="flex flex-col gap-3">
			<h2 id="live-board-resting" className="font-outfit text-lg font-semibold">
				{t("restingTitle")}
			</h2>
			{resting.length === 0 ? (
				<p className="text-sm text-muted-foreground">{t("restingNone")}</p>
			) : (
				<PlayerChips indices={resting} players={players} />
			)}
		</section>
	);
}

function NextUpSection({ board }: { board: LiveBoard }) {
	const t = useTranslations("liveBoard");
	// 全部都是 unknown（沒有回合或湊不成一場）時，分層沒有先後可言，只說明無法預估
	const hasEstimate = board.nextUp.some((tier) => tier.outlook !== "unknown");
	return (
		<section aria-labelledby="live-board-next-up" className="flex flex-col gap-3">
			<h2 id="live-board-next-up" className="font-outfit text-lg font-semibold">
				{t("nextUp.title")}
			</h2>
			{hasEstimate ? (
				<>
					<p className="text-sm text-muted-foreground">{t("nextUp.note")}</p>
					<ul className="flex flex-col gap-3">
						{board.nextUp.map((tier, tierIndex) => (
							<li key={tierIndex} className="flex flex-col gap-1.5">
								<span className="text-sm font-semibold">{t(`nextUp.${tier.outlook}`)}</span>
								<PlayerChips indices={tier.players} players={board.players} />
							</li>
						))}
					</ul>
				</>
			) : (
				<p className="text-sm text-muted-foreground">{t("nextUp.unknown")}</p>
			)}
		</section>
	);
}

function BoardContent({ board }: { board: LiveBoard }) {
	const t = useTranslations("liveBoard");
	const { round } = board;
	// 看板內容只在瀏覽器讀取成功後才渲染，初始化時讀 localStorage 不會與靜態產出的畫面不一致
	const [myName, setMyName] = useState(loadMyName);
	const myStatus = round === null || myName === "" ? null : findMyStatus(board, round, myName);

	// 同名時分不出是哪一位；其中一位離開後，剩下的不一定是自己，所以清除選擇，也不記到下次
	const isDuplicate = board.players.filter((player) => player.name === myName).length > 1;
	const [wasDuplicate, setWasDuplicate] = useState(isDuplicate);
	if (wasDuplicate !== isDuplicate) {
		setWasDuplicate(isDuplicate);
		if (wasDuplicate) setMyName("");
	}
	useEffect(() => {
		if (isDuplicate) saveMyName("");
	}, [isDuplicate, myName]);

	function changeMyName(name: string): void {
		setMyName(name);
		setWasDuplicate(false);
		saveMyName(name);
	}

	return (
		<MyIndexContext.Provider value={myStatus?.kind === "found" ? myStatus.index : null}>
			<div className="flex flex-col gap-8">
				<MyStatusPanel
					board={board}
					roundNumber={round?.roundNumber ?? null}
					name={myName}
					status={myStatus}
					onNameChange={changeMyName}
				/>
				{round === null ? (
					<p className="rounded-xl border p-4 text-sm text-muted-foreground">{t("noRound")}</p>
				) : (
					<>
						<h2 className="font-outfit text-2xl font-bold">{t("roundTitle", { roundNumber: round.roundNumber })}</h2>
						<div className="flex flex-col gap-4">
							{round.matches.map((match) => (
								<CourtSection key={match.courtNumber} match={match} players={board.players} />
							))}
						</div>
						<RestingSection resting={round.resting} players={board.players} />
					</>
				)}
				<NextUpSection board={board} />
			</div>
		</MyIndexContext.Provider>
	);
}

// 看板是主持人傳給整群球友的頁面，看的人可能就是下一個開場的主持人。
function HostOwnLink() {
	const t = useTranslations("liveBoard");
	return (
		<Button asChild variant="outline" className="h-auto min-h-11 max-w-full self-start whitespace-normal">
			<Link href="/matchmaker" transitionTypes={["nav-forward"]}>
				{t("hostOwn")}
			</Link>
		</Button>
	);
}

export function LiveBoardView({ state }: LiveBoardViewProps) {
	const t = useTranslations("liveBoard");
	const locale = useLocale();

	if (state.status === "unavailable") {
		return (
			<div className="mx-auto flex max-w-[640px] flex-col gap-3 px-6 py-12">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("unavailableTitle")}</h1>
				<p className="text-muted-foreground">{t("unavailableBody")}</p>
				<HostOwnLink />
			</div>
		);
	}

	// 不帶 timeZone：看板是靜態產出、在瀏覽器補資料，useFormatter 會沿用伺服器時區，
	// 「更新於」要的是訪客自己的本地時間。
	return (
		<div className="mx-auto flex max-w-[640px] flex-col gap-6 px-6 py-12">
			<div className="flex flex-col gap-2">
				<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
				<p className="text-muted-foreground">{t("intro")}</p>
			</div>

			{state.status === "loading" ? (
				// 單一狀態區域：載入與重試提示並存時，讀屏只宣告同一個 live region
				<div role="status" className="flex flex-col gap-1 text-sm text-muted-foreground">
					<p>{t("loading")}</p>
					{state.retrying === true && <p>{t("retrying")}</p>}
				</div>
			) : (
				<>
					<div className="flex flex-col gap-1 text-sm text-muted-foreground">
						<p>
							{t("updatedAt", {
								time: new Intl.DateTimeFormat(locale, {
									hour: "2-digit",
									minute: "2-digit",
									second: "2-digit",
									hourCycle: "h23",
								}).format(state.updatedAt),
							})}
						</p>
						{state.status === "retrying" && <p role="status">{t("retrying")}</p>}
					</div>
					<LiveBoardDisplay board={state.board} retrying={state.status === "retrying"} />
					<BoardContent board={state.board} />
					<HostOwnLink />
				</>
			)}
		</div>
	);
}
