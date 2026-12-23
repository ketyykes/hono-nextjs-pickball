"use client";

import { useState } from "react";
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
import { renderRecapPng } from "@/lib/matchmaker/recap-canvas";
import { buildRecapScene } from "@/lib/matchmaker/recap-scene";
import { computeSessionRecap, recapFileName } from "@/lib/matchmaker/session-recap";
import { RecapImagePreview } from "./RecapImagePreview";
import type { RecapImageSource } from "./RecapImagePreview";
import { createRecapText } from "./recap-text";

interface SessionRecapProps {
	/** 目前畫面上的今日紀錄；至少一筆 */
	entries: readonly MatchHistoryEntry[];
}

export function SessionRecapDialog({ entries }: SessionRecapProps) {
	const t = useTranslations("matchmakerHistory.recap");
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
					<DialogDescription>{t("description")}</DialogDescription>
				</DialogHeader>
				<SessionRecapPreview entries={entries} />
			</DialogContent>
		</Dialog>
	);
}

function SessionRecapPreview({ entries }: SessionRecapProps) {
	const t = useTranslations("matchmakerHistory.recap");
	const locale = useLocale();
	// 統計與文字在開啟時取一次，之後只有隱藏姓名會觸發重畫
	const [source] = useState((): RecapImageSource => {
		const recap = computeSessionRecap(entries);
		const text = createRecapText(t, locale);
		return {
			render: (hideNames) => renderRecapPng(recap, text, hideNames),
			fileName: recapFileName(recap.latestPlayedAt),
			alt: t("previewAlt", { matches: recap.matchCount, players: recap.playerCount, points: recap.pointCount }),
			size: buildRecapScene(recap, { text, hideNames: false, measure: () => 0 }),
		};
	});
	return <RecapImagePreview source={source} hiddenNotice={t("hiddenNotice")} />;
}
