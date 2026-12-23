"use client";

import { useReducer } from "react";
import { useTranslations } from "next-intl";
import { createInitialState, scoreboardReducer } from "@pickball/core/scoreboard/reducer";
import type { ServeSide, Team } from "@pickball/core/scoreboard/types";
import { Button } from "@/components/ui/button";
import {
	describeLastRally,
	getRotationView,
	TEAM_LABELS,
	type PlayerLabel,
	type RotationNote,
} from "@/lib/guide/serve-rotation";

// A 隊在下半場、B 隊在上半場；左右以面向球網為準，所以 B 隊的右側在畫面左邊（與 CourtDiagram 一致）
const SPOTS: Record<Team, Record<ServeSide, { x: number; y: number }>> = {
	us: { right: { x: 230, y: 236 }, left: { x: 90, y: 236 } },
	them: { right: { x: 90, y: 64 }, left: { x: 230, y: 64 } },
};
const SERVICE_COURT_TOP: Record<Team, number> = { us: 194, them: 10 };
const ROLE_LABEL_OFFSET: Record<Team, number> = { us: 44, them: -34 };

// 順序固定，球員互換位置時 React 才會移動同一個元素，過場動畫才成立
const PLAYERS: ReadonlyArray<{ team: Team; player: PlayerLabel }> = [
	{ team: "us", player: "A1" },
	{ team: "us", player: "A2" },
	{ team: "them", player: "B1" },
	{ team: "them", player: "B2" },
];

const TEAMS = ["us", "them"] as const satisfies readonly Team[];

const BUTTON_CLASS = "h-11 px-2 leading-tight whitespace-normal aria-disabled:cursor-default aria-disabled:opacity-50";

export function ServeRotationDemo() {
	const t = useTranslations("home.rotation");
	const [state, dispatch] = useReducer(scoreboardReducer, undefined, () => createInitialState());
	const { positions, serve, scoreCall } = getRotationView(state);
	const isFinished = serve === null;
	const isAtStart = state.history.length === 0;
	const receivingTeam: Team = state.servingTeam === "us" ? "them" : "us";

	function noteText(note: RotationNote): string {
		switch (note.kind) {
			case "start":
				return t("start");
			case "point":
				return t("point", { team: note.team, server: note.server });
			case "secondServer":
				return t("secondServer", { team: note.team, server: note.server, side: note.side });
			case "sideOut":
				return t("sideOut", { from: note.from, to: note.to, server: note.server });
			case "finished":
				return t("finished", { team: note.team });
		}
	}

	const placement = t("courtLabel", {
		aRight: positions.us.right,
		aLeft: positions.us.left,
		bRight: positions.them.right,
		bLeft: positions.them.left,
	});
	const courtLabel =
		serve === null
			? placement
			: `${placement} ${t("serveLabel", { server: serve.server, receiver: serve.receiver })}`;

	return (
		<div
			role="group"
			aria-labelledby="serve-rotation-title"
			data-print="hide"
			className="flex flex-col gap-4 rounded-2xl border bg-card p-3 leading-relaxed sm:p-6"
		>
			<div>
				<p id="serve-rotation-title" className="font-bold text-foreground">
					{t("title")}
				</p>
				<p className="text-sm">{t("intro")}</p>
			</div>

			<div role="status" className="text-center">
				<p className="text-sm">{isFinished ? t("finalCaption") : t("scoreCaption")}</p>
				<p className="font-outfit text-4xl leading-tight font-bold tabular-nums text-foreground">
					{scoreCall}
				</p>
				{/* 固定高度，說明長短不一時下方的球場與按鈕才不會跳動 */}
				<p className="mt-1 min-h-24 text-sm leading-6 sm:min-h-12">{noteText(describeLastRally(state))}</p>
			</div>

			<svg
				viewBox="0 0 320 300"
				xmlns="http://www.w3.org/2000/svg"
				className="mx-auto h-auto w-full max-w-[420px] rounded-xl bg-emerald-700"
				role="img"
				aria-label={courtLabel}
			>
				{/* 接發球員所在的發球區：發球要落在這裡 */}
				{serve !== null && (
					<rect
						data-part="target"
						x={SPOTS[receivingTeam][serve.side].x - 70}
						y={SERVICE_COURT_TOP[receivingTeam]}
						width="140"
						height="96"
						className="fill-emerald-900"
					/>
				)}
				{/* 外框、兩條廚房線與兩段中線；示意圖，長寬不按比例 */}
				<path
					d="M20 10H300V290H20ZM20 106H300M20 194H300M160 10V106M160 194V290"
					fill="none"
					stroke="white"
					strokeWidth="2"
				/>
				{/* 球網 */}
				<line x1="20" y1="150" x2="300" y2="150" stroke="white" strokeWidth="4" strokeDasharray="8 4" />
				{PLAYERS.map(({ team, player }) => {
					const spot = SPOTS[team][positions[team].right === player ? "right" : "left"];
					const isServer = serve?.server === player;
					const isReceiver = serve?.receiver === player;
					return (
						<g
							key={player}
							data-player={player}
							className="transition-transform duration-300 motion-reduce:transition-none"
							style={{ transform: `translate(${spot.x}px, ${spot.y}px)` }}
						>
							{isServer && <circle r="26" fill="none" strokeWidth="4" className="stroke-lime-300" />}
							<circle r="20" stroke="white" strokeWidth="2" className={team === "us" ? "fill-white" : "fill-slate-900"} />
							<text
								y="6"
								textAnchor="middle"
								fontSize="18"
								fontWeight="700"
								className={team === "us" ? "fill-slate-900" : "fill-white"}
							>
								{player}
							</text>
							{(isServer || isReceiver) && (
								<text
									y={ROLE_LABEL_OFFSET[team]}
									textAnchor="middle"
									fontSize="18"
									fontWeight="700"
									className="fill-white"
								>
									{isServer ? t("serving") : t("receiving")}
								</text>
							)}
						</g>
					);
				})}
			</svg>

			{/* 不能按時用 aria-disabled 而不是 disabled，鍵盤焦點才不會掉到 body；多按由核心 reducer 忽略 */}
			<div className="grid grid-cols-2 gap-2">
				{TEAMS.map((team) => (
					<Button
						key={team}
						variant={team === "us" ? "outline" : "default"}
						aria-disabled={isFinished}
						className={BUTTON_CLASS}
						onClick={() => dispatch({ type: "RALLY_WON", winner: team })}
					>
						{t("teamWins", { team: TEAM_LABELS[team] })}
					</Button>
				))}
				<Button variant="secondary" aria-disabled={isAtStart} className={BUTTON_CLASS} onClick={() => dispatch({ type: "UNDO" })}>
					{t("undo")}
				</Button>
				<Button variant="secondary" aria-disabled={isAtStart} className={BUTTON_CLASS} onClick={() => dispatch({ type: "RESET" })}>
					{t("reset")}
				</Button>
			</div>
		</div>
	);
}
