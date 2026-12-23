"use client";

import { useEffect, useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import { buildSaveVideoDeps } from "@/components/scoreboard/recording/build-save-video-deps";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { renderRecapPng } from "@/lib/matchmaker/recap-canvas";
import { computeSessionRecap, recapFileName } from "@/lib/matchmaker/session-recap";
import { saveVideo } from "@/lib/scoreboard/recording/save-video";
import { createRecapText } from "./recap-text";

type RecapImage =
	| { status: "drawing" }
	| { status: "failed" }
	| { status: "ready"; file: File; url: string };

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
				<RecapPreview entries={entries} />
			</DialogContent>
		</Dialog>
	);
}

// 視窗關閉即卸載，重新開啟時選項與圖片都從頭開始。
function RecapPreview({ entries }: SessionRecapProps) {
	const t = useTranslations("matchmakerHistory.recap");
	const locale = useLocale();
	const hideNamesId = useId();
	const noticeId = useId();
	// 統計與文字在開啟時取一次，之後只有隱藏姓名會觸發重畫
	const [source] = useState(() => ({
		recap: computeSessionRecap(entries),
		text: createRecapText(t, locale),
	}));
	const [hideNames, setHideNames] = useState(false);
	const [image, setImage] = useState<RecapImage>({ status: "drawing" });
	const [saving, setSaving] = useState(false);

	// 圖片在按下分享前就準備好：iPhone 要求在點擊當下呼叫系統分享，點擊後才產圖會被拒絕
	useEffect(() => {
		let active = true;
		let url: string | null = null;
		renderRecapPng(source.recap, source.text, hideNames).then(
			(blob) => {
				if (!active) return;
				url = URL.createObjectURL(blob);
				const file = new File([blob], recapFileName(source.recap.latestPlayedAt), { type: "image/png" });
				setImage({ status: "ready", file, url });
			},
			() => {
				if (active) setImage({ status: "failed" });
			},
		);
		return () => {
			active = false;
			if (url !== null) URL.revokeObjectURL(url);
		};
	}, [source, hideNames]);

	function changeHideNames(next: boolean) {
		// 先收起舊圖，避免重畫期間分享到仍有姓名的圖片
		setImage({ status: "drawing" });
		setHideNames(next);
	}

	function save(file: File) {
		// 分享進行中再按一次會讓 navigator.share 丟 InvalidStateError，接著被當成失敗而下載
		if (saving) return;
		setSaving(true);
		void saveVideo(file, buildSaveVideoDeps()).finally(() => setSaving(false));
	}

	return (
		<>
			<div className="-m-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-1">
				<div className="flex items-center gap-2 max-md:min-h-11">
					<input
						id={hideNamesId}
						type="checkbox"
						checked={hideNames}
						disabled={saving}
						onChange={(event) => changeHideNames(event.target.checked)}
						aria-describedby={noticeId}
						className="size-4 shrink-0 accent-primary"
					/>
					<Label htmlFor={hideNamesId}>{t("hideNames")}</Label>
				</div>
				<p id={noticeId} className="text-sm text-muted-foreground">
					{hideNames ? t("hiddenNotice") : t("namesNotice")}
				</p>
				{image.status === "drawing" && (
					<p role="status" className="text-sm text-muted-foreground">
						{t("drawing")}
					</p>
				)}
				{image.status === "failed" && (
					<p role="alert" className="text-sm text-destructive">
						{t("failed")}
					</p>
				)}
				{image.status === "ready" && (
					// eslint-disable-next-line @next/next/no-img-element -- 瀏覽器內產生的 blob 圖片，不經圖片最佳化服務
					<img
						src={image.url}
						alt={t("previewAlt", {
							matches: source.recap.matchCount,
							players: source.recap.playerCount,
							points: source.recap.pointCount,
						})}
						className="h-auto w-full rounded-md border"
					/>
				)}
			</div>
			<DialogFooter>
				<Button
					className="aria-disabled:cursor-default aria-disabled:bg-primary/50 max-md:min-h-11"
					disabled={image.status !== "ready"}
					// 不用 disabled：分享選單開啟期間按鈕會失去焦點。重複點擊由 save 擋下。
					aria-disabled={saving}
					onClick={() => {
						if (image.status === "ready") save(image.file);
					}}
				>
					{t("save")}
				</Button>
			</DialogFooter>
		</>
	);
}
