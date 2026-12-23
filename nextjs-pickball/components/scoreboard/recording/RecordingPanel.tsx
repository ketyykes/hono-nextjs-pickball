"use client";

import { useEffect, useId, useReducer, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Maximize2, Minus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useDraggablePosition } from "@/hooks/useDraggablePosition";
import { nextRadioIndex } from "@/lib/scoreboard/radio-navigation";
import {
	RECORDING_QUALITIES,
	type RecordingQuality,
} from "@/lib/scoreboard/recording/quality";
import { saveVideo, type SaveVideoDeps } from "@/lib/scoreboard/recording/save-video";
import {
	isOverlayOn,
	type RecordingErrorKind,
	type RecordingResult,
	type RecordingSession,
	type RecordingSnapshot,
	type RecordingStopReason,
} from "@/lib/scoreboard/recording/session-store";
import { RECORDING_SUPPORT_MESSAGE_KEYS } from "@/lib/scoreboard/recording/support";
import { cn } from "@/lib/utils";
import { downloadBlob } from "./downloadBlob";

/** 懸浮框會呼叫的動作；整個 RecordingSession 可直接傳入，測試則只需提供這幾個 */
export type RecordingPanelActions = Pick<
	RecordingSession,
	| "stop"
	| "markVideoSaved"
	| "discard"
	| "finishResult"
	| "setQuality"
	| "setCollapsed"
	| "retry"
	| "closeCamera"
	| "setOverlayEnabled"
	| "getElapsedMs"
>;

interface RecordingPanelProps {
	snapshot: RecordingSnapshot;
	actions: RecordingPanelActions;
	/** 以最新計分狀態產生第一則字幕並開始錄影 */
	onStart: () => void;
	/** 相機已開啟卻無法保持螢幕常亮 */
	wakeLockUnavailable?: boolean;
}

// 預設版位：「贏這球 +」按鈕落在各自面板的水平中線。橫向時兩顆在左右半場中央，
// 懸浮框貼右下角就不會相交；直向時兩顆按鈕佔住中央整條欄位、兩側放不下，
// 只有 navbar 與上面那顆按鈕之間的空檔夠高（專注模式約 250px），所以改成貼上緣的
// 近全寬精簡版面（影片在左、控制在右，見下方 portrait: 樣式）。
// 「影片顯示比分」開關與畫質群組放在同一列：直向的右欄高度已貼近上限，再多一整列會遮住贏球鈕。
// 橫向可用寬只有 190px，三顆按鈕要用 px-2 才放得進同一列；一旦換行，懸浮框變高就會
// 遮住贏球鈕或把標題列推出畫面。容器的 flex-wrap 只是字型異常放大時的退路。
// z-30 低於 ActionBar 浮動膠囊（z-40）與所有 portal 對話框（z-[130]）
const DEFAULT_PLACEMENT = "right-2 bottom-24 portrait:top-16 portrait:right-auto portrait:left-2 portrait:bottom-auto";

// 直向的提示整列排在最後（order-last），縮小字級與行距以壓低高度
const PORTRAIT_HINT_CLASS =
	"text-xs text-muted-foreground portrait:order-last portrait:col-span-2 portrait:text-[11px] portrait:leading-[14px]";

const ELAPSED_REFRESH_MS = 1000;
const BYTES_PER_MB = 1_000_000;

// 停止原因與相機錯誤只對應翻譯 key，文字由元件依語系翻譯
const STOP_REASON_KEYS = {
	limit: "limit",
	interrupted: "interrupted",
	"left-page": "leftPage",
} as const satisfies Record<Exclude<RecordingStopReason, "manual">, string>;

const CAMERA_ERROR_KEYS = {
	"permission-denied": "permissionDenied",
	"not-found": "notFound",
	unknown: "unknown",
} as const satisfies Record<RecordingErrorKind, string>;

function formatClock(ms: number): string {
	const totalSeconds = Math.max(0, Math.floor(ms / 1000));
	const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
	const seconds = String(totalSeconds % 60).padStart(2, "0");
	return `${minutes}:${seconds}`;
}

// 分享與下載都在這裡組好，且只在使用者點擊的同一個呼叫堆疊內使用：
// iPhone 的 navigator.share 必須在使用者手勢內直接呼叫
function buildSaveVideoDeps(): SaveVideoDeps {
	const deps: SaveVideoDeps = {
		download: (file, fileName) => downloadBlob(file, fileName),
	};
	if (typeof navigator.canShare === "function") {
		deps.canShare = (data) => navigator.canShare(data);
	}
	if (typeof navigator.share === "function") {
		deps.share = (data) => navigator.share(data);
	}
	return deps;
}

export function RecordingPanel({
	snapshot,
	actions,
	onStart,
	wakeLockUnavailable = false,
}: RecordingPanelProps) {
	const { phase, quality, actual, collapsed, result, stream, outputStream } = snapshot;
	const t = useTranslations("recording");
	const boxRef = useRef<HTMLElement | null>(null);
	const videoRef = useRef<HTMLVideoElement | null>(null);
	const radioRefs = useRef<(HTMLButtonElement | null)[]>([]);
	const [discardOpen, setDiscardOpen] = useState(false);
	const [saving, setSaving] = useState(false);
	const { position, dragHandlers } = useDraggablePosition({ boxRef });

	const isLive = phase === "recording" || phase === "stopping";
	const overlayHintId = useId();
	// 無法合成時偏好仍保留，但畫面要顯示為關閉，與實際錄下的內容一致
	const overlayOn = isOverlayOn(snapshot);
	const showsVideo = stream !== null && (phase === "preview" || isLive);
	const canCollapse = phase === "preview" || isLive;
	const canClose =
		phase === "unsupported" ||
		phase === "opening" ||
		phase === "preview" ||
		phase === "error" ||
		(phase === "result" && result?.videoSaved === true);

	// 經過時間由工作階段計算，這裡只負責每秒重畫
	const [, refreshElapsed] = useReducer((count: number) => count + 1, 0);
	useEffect(() => {
		if (!isLive) return;
		const timer = window.setInterval(refreshElapsed, ELAPSED_REFRESH_MS);
		return () => {
			window.clearInterval(timer);
		};
	}, [isLive]);
	const elapsedMs = isLive ? Math.min(actions.getElapsedMs(), snapshot.limitMs) : 0;

	useEffect(() => {
		const video = videoRef.current;
		if (!video) return;
		video.srcObject = outputStream;
		return () => {
			// 串流換掉或面板卸載時放掉參照，相機軌道停止後 video 不再持有已結束的串流
			video.srcObject = null;
		};
	}, [outputStream, showsVideo]);

	const selectQuality = (next: RecordingQuality): void => {
		void actions.setQuality(next);
	};

	// WAI-ARIA APG radio group：方向鍵移動即選取，與設定列的目標分數群組相同
	const handleQualityKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
		if (isLive) return;
		const nextIndex = nextRadioIndex(
			RECORDING_QUALITIES.indexOf(quality),
			RECORDING_QUALITIES.length,
			event.key,
		);
		if (nextIndex === null) return;
		event.preventDefault();
		selectQuality(RECORDING_QUALITIES[nextIndex]);
		radioRefs.current[nextIndex]?.focus();
	};

	const saveResultVideo = (finished: RecordingResult): void => {
		const file = new File([finished.blob], `${finished.baseName}.${finished.extension}`, {
			type: finished.mimeType,
		});
		// 前面不可有 await：要讓分享在這次點擊的使用者手勢內發生
		// 分享進行中再按一次會讓 navigator.share 丟 InvalidStateError，所以暫時停用按鈕
		setSaving(true);
		void saveVideo(file, buildSaveVideoDeps())
			.then((outcome) => {
				if (outcome === "saved") actions.markVideoSaved();
			})
			.finally(() => setSaving(false));
	};

	const downloadCaptions = (finished: RecordingResult): void => {
		downloadBlob(
			new Blob([finished.srt], { type: "application/x-subrip;charset=utf-8" }),
			`${finished.baseName}.srt`,
		);
	};

	const downgraded = quality === "1080p" && snapshot.tier === "720p";

	return (
		<section
			ref={boxRef}
			aria-label={t("panel.region")}
			{...dragHandlers}
			style={position ? { left: position.x, top: position.y } : undefined}
			className={cn(
				"fixed z-30 flex w-52 touch-none flex-col gap-2 rounded-lg border border-border bg-background p-2 text-sm shadow-lg select-none portrait:w-[calc(100vw-1rem)] portrait:max-w-sm portrait:gap-1 portrait:p-1.5",
				position === null && DEFAULT_PLACEMENT,
			)}
		>
			{(isLive || canCollapse || canClose) && (
				<div className="flex min-h-8 items-center justify-between gap-1 portrait:min-h-7">
					{isLive ? (
						<p className="flex items-center gap-1.5 font-medium">
							<span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-red-500" />
							{t("panel.timer", {
								elapsed: formatClock(elapsedMs),
								limit: formatClock(snapshot.limitMs),
							})}
						</p>
					) : (
						<span />
					)}
					<div className="flex items-center gap-1">
						{canCollapse && (
							<Button
								variant="ghost"
								size="icon-sm"
								className="portrait:size-6"
								aria-label={collapsed ? t("panel.expand") : t("panel.collapse")}
								aria-expanded={!collapsed}
								onClick={() => actions.setCollapsed(!collapsed)}
							>
								{collapsed ? <Maximize2 className="size-4" /> : <Minus className="size-4" />}
							</Button>
						)}
						{canClose && (
							<Button
								variant="ghost"
								size="icon-sm"
								className="portrait:size-6"
								aria-label={t("panel.closeCamera")}
								onClick={() => actions.closeCamera()}
							>
								<X className="size-4" />
							</Button>
						)}
					</div>
				</div>
			)}

			{isLive && snapshot.warned && (
				<p className="text-xs font-medium text-destructive">{t("panel.limitWarning")}</p>
			)}

			{phase === "unsupported" && snapshot.support !== null && snapshot.support !== "supported" && (
				<p>{t(`support.${RECORDING_SUPPORT_MESSAGE_KEYS[snapshot.support]}`)}</p>
			)}

			{phase === "error" && (
				<>
					<p>{t(`cameraError.${CAMERA_ERROR_KEYS[snapshot.errorKind ?? "unknown"]}`)}</p>
					<Button size="sm" onClick={() => void actions.retry()}>
						{t("panel.retry")}
					</Button>
				</>
			)}

			{(phase === "preview" || phase === "opening" || isLive) && (
				// 橫向：display: contents，子項直接排進懸浮框的直向堆疊。
				// 直向：影片在左、畫質與開始／停止鈕在右，提示文字整列排在最下面，
				// 把高度壓到能放進兩顆贏球鈕之間的空檔（直向時兩顆贏球鈕佔住中央整條欄位）
				<div
					className={cn(
						"contents",
						collapsed
							? "portrait:flex portrait:flex-col"
							: "portrait:grid portrait:grid-cols-[9rem_1fr] portrait:gap-x-2 portrait:gap-y-1",
					)}
				>
					{showsVideo && (
						<video
							ref={videoRef}
							autoPlay
							playsInline
							muted
							className={cn(
								"h-24 w-full rounded-md bg-black object-cover portrait:col-start-1 portrait:row-span-3 portrait:row-start-1 portrait:h-20",
								collapsed && "hidden",
							)}
						/>
					)}
					{phase === "opening" && (
						<div className="h-24 w-full rounded-md bg-muted portrait:col-start-1 portrait:row-span-3 portrait:row-start-1 portrait:h-20" />
					)}

					{!collapsed && (
						<>
							{actual && (
								<p className="text-xs text-muted-foreground portrait:col-start-2 portrait:leading-tight">{t("quality.actual", { width: actual.width, height: actual.height })}</p>
							)}
							{downgraded && actual && (
								<p className="text-xs text-muted-foreground portrait:col-start-2 portrait:leading-tight">{t("quality.fallback", { width: actual.width, height: actual.height })}</p>
							)}
							<div className="flex flex-wrap items-center gap-1 self-start portrait:col-start-2">
								<div
									role="radiogroup"
									aria-label={t("quality.label")}
									className="flex items-center gap-1 rounded-md border border-input p-1 portrait:p-0.5"
									onKeyDown={handleQualityKeyDown}
								>
									{RECORDING_QUALITIES.map((option, index) => (
										<Button
											key={option}
											ref={(element) => {
												radioRefs.current[index] = element;
											}}
											type="button"
											role="radio"
											aria-checked={quality === option}
											tabIndex={quality === option ? 0 : -1}
											disabled={isLive}
											variant={quality === option ? "default" : "ghost"}
											size="sm"
											className="px-2 portrait:h-7"
											onClick={() => selectQuality(option)}
										>
											{option}
										</Button>
									))}
								</div>
								<Button
									type="button"
									role="switch"
									aria-checked={overlayOn}
									aria-label={t("overlay.toggleLabel")}
									disabled={isLive || !snapshot.overlayAvailable}
									aria-describedby={snapshot.overlayAvailable ? undefined : overlayHintId}
									variant={overlayOn ? "default" : "outline"}
									size="sm"
									className="px-2 portrait:h-7"
									onClick={() => actions.setOverlayEnabled(!overlayOn)}
								>
									{t("overlay.toggle")}
								</Button>
							</div>
							{quality === "1080p" && (
								<p className={PORTRAIT_HINT_CLASS}>
									{t("quality.hint1080p")}
								</p>
							)}
							{!snapshot.overlayAvailable && (
								<p id={overlayHintId} className={PORTRAIT_HINT_CLASS}>
									{t("overlay.unavailable")}
								</p>
							)}
							{wakeLockUnavailable && (
								<p className={PORTRAIT_HINT_CLASS}>{t("hints.wakeLockUnavailable")}</p>
							)}
							{phase === "preview" && (
								<p className={PORTRAIT_HINT_CLASS}>
									{t("hints.stayInApp")}
								</p>
							)}
						</>
					)}

					{phase === "preview" && !collapsed && (
						<Button size="sm" className="portrait:col-start-2 portrait:h-7" onClick={onStart}>
							{t("panel.start")}
						</Button>
					)}

					{isLive && (
						<Button
							size="sm"
							variant="destructive"
							className="portrait:col-start-2 portrait:h-7"
							disabled={phase === "stopping"}
							onClick={() => void actions.stop("manual")}
						>
							{t("panel.stop")}
						</Button>
					)}
				</div>
			)}

			{phase === "result" && result && (
				<>
					{result.stopReason !== "manual" && <p>{t(`stopReason.${STOP_REASON_KEYS[result.stopReason]}`)}</p>}
					<p>
						{t("result.summary", {
							duration: formatClock(result.durationMs),
							sizeMb: Math.round(result.sizeBytes / BYTES_PER_MB),
						})}
					</p>
					{result.actual && (
						<p className="text-xs text-muted-foreground">{t("quality.actual", { width: result.actual.width, height: result.actual.height })}</p>
					)}
					<Button size="sm" disabled={saving} onClick={() => saveResultVideo(result)}>
						{t("result.saveVideo")}
					</Button>
					<Button size="sm" variant="outline" onClick={() => downloadCaptions(result)}>
						{t("result.downloadSrt")}
					</Button>
					{result.videoSaved ? (
						<>
							<p className="font-medium">{t("result.saved")}</p>
							<Button size="sm" onClick={() => void actions.finishResult()}>
								{t("result.done")}
							</Button>
						</>
					) : (
						<p className="text-xs text-muted-foreground">
							{t("result.saveFirst")}
						</p>
					)}
					<Button size="sm" variant="outline" onClick={() => setDiscardOpen(true)}>
						{t("result.discard")}
					</Button>
					<AlertDialog open={discardOpen} onOpenChange={setDiscardOpen}>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>{t("discardDialog.title")}</AlertDialogTitle>
								<AlertDialogDescription>{t("discardDialog.description")}</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel>{t("discardDialog.cancel")}</AlertDialogCancel>
								<AlertDialogAction onClick={() => void actions.discard()}>
									{t("discardDialog.confirm")}
								</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
				</>
			)}
		</section>
	);
}
