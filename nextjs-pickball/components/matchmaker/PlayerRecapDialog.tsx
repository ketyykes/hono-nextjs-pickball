"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { computePlayerRecap } from "@/lib/matchmaker/player-recap";
import { buildPlayerRecapScene } from "@/lib/matchmaker/player-recap-scene";
import type { PlayerRecapText } from "@/lib/matchmaker/player-recap-scene";
import type { PlayerStat } from "@/lib/matchmaker/player-stats";
import { renderPlayerRecapPng } from "@/lib/matchmaker/recap-canvas";
import { recapFileName } from "@/lib/matchmaker/session-recap";
import type { RecapPlayer } from "@/lib/matchmaker/session-recap";
import { RecapImagePreview } from "./RecapImagePreview";
import type { RecapImageSource } from "./RecapImagePreview";
import { createRecapText } from "./recap-text";

interface PlayerRecapDialogProps {
	/** 統計表目前區間的紀錄 */
	entries: readonly MatchHistoryEntry[];
	/** 同一區間的統計；選單的順序與姓名取自這裡，才會與表格一致 */
	stats: readonly PlayerStat[];
}

/** 統計頁的個人戰績圖入口；區間內沒有人上場時不顯示。 */
export function PlayerRecapDialog({ entries, stats }: PlayerRecapDialogProps) {
	const t = useTranslations("matchmakerStats.playerRecap");
	const tRecap = useTranslations("matchmakerHistory.recap");
	const players = stats.filter((stat) => stat.gamesPlayed > 0);
	if (players.length === 0) return null;
	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button variant="outline" className="self-start max-md:min-h-11">
					{t("trigger")}
				</Button>
			</DialogTrigger>
			<DialogContent className="flex max-h-[90dvh] flex-col">
				<DialogHeader>
					<DialogTitle>{t("title")}</DialogTitle>
					<DialogDescription>{tRecap("description")}</DialogDescription>
				</DialogHeader>
				<PlayerRecapForm entries={entries} players={players} />
			</DialogContent>
		</Dialog>
	);
}

// 視窗關閉即卸載，重新開啟時要重新選擇球員
function PlayerRecapForm({ entries, players }: { entries: readonly MatchHistoryEntry[]; players: readonly RecapPlayer[] }) {
	const t = useTranslations("matchmakerStats.playerRecap");
	const selectId = useId();
	const [playerId, setPlayerId] = useState("");
	const player = players.find(({ id }) => id === playerId);
	return (
		<>
			<div className="flex flex-col gap-1.5">
				<Label htmlFor={selectId}>{t("playerLabel")}</Label>
				<select
					id={selectId}
					value={playerId}
					onChange={(event) => setPlayerId(event.target.value)}
					className="h-11 w-full min-w-0 rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring md:text-sm"
				>
					<option value="" disabled>
						{t("playerPlaceholder")}
					</option>
					{players.map(({ id, name }) => (
						<option key={id} value={id}>
							{name}
						</option>
					))}
				</select>
			</div>
			{player && <PlayerRecapPreview key={player.id} entries={entries} player={player} />}
		</>
	);
}

function PlayerRecapPreview({ entries, player }: { entries: readonly MatchHistoryEntry[]; player: RecapPlayer }) {
	const t = useTranslations("matchmakerStats.playerRecap");
	const tRecap = useTranslations("matchmakerHistory.recap");
	const locale = useLocale();
	const [source] = useState((): RecapImageSource => {
		const recap = computePlayerRecap(entries, { id: player.id, name: player.name });
		const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "long" });
		const text: PlayerRecapText = {
			...createRecapText(tRecap, locale),
			title: t("title"),
			matchesLabel: t("matchesLabel"),
			winsLabel: t("winsLabel"),
			pointsLabel: t("pointsLabel"),
			closestWin: t("closestWin"),
			topPartner: t("topPartner"),
			dateRange: (first, latest) => dateFormat.formatRange(new Date(first), new Date(latest)),
		};
		return {
			render: (hideNames) => renderPlayerRecapPng(recap, text, hideNames),
			fileName: recapFileName(recap.latestPlayedAt),
			alt: t("previewAlt", { matches: recap.matchCount, wins: recap.winCount, points: recap.pointCount }),
			size: buildPlayerRecapScene(recap, { text, hideNames: false, measure: () => 0 }),
		};
	});
	return <RecapImagePreview source={source} hiddenNotice={t("hiddenNotice")} />;
}
