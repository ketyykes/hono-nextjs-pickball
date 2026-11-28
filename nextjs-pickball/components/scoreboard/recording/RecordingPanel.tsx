"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Maximize2, Minus, X } from "lucide-react";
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
import type {
	RecordingErrorKind,
	RecordingResult,
	RecordingSession,
	RecordingSnapshot,
	RecordingStopReason,
} from "@/lib/scoreboard/recording/session-store";
import { RECORDING_SUPPORT_MESSAGES } from "@/lib/scoreboard/recording/support";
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
// 只有 navbar 與上面按鈕之間的區段夠高，所以改貼右上角並把整體壓矮（影片固定高度）。
// z-30 低於 ActionBar 浮動膠囊（z-40）與所有 portal 對話框（z-50）
const DEFAULT_PLACEMENT = "right-2 bottom-24 portrait:top-16 portrait:bottom-auto";

const ELAPSED_REFRESH_MS = 1000;
const BYTES_PER_MB = 1_000_000;

const STOP_REASON_MESSAGES: Record<Exclude<RecordingStopReason, "manual">, string> = {
	limit: "已達錄影時間上限，已自動停止",
	interrupted: "錄影已中斷（離開了此頁面或相機被系統停止），已錄到的部分仍可存檔",
	"left-page": "離開計分板時錄影已自動停止，已錄到的部分仍可存檔",
};

const CAMERA_ERROR_MESSAGES: Record<RecordingErrorKind, string> = {
	"permission-denied": "無法使用相機或麥克風：請在瀏覽器的網站設定允許相機與麥克風後重試",
	"not-found": "找不到可用的相機",
	unknown: "無法開啟相機，請重試",
};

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
	const { phase, quality, actual, collapsed, result, stream } = snapshot;
	const boxRef = useRef<HTMLElement | null>(null);
	const videoRef = useRef<HTMLVideoElement | null>(null);
	const radioRefs = useRef<(HTMLButtonElement | null)[]>([]);
	const [discardOpen, setDiscardOpen] = useState(false);
	const [saving, setSaving] = useState(false);
	const { position, dragHandlers } = useDraggablePosition({ boxRef });

	const isLive = phase === "recording" || phase === "stopping";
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
		video.srcObject = stream;
		return () => {
			// 串流換掉或面板卸載時放掉參照，相機軌道停止後 video 不再持有已結束的串流
			video.srcObject = null;
		};
	}, [stream, showsVideo]);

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
			aria-label="錄影"
			{...dragHandlers}
			style={position ? { left: position.x, top: position.y } : undefined}
			className={cn(
				"fixed z-30 flex w-52 touch-none flex-col gap-2 rounded-lg border border-border bg-background p-2 text-sm shadow-lg select-none",
				position === null && DEFAULT_PLACEMENT,
			)}
		>
			{(isLive || canCollapse || canClose) && (
				<div className="flex min-h-8 items-center justify-between gap-1">
					{isLive ? (
						<p className="flex items-center gap-1.5 font-medium">
							<span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-red-500" />
							{`錄影中 ${formatClock(elapsedMs)}／${formatClock(snapshot.limitMs)}`}
						</p>
					) : (
						<span />
					)}
					<div className="flex items-center gap-1">
						{canCollapse && (
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label={collapsed ? "展開錄影視窗" : "收合錄影視窗"}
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
								aria-label="關閉相機"
								onClick={() => actions.closeCamera()}
							>
								<X className="size-4" />
							</Button>
						)}
					</div>
				</div>
			)}

			{isLive && snapshot.warned && (
				<p className="text-xs font-medium text-destructive">錄影將在 2 分鐘後自動停止</p>
			)}

			{showsVideo && (
				<video
					ref={videoRef}
					autoPlay
					playsInline
					muted
					className={cn("h-24 w-full rounded-md bg-black object-cover", collapsed && "hidden")}
				/>
			)}
			{phase === "opening" && <div className="h-24 w-full rounded-md bg-muted" />}

			{phase === "unsupported" && snapshot.support !== null && snapshot.support !== "supported" && (
				<p>{RECORDING_SUPPORT_MESSAGES[snapshot.support]}</p>
			)}

			{phase === "error" && (
				<>
					<p>{CAMERA_ERROR_MESSAGES[snapshot.errorKind ?? "unknown"]}</p>
					<Button size="sm" onClick={() => void actions.retry()}>
						重試
					</Button>
				</>
			)}

			{(phase === "preview" || phase === "opening" || isLive) && !collapsed && (
				<>
					{actual && <p className="text-xs text-muted-foreground">{`實際畫質 ${actual.width}×${actual.height}`}</p>}
					{downgraded && actual && (
						<p className="text-xs text-muted-foreground">{`相機不支援 1080p，已改用 ${actual.width}×${actual.height}`}</p>
					)}
					<div
						role="radiogroup"
						aria-label="畫質"
						className="flex items-center gap-1 self-start rounded-md border border-input p-1"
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
								onClick={() => selectQuality(option)}
							>
								{option}
							</Button>
						))}
					</div>
					{quality === "1080p" && (
						<p className="text-xs text-muted-foreground">
							1080p 檔案約為 720p 的兩倍，長時間錄影較容易因記憶體不足而中斷
						</p>
					)}
					{wakeLockUnavailable && (
						<p className="text-xs text-muted-foreground">
							無法保持螢幕常亮，請暫時關閉手機的自動鎖定
						</p>
					)}
				</>
			)}

			{phase === "preview" && !collapsed && (
				<>
					<p className="text-xs text-muted-foreground">
						錄影中請勿切換 App 或鎖定螢幕，否則錄影會中斷
					</p>
					<Button size="sm" onClick={onStart}>
						開始錄影
					</Button>
				</>
			)}

			{isLive && (
				<Button
					size="sm"
					variant="destructive"
					disabled={phase === "stopping"}
					onClick={() => void actions.stop("manual")}
				>
					停止錄影
				</Button>
			)}

			{phase === "result" && result && (
				<>
					{result.stopReason !== "manual" && <p>{STOP_REASON_MESSAGES[result.stopReason]}</p>}
					<p>{`錄影長度 ${formatClock(result.durationMs)} · 約 ${Math.round(result.sizeBytes / BYTES_PER_MB)} MB`}</p>
					{result.actual && (
						<p className="text-xs text-muted-foreground">{`實際畫質 ${result.actual.width}×${result.actual.height}`}</p>
					)}
					<Button size="sm" disabled={saving} onClick={() => saveResultVideo(result)}>
						存影片
					</Button>
					<Button size="sm" variant="outline" onClick={() => downloadCaptions(result)}>
						下載字幕檔（SRT）
					</Button>
					{result.videoSaved ? (
						<>
							<p className="font-medium">影片已存檔</p>
							<Button size="sm" onClick={() => void actions.finishResult()}>
								完成
							</Button>
						</>
					) : (
						<p className="text-xs text-muted-foreground">
							請先存檔或放棄這段影片，才能開始下一段
						</p>
					)}
					<Button size="sm" variant="outline" onClick={() => setDiscardOpen(true)}>
						放棄影片
					</Button>
					<AlertDialog open={discardOpen} onOpenChange={setDiscardOpen}>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>確定要放棄這段影片？</AlertDialogTitle>
								<AlertDialogDescription>影片與字幕都會刪除，無法復原。</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel>取消</AlertDialogCancel>
								<AlertDialogAction onClick={() => void actions.discard()}>放棄影片</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
				</>
			)}
		</section>
	);
}
