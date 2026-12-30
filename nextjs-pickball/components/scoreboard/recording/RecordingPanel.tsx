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
import {
	isVideoLost,
	saveVideo,
	type SaveVideoResult,
} from "@/lib/scoreboard/recording/save-video";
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
import { buildSaveVideoDeps, canShareFile, downloadVideoFile } from "./build-save-video-deps";
import { downloadBlob } from "./downloadBlob";

/** 懸浮框會呼叫的動作；整個 RecordingSession 可直接傳入，測試則只需提供這幾個 */
export type RecordingPanelActions = Pick<
	RecordingSession,
	| "stop"
	| "reportSave"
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

// 橫向時懸浮框的底緣固定，內容變多會往上長到導覽列底下，所以存檔畫面的按鈕兩兩並排；
// 放不下時（英文、窄螢幕）才換行
const RESULT_BUTTON_ROW_CLASS = "flex flex-wrap gap-2 portrait:gap-1";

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

/**
 * 存檔畫面的說明。
 * @param shareable 瀏覽器能分享影片檔；不能時「存影片」就是下載，維持原本的說明
 */
function resultMessageKey(result: RecordingResult, shareable: boolean) {
	// 遺失要最先判斷：下載後才被清掉的影片不可說成已存檔
	if (result.saveStatus === "lost") return "lost";
	if (result.savedBy === "download" && shareable) return "downloaded";
	if (result.savedBy !== null) return "saved";
	return result.saveStatus === "cancelled" ? "notSaved" : "saveFirst";
}

const RESULT_MESSAGE_CLASS: Record<ReturnType<typeof resultMessageKey>, string> = {
	saveFirst: "text-xs text-muted-foreground",
	notSaved: "text-xs",
	lost: "text-xs text-destructive",
	saved: "font-medium",
	downloaded: "text-xs",
};

function formatClock(ms: number): string {
	const totalSeconds = Math.max(0, Math.floor(ms / 1000));
	const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
	const seconds = String(totalSeconds % 60).padStart(2, "0");
	return `${minutes}:${seconds}`;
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
	const { position, dragHandlers } = useDraggablePosition({ boxRef });

	const shareable =
		result !== null && canShareFile(`${result.baseName}.${result.extension}`, result.mimeType);
	const messageKey = result === null ? null : resultMessageKey(result, shareable);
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
		// 關閉會連影片一起清掉，所以要確定已存檔；下載後還不確定時只提供「完成」
		(phase === "result" && messageKey === "saved");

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

	// 存檔結果回報給工作階段，不放元件狀態：Safari 清掉影片資料的同時，React 排程用的
	// MessageChannel 也會失效，元件狀態的非同步更新不會重畫，經由 useSyncExternalStore 的才會

	/** 組成要存的檔案；影片資料已被清掉時回報遺失並回傳 null */
	const prepareVideoFile = (finished: RecordingResult): File | null => {
		const file = new File([finished.blob], `${finished.baseName}.${finished.extension}`, {
			type: finished.mimeType,
		});
		if (!isVideoLost(file)) return file;
		actions.reportSave(finished.blob, "lost");
		return null;
	};

	const downloadResultVideo = (finished: RecordingResult): void => {
		const file = prepareVideoFile(finished);
		if (file === null) return;
		downloadVideoFile(file);
		actions.reportSave(finished.blob, "downloaded");
	};

	const saveResultVideo = (finished: RecordingResult): void => {
		const file = prepareVideoFile(finished);
		if (file === null) return;
		// 分享進行中再按一次會讓 navigator.share 丟 InvalidStateError，所以有結果之前停用「存影片」
		actions.reportSave(finished.blob, "sharing");
		// 前面不可有 await：要讓分享在這次點擊的使用者手勢內發生
		void saveVideo(file, {
			...buildSaveVideoDeps(),
			// 分享讀到一半影片也可能被清掉，所以改為下載時要重新組成檔案、再確認一次
			download: () => downloadResultVideo(finished),
		})
			// 意料之外的錯誤也要有回饋，不能停在沒有結果的狀態
			.catch((): SaveVideoResult => "cancelled")
			.then((outcome) => actions.reportSave(finished.blob, outcome));
	};

	const downloadCaptions = (finished: RecordingResult): void => {
		downloadBlob(
			new Blob([finished.srt], { type: "application/x-subrip;charset=utf-8" }),
			`${finished.baseName}.srt`,
		);
	};

	const downgraded = quality === "1080p" && snapshot.tier === "720p";
	// 按過「存影片」而未以分享存檔時才提供；不能分享的瀏覽器「存影片」本來就是下載
	const offersDownload =
		shareable &&
		result !== null &&
		result.savedBy !== "share" &&
		result.saveStatus !== "lost" &&
		(result.savedBy === "download" || result.saveStatus !== "idle");

	return (
		<section
			ref={boxRef}
			aria-label={t("panel.region")}
			{...dragHandlers}
			style={position ? { left: position.x, top: position.y } : undefined}
			className={cn(
				"fixed z-30 flex touch-none flex-col gap-2 rounded-lg border border-border bg-background p-2 text-sm shadow-lg select-none portrait:w-[calc(100vw-1rem)] portrait:max-w-sm portrait:gap-1 portrait:p-1.5",
				// 存檔畫面的說明較長，加寬才不會讓高度超出橫放的手機
				phase === "result" ? "w-80" : "w-52",
				position === null && DEFAULT_PLACEMENT,
			)}
		>
			{(isLive || canCollapse || canClose) && (
				<div
					className={cn(
						"flex min-h-8 items-center justify-between gap-1 portrait:min-h-7",
						// 存檔畫面只有關閉鈕，放在錄影長度右邊，不另佔一列
						phase === "result" && "absolute top-1 right-1",
					)}
				>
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

			{phase === "result" && result && messageKey && (
				<>
					<div className={cn("flex flex-col gap-2 portrait:gap-1", canClose && "pr-8")}>
						{/* 停止原因會說「已錄到的部分仍可存檔」，資料遺失後就不成立 */}
						{result.stopReason !== "manual" && messageKey !== "lost" && <p>{t(`stopReason.${STOP_REASON_KEYS[result.stopReason]}`)}</p>}
						<p>
							{t("result.summary", {
								duration: formatClock(result.durationMs),
								sizeMb: Math.round(result.sizeBytes / BYTES_PER_MB),
							})}
						</p>
						{result.actual && (
							<p className="text-xs text-muted-foreground">{t("quality.actual", { width: result.actual.width, height: result.actual.height })}</p>
						)}
					</div>
					<div className={RESULT_BUTTON_ROW_CLASS}>
						<Button
							size="sm"
							className="flex-1"
							disabled={result.saveStatus === "sharing" || result.saveStatus === "lost"}
							onClick={() => saveResultVideo(result)}
						>
							{t("result.saveVideo")}
						</Button>
						{/* 分享選單可能沒出現，或沒有能存檔的項目；分享進行中也要能按 */}
						{offersDownload && (
							<Button size="sm" variant="outline" className="flex-1" onClick={() => downloadResultVideo(result)}>
								{t("result.downloadVideo")}
							</Button>
						)}
					</div>
					<Button size="sm" variant="outline" onClick={() => downloadCaptions(result)}>
						{t("result.downloadSrt")}
					</Button>
					{/* 容器一直都在，說明換掉時讀屏才會唸出來 */}
					<div aria-live="polite">
						<p className={RESULT_MESSAGE_CLASS[messageKey]}>{t(`result.${messageKey}`)}</p>
					</div>
					<div className={RESULT_BUTTON_ROW_CLASS}>
						{result.savedBy !== null && (
							<Button size="sm" className="flex-1" onClick={() => void actions.finishResult()}>
								{t("result.done")}
							</Button>
						)}
						<Button size="sm" variant="outline" className="flex-1" onClick={() => setDiscardOpen(true)}>
							{t("result.discard")}
						</Button>
					</div>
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
