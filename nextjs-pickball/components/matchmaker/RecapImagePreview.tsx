"use client";

import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { buildSaveVideoDeps } from "@/components/scoreboard/recording/build-save-video-deps";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { saveVideo } from "@/lib/scoreboard/recording/save-video";

type RecapImage = { status: "failed" } | { status: "ready"; file: File; url: string };

/** 一次產圖的結果，連同它對應的來源與選項；與目前的不符就視為還在產圖 */
interface DrawnImage {
	readonly source: RecapImageSource;
	readonly hideNames: boolean;
	readonly image: RecapImage;
}

/** 一張可產生的戰報圖片。物件本身改變即重新產圖，呼叫端須保持參照穩定。 */
export interface RecapImageSource {
	render(hideNames: boolean): Promise<Blob>;
	readonly fileName: string;
	/** 預覽圖的替代文字；不含姓名，隱藏姓名時才不必更換 */
	readonly alt: string;
	/** 圖片的寬高；只由項目數量決定，與文字寬度、是否隱藏姓名無關 */
	readonly size: { readonly width: number; readonly height: number };
}

interface RecapImagePreviewProps {
	source: RecapImageSource;
	/** 勾選隱藏姓名後的說明 */
	hiddenNotice: string;
}

// 今日戰報與個人戰績共用：產圖、隱藏姓名、分享與下載。
// 視窗關閉即卸載，重新開啟時選項與圖片都從頭開始。更換 source 不需要重新掛載：
// 隱藏姓名的選擇與「分享進行中」都要保留，否則會分享到有姓名的圖片，或重複呼叫系統分享。
export function RecapImagePreview({ source, hiddenNotice }: RecapImagePreviewProps) {
	const t = useTranslations("matchmakerHistory.recap");
	const hideNamesId = useId();
	const noticeId = useId();
	const [hideNames, setHideNames] = useState(false);
	const [drawn, setDrawn] = useState<DrawnImage | null>(null);
	const [saving, setSaving] = useState(false);

	// 圖片在按下分享前就準備好：iPhone 要求在點擊當下呼叫系統分享，點擊後才產圖會被拒絕
	useEffect(() => {
		let active = true;
		let url: string | null = null;
		const finish = (image: RecapImage) => setDrawn({ source, hideNames, image });
		source.render(hideNames).then(
			(blob) => {
				if (!active) return;
				url = URL.createObjectURL(blob);
				const file = new File([blob], source.fileName, { type: "image/png" });
				finish({ status: "ready", file, url });
			},
			() => {
				if (active) finish({ status: "failed" });
			},
		);
		return () => {
			active = false;
			if (url !== null) URL.revokeObjectURL(url);
		};
	}, [source, hideNames]);

	// 換了來源或選項就立刻收起舊圖，避免重畫期間分享到舊圖
	const image = drawn !== null && drawn.source === source && drawn.hideNames === hideNames ? drawn.image : null;

	function save(file: File) {
		// 分享進行中再按一次會讓 navigator.share 丟 InvalidStateError，接著被當成失敗而下載
		if (saving) return;
		setSaving(true);
		void saveVideo(file, buildSaveVideoDeps()).finally(() => setSaving(false));
	}

	let statusMessage = "";
	if (image === null) statusMessage = t("drawing");
	if (image?.status === "ready") statusMessage = t("ready");

	return (
		<>
			<div className="-m-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-1">
				<div className="flex items-center gap-2">
					<input
						id={hideNamesId}
						type="checkbox"
						checked={hideNames}
						disabled={saving}
						onChange={(event) => setHideNames(event.target.checked)}
						aria-describedby={noticeId}
						className="size-4 shrink-0 accent-primary"
					/>
					<Label htmlFor={hideNamesId} className="max-md:min-h-11">
						{t("hideNames")}
					</Label>
				</div>
				<p id={noticeId} className="text-sm text-muted-foreground">
					{hideNames ? hiddenNotice : t("namesNotice")}
				</p>
				<p role="status" className="min-h-5 text-sm text-muted-foreground">
					{statusMessage}
				</p>
				{/* 三種狀態共用同一個框並預留圖片高度：重新產圖時視窗才不會縮起，讓勾選欄移位 */}
				<div
					data-testid="recap-preview"
					className="w-full shrink-0 overflow-hidden rounded-md border"
					style={{ aspectRatio: `${source.size.width} / ${source.size.height}` }}
				>
					{image?.status === "failed" && (
						<p role="alert" className="p-4 text-sm text-destructive">
							{t("failed")}
						</p>
					)}
					{image?.status === "ready" && (
						// eslint-disable-next-line @next/next/no-img-element -- 瀏覽器內產生的 blob 圖片，不經圖片最佳化服務
						<img
							src={image.url}
							alt={source.alt}
							className="h-auto w-full"
						/>
					)}
				</div>
			</div>
			<DialogFooter>
				<Button
					className="aria-disabled:cursor-default aria-disabled:bg-primary/50 max-md:min-h-11"
					disabled={image?.status !== "ready"}
					// 不用 disabled：分享選單開啟期間按鈕會失去焦點。重複點擊由 save 擋下。
					aria-disabled={saving}
					onClick={() => {
						if (image?.status === "ready") save(image.file);
					}}
				>
					{t("save")}
				</Button>
			</DialogFooter>
		</>
	);
}
