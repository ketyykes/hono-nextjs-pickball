// 錄影工作階段 store：模組層級的單一實例才能在計分板卸載（站內導航、返回手勢）後仍保有
// 影片成果、上限計時與 beforeunload 保護。所有瀏覽器 API 都經 deps 注入，
// 本檔頂層只有宣告，OpenNext prerender 在 workerd 執行時不會碰到任何瀏覽器全域。

import { buildCaptionCues, serializeSrt, type CaptionRecord } from "./captions";
import { buildRecordingBaseName } from "./file-name";
import { extensionForMimeType, pickRecordingMimeType, type RecordingExtension } from "./mime-type";
import {
	DEFAULT_RECORDING_QUALITY,
	QUALITY_PRESETS,
	RECORDING_WARN_LEAD_MS,
	buildCameraConstraints,
	resolveQualityTier,
	type RecordingQuality,
} from "./quality";
import type { SaveVideoResult } from "./save-video";
import type { ScoreOverlayContent } from "./score-overlay";
import type { RecordingSupport } from "./support";

/** 每秒切一次片段：中斷時已錄的部分不會全在最後一刻才產生。 */
const RECORDER_TIMESLICE_MS = 1000;

/**
 * 停止請求後等 stop 事件的上限。事件若始終不來（錄影器卡住），
 * 離開計分板時相機仍必須釋放，所以逾時就以現有片段結案。
 */
export const STOP_EVENT_TIMEOUT_MS = 5000;

export type RecordingPhase =
	| "closed"
	| "unsupported"
	| "opening"
	| "preview"
	| "error"
	| "recording"
	| "stopping"
	| "result";

export type RecordingErrorKind = "permission-denied" | "not-found" | "unknown";

export type RecordingStopReason = "manual" | "limit" | "interrupted" | "left-page";

/**
 * 存檔過程的回報。`sharing`：已叫出分享選單、還沒有結果；`lost`：影片資料已被瀏覽器清掉。
 */
export type VideoSaveReport = SaveVideoResult | "sharing" | "lost";

export interface RecordingResult {
	blob: Blob;
	mimeType: string;
	extension: RecordingExtension;
	baseName: string;
	durationMs: number;
	sizeBytes: number;
	/** 錄影時影像軌的實際解析度；讀不到為 null。停止後快照的 actual 會清掉，所以成果自己留一份 */
	actual: { width: number; height: number } | null;
	srt: string;
	stopReason: RecordingStopReason;
	/** 已存檔的方式，尚未存檔為 null。下載有沒有真的寫完，網頁無從得知，所以與分享分開記 */
	savedBy: "share" | "download" | null;
	/** 最近一次存檔的狀況；存檔成功後回到 idle */
	saveStatus: "idle" | "sharing" | "cancelled" | "lost";
}

export interface RecordingSnapshot {
	phase: RecordingPhase;
	/** 尚未判定（第一次 openPanel 之前）為 null */
	support: RecordingSupport | null;
	/** 使用者所選畫質 */
	quality: RecordingQuality;
	/** 影像軌實際解析度；讀不到或相機未開啟為 null */
	actual: { width: number; height: number } | null;
	/** 實際級距：決定碼率與時間上限 */
	tier: RecordingQuality;
	errorKind: RecordingErrorKind | null;
	/** 錄影開始時的 `deps.now()`；非錄影中為 null */
	startedAt: number | null;
	limitMs: number;
	warned: boolean;
	collapsed: boolean;
	result: RecordingResult | null;
	/** 相機串流：媒體軌道的釋放與中斷偵測都以它為準 */
	stream: MediaStream | null;
	/** 使用者的「影片顯示比分」偏好；無法合成時不改寫，畫面須與 overlayAvailable 一起判斷 */
	overlayEnabled: boolean;
	/** 這個瀏覽器能否把比分合成進影片；false 時錄製原始畫面 */
	overlayAvailable: boolean;
	/** 預覽與錄影共用的輸出串流；未合成時與 stream 為同一物件 */
	outputStream: MediaStream | null;
}

/** MediaRecorder 中本 store 用到的部分。 */
export interface RecorderLike {
	readonly mimeType: string;
	start(timeslice?: number): void;
	stop(): void;
	addEventListener(type: string, listener: (event: Event) => void): void;
	removeEventListener(type: string, listener: (event: Event) => void): void;
}

/** 把相機畫面與比分條合成為一個串流的合成器。 */
export interface CompositorLike {
	readonly stream: MediaStream;
	setContent(content: ScoreOverlayContent | null): void;
	setSizeLocked(locked: boolean): void;
	dispose(): void;
}

export interface RecordingSessionDeps {
	getSupport(): RecordingSupport;
	readQuality(): RecordingQuality;
	writeQuality(quality: RecordingQuality): void;
	getUserMedia(constraints: MediaStreamConstraints): Promise<MediaStream>;
	isTypeSupported(type: string): boolean;
	createRecorder(
		stream: MediaStream,
		options: { mimeType?: string; videoBitsPerSecond: number },
	): RecorderLike;
	/** 單調時鐘（`performance.now`）：字幕時間須遞增，不能用會被校時的 `Date.now` */
	now(): number;
	/** 只用來組檔名（本地時間） */
	getDate(): Date;
	setTimeout(callback: () => void, ms: number): unknown;
	clearTimeout(handle: unknown): void;
	addBeforeUnloadListener(listener: (event: Event) => void): void;
	removeBeforeUnloadListener(listener: (event: Event) => void): void;
	readOverlayEnabled(): boolean;
	writeOverlayEnabled(enabled: boolean): void;
	canComposite(): boolean;
	createCompositor(cameraStream: MediaStream): CompositorLike;
}

export interface RecordingSession {
	subscribe(listener: () => void): () => void;
	getSnapshot(): RecordingSnapshot;
	/** 目前這段錄影已經過的毫秒數；沒有在錄影時為 0 */
	getElapsedMs(): number;
	openPanel(): Promise<void>;
	closeCamera(): void;
	setQuality(quality: RecordingQuality): Promise<void>;
	setOverlayEnabled(enabled: boolean): void;
	setOverlayContent(content: ScoreOverlayContent | null): void;
	start(caption: string): Promise<void>;
	recordCaption(caption: string): void;
	stop(reason: RecordingStopReason): Promise<void>;
	leavePage(): Promise<void>;
	/** `blob` 為存檔的那段影片，不是目前的成果就忽略 */
	reportSave(blob: Blob, report: VideoSaveReport): void;
	discard(): Promise<void>;
	finishResult(): Promise<void>;
	setCollapsed(collapsed: boolean): void;
	retry(): Promise<void>;
}

/** 進行中的一段錄影所持有的資源，全部在這裡才能一次釋放。 */
interface ActiveRecording {
	recorder: RecorderLike;
	chunks: Blob[];
	captions: CaptionRecord[];
	startedAt: number;
	baseName: string;
	fallbackMimeType: string;
	stopReason: RecordingStopReason | null;
	durationMs: number;
	warnTimer: unknown;
	limitTimer: unknown;
	stopTimer: unknown;
	detachTrackListeners: () => void;
	detachRecorderListeners: () => void;
	stopWaiters: Array<() => void>;
}

export function isProtectedPhase(snapshot: RecordingSnapshot): boolean {
	if (snapshot.phase === "recording" || snapshot.phase === "stopping") return true;
	const { result } = snapshot;
	// 資料已遺失時沒有東西可以保護
	return result !== null && result.savedBy === null && result.saveStatus !== "lost";
}

/** 依存檔過程的回報更新成果。 */
export function applySaveReport(result: RecordingResult, report: VideoSaveReport): RecordingResult {
	if (report === "shared") return { ...result, savedBy: "share", saveStatus: "idle" };
	// 已得知影片遺失：晚到的取消不可改口成還沒存檔，下載的也只會是空檔案
	if (result.saveStatus === "lost") return result;
	if (report === "downloaded") {
		// 分享完成比下載確定，不改回較不確定的下載
		return { ...result, savedBy: result.savedBy ?? "download", saveStatus: "idle" };
	}
	return { ...result, saveStatus: report };
}

/** 比分是否真的會進影片：使用者有開啟，而且這個瀏覽器能合成。 */
export function isOverlayOn(snapshot: RecordingSnapshot): boolean {
	return snapshot.overlayEnabled && snapshot.overlayAvailable;
}

function classifyCameraError(error: unknown): RecordingErrorKind {
	const name =
		typeof error === "object" && error !== null && "name" in error
			? String((error as { name: unknown }).name)
			: "";
	if (name === "NotAllowedError") return "permission-denied";
	if (name === "NotFoundError") return "not-found";
	return "unknown";
}

function readActualSize(stream: MediaStream): { width: number; height: number } | null {
	const settings = stream.getVideoTracks()[0]?.getSettings?.();
	if (!settings?.width || !settings.height) return null;
	return { width: settings.width, height: settings.height };
}

export function createRecordingSession(deps: RecordingSessionDeps): RecordingSession {
	let snapshot: RecordingSnapshot = {
		phase: "closed",
		support: null,
		quality: DEFAULT_RECORDING_QUALITY,
		actual: null,
		tier: DEFAULT_RECORDING_QUALITY,
		errorKind: null,
		startedAt: null,
		limitMs: QUALITY_PRESETS[DEFAULT_RECORDING_QUALITY].limitMs,
		warned: false,
		collapsed: false,
		result: null,
		stream: null,
		overlayEnabled: false,
		overlayAvailable: true,
		outputStream: null,
	};
	const listeners = new Set<() => void>();
	let active: ActiveRecording | null = null;
	// 每次重開或關閉相機就遞增，晚到的 getUserMedia 結果以此判斷是否已過期
	let cameraGeneration = 0;
	let compositor: CompositorLike | null = null;
	// 比分條內容不進快照：畫面不需要它，放進去會讓每次得分都多通知一次訂閱者
	let overlayContent: ScoreOverlayContent | null = null;
	let unloadGuardRegistered = false;

	const onBeforeUnload = (event: Event): void => {
		event.preventDefault();
		// 部分瀏覽器要設 returnValue 才會顯示確認框
		(event as BeforeUnloadEvent).returnValue = "";
	};

	/** beforeunload 的註冊與否只由目前快照決定，所有轉換都經 commit，不會漏移除。 */
	function syncUnloadGuard(): void {
		const needed = isProtectedPhase(snapshot);
		if (needed && !unloadGuardRegistered) {
			deps.addBeforeUnloadListener(onBeforeUnload);
			unloadGuardRegistered = true;
		} else if (!needed && unloadGuardRegistered) {
			deps.removeBeforeUnloadListener(onBeforeUnload);
			unloadGuardRegistered = false;
		}
	}

	/** 唯一的狀態寫入點：內容沒變就不換快照、不通知。 */
	function commit(patch: Partial<RecordingSnapshot>): void {
		const keys = Object.keys(patch) as Array<keyof RecordingSnapshot>;
		const changed = keys.some((key) => !Object.is(snapshot[key], patch[key]));
		if (!changed) return;
		snapshot = { ...snapshot, ...patch };
		syncUnloadGuard();
		for (const listener of [...listeners]) listener();
	}

	function stopTracks(stream: MediaStream | null): void {
		if (!stream) return;
		for (const track of stream.getTracks()) track.stop();
	}

	function releaseCompositor(): void {
		compositor?.dispose();
		compositor = null;
	}

	/** 合成器以相機串流為來源，兩者一起釋放才不會留下沒有來源的合成器在背景重畫。 */
	function releaseStream(): void {
		releaseCompositor();
		stopTracks(snapshot.stream);
	}

	/**
	 * 依目前的偏好決定輸出串流，需要時建立合成器。
	 * 合成失敗時退回相機串流，錄影仍可用；不改寫偏好，因為失敗可能只是暫時的，
	 * 改寫了使用者下次（或換瀏覽器後）還得再開一次。
	 */
	function attachOutput(
		cameraStream: MediaStream,
	): Pick<RecordingSnapshot, "outputStream" | "overlayAvailable"> {
		if (!isOverlayOn(snapshot)) {
			return { outputStream: cameraStream, overlayAvailable: snapshot.overlayAvailable };
		}
		try {
			compositor = deps.createCompositor(cameraStream);
			compositor.setContent(overlayContent);
			return { outputStream: compositor.stream, overlayAvailable: true };
		} catch {
			releaseCompositor();
			return { outputStream: cameraStream, overlayAvailable: false };
		}
	}

	function clearTimers(recording: ActiveRecording): void {
		deps.clearTimeout(recording.warnTimer);
		deps.clearTimeout(recording.limitTimer);
	}

	async function openCamera(extraPatch: Partial<RecordingSnapshot> = {}): Promise<void> {
		cameraGeneration += 1;
		const generation = cameraGeneration;
		releaseStream();
		// extraPatch 與進入 opening 合成一次寫入，避免出現 phase 為 result 但 result 為 null 的中間態
		commit({
			...extraPatch,
			phase: "opening",
			errorKind: null,
			stream: null,
			outputStream: null,
			actual: null,
		});

		try {
			const stream = await deps.getUserMedia(buildCameraConstraints(snapshot.quality));
			if (generation !== cameraGeneration) {
				stopTracks(stream);
				return;
			}
			const actual = readActualSize(stream);
			const tier = resolveQualityTier(actual, snapshot.quality);
			commit({
				phase: "preview",
				stream,
				...attachOutput(stream),
				actual,
				tier,
				limitMs: QUALITY_PRESETS[tier].limitMs,
			});
		} catch (error) {
			if (generation !== cameraGeneration) return;
			commit({ phase: "error", errorKind: classifyCameraError(error) });
		}
	}

	function finalizeRecording(recording: ActiveRecording): void {
		deps.clearTimeout(recording.stopTimer);
		if (recording.stopReason === null) {
			// 不是 store 發起的停止（例如所有軌道結束，瀏覽器自行停了錄影器）：
			// 補上長度並清掉計時器，成果依中斷處理
			recording.stopReason = "interrupted";
			recording.durationMs = deps.now() - recording.startedAt;
			clearTimers(recording);
		}
		recording.detachTrackListeners();
		recording.detachRecorderListeners();
		const mimeType = recording.recorder.mimeType || recording.fallbackMimeType;
		const blob = new Blob(recording.chunks, { type: mimeType });
		const cues = buildCaptionCues(recording.captions, recording.durationMs);
		const result: RecordingResult = {
			blob,
			mimeType,
			extension: extensionForMimeType(mimeType),
			baseName: recording.baseName,
			durationMs: recording.durationMs,
			sizeBytes: blob.size,
			actual: snapshot.actual,
			srt: serializeSrt(cues),
			stopReason: recording.stopReason,
			savedBy: null,
			saveStatus: "idle",
		};

		releaseStream();
		active = null;
		commit({
			phase: "result",
			result,
			stream: null,
			outputStream: null,
			actual: null,
			startedAt: null,
			warned: false,
			collapsed: false,
		});
		for (const resolve of recording.stopWaiters) resolve();
	}

	function stop(reason: RecordingStopReason): Promise<void> {
		const recording = active;
		if (!recording) return Promise.resolve();
		if (snapshot.phase === "stopping") {
			// 已在停止：不重複停止錄影器、不改寫原因，只等成果組好
			return new Promise<void>((resolve) => {
				recording.stopWaiters.push(resolve);
			});
		}
		if (snapshot.phase !== "recording") return Promise.resolve();

		recording.stopReason = reason;
		recording.durationMs = deps.now() - recording.startedAt;
		clearTimers(recording);
		// 停止請求之後的 ended 事件不再有意義
		recording.detachTrackListeners();
		commit({ phase: "stopping" });

		return new Promise<void>((resolve) => {
			recording.stopWaiters.push(resolve);
			recording.stopTimer = deps.setTimeout(() => finalizeRecording(recording), STOP_EVENT_TIMEOUT_MS);
			try {
				// 這裡不釋放串流：要等錄影器吐完最後一段資料（stop 事件）、成果組好才停軌道，
				// 先停軌道會讓最後一段資料遺失
				recording.recorder.stop();
			} catch {
				// 錄影器已不在可停止的狀態：沒有 stop 事件可等，直接以現有片段結案
				finalizeRecording(recording);
			}
		});
	}

	function beginRecording(caption: string): void {
		const { stream, outputStream } = snapshot;
		if (!stream || !outputStream) return;

		const tier = resolveQualityTier(snapshot.actual, snapshot.quality);
		const preset = QUALITY_PRESETS[tier];
		const mimeType = pickRecordingMimeType((type) => deps.isTypeSupported(type));

		let recorder: RecorderLike;
		try {
			recorder = deps.createRecorder(outputStream, {
				...(mimeType ? { mimeType } : {}),
				videoBitsPerSecond: preset.videoBitsPerSecond,
			});
		} catch {
			releaseStream();
			commit({ phase: "error", errorKind: "unknown", stream: null, outputStream: null, actual: null });
			return;
		}

		const startedAt = deps.now();
		const recording: ActiveRecording = {
			recorder,
			chunks: [],
			captions: [{ atMs: 0, text: caption }],
			startedAt,
			baseName: buildRecordingBaseName(deps.getDate()),
			fallbackMimeType: mimeType ?? "",
			stopReason: null,
			durationMs: 0,
			warnTimer: null,
			limitTimer: null,
			stopTimer: null,
			detachTrackListeners: () => {},
			detachRecorderListeners: () => {},
			stopWaiters: [],
		};

		const onData = (event: Event): void => {
			const data = (event as Event & { data?: Blob }).data;
			if (data && data.size > 0) recording.chunks.push(data);
		};
		const onStop = (): void => finalizeRecording(recording);
		const onRecorderError = (): void => {
			void stop("interrupted");
		};
		const onTrackEnded = (): void => {
			void stop("interrupted");
		};

		recorder.addEventListener("dataavailable", onData);
		recorder.addEventListener("stop", onStop);
		recorder.addEventListener("error", onRecorderError);
		// 監聽相機串流而不是輸出串流：相機被系統收走時，合成器的 canvas 影像軌不會結束，
		// 只聽輸出串流會一直錄到凍結的畫面
		const tracks = stream.getTracks();
		for (const track of tracks) track.addEventListener("ended", onTrackEnded);

		recording.detachTrackListeners = () => {
			for (const track of tracks) track.removeEventListener("ended", onTrackEnded);
		};
		// stop 事件要等到結案才拆，所以與軌道監聽分開
		recording.detachRecorderListeners = () => {
			recorder.removeEventListener("dataavailable", onData);
			recorder.removeEventListener("stop", onStop);
			recorder.removeEventListener("error", onRecorderError);
		};

		compositor?.setSizeLocked(true);
		try {
			recorder.start(RECORDER_TIMESLICE_MS);
		} catch {
			recording.detachTrackListeners();
			recording.detachRecorderListeners();
			releaseStream();
			commit({ phase: "error", errorKind: "unknown", stream: null, outputStream: null, actual: null });
			return;
		}

		recording.warnTimer = deps.setTimeout(() => {
			commit({ warned: true });
		}, Math.max(0, preset.limitMs - RECORDING_WARN_LEAD_MS));
		recording.limitTimer = deps.setTimeout(() => {
			void stop("limit");
		}, preset.limitMs);

		active = recording;
		commit({
			phase: "recording",
			tier,
			limitMs: preset.limitMs,
			startedAt,
			warned: false,
			result: null,
		});
	}

	function closeCamera(): void {
		if (isProtectedPhase(snapshot)) return;
		cameraGeneration += 1;
		releaseStream();
		commit({
			phase: "closed",
			stream: null,
			outputStream: null,
			actual: null,
			errorKind: null,
			collapsed: false,
			result: null,
		});
	}

	async function clearResultAndReopen(): Promise<void> {
		await openCamera({ result: null });
	}

	return {
		subscribe(listener) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},

		getSnapshot() {
			return snapshot;
		},

		getElapsedMs() {
			return active ? deps.now() - active.startedAt : 0;
		},

		async openPanel() {
			if (snapshot.phase !== "closed") {
				commit({ collapsed: false });
				return;
			}
			const support = deps.getSupport();
			if (support !== "supported") {
				commit({ support, phase: "unsupported" });
				return;
			}
			commit({
				support,
				quality: deps.readQuality(),
				overlayEnabled: deps.readOverlayEnabled(),
				overlayAvailable: deps.canComposite(),
			});
			await openCamera();
		},

		closeCamera,

		async setQuality(quality) {
			if (snapshot.phase === "recording" || snapshot.phase === "stopping") return;
			if (quality === snapshot.quality) return;
			deps.writeQuality(quality);
			commit({ quality, tier: quality, limitMs: QUALITY_PRESETS[quality].limitMs });
			const cameraWanted =
				snapshot.phase === "preview" || snapshot.phase === "opening" || snapshot.phase === "error";
			if (cameraWanted) await openCamera();
		},

		setOverlayEnabled(enabled) {
			if (snapshot.phase === "recording" || snapshot.phase === "stopping") return;
			if (enabled === snapshot.overlayEnabled) return;
			deps.writeOverlayEnabled(enabled);
			commit({ overlayEnabled: enabled });
			if (snapshot.phase !== "preview" || !snapshot.stream) return;
			// 就地換輸出串流、不重開相機：重開會閃爍，iPhone 還會再問一次權限
			releaseCompositor();
			commit(attachOutput(snapshot.stream));
		},

		setOverlayContent(content) {
			overlayContent = content;
			compositor?.setContent(content);
		},

		async start(caption) {
			if (snapshot.phase === "recording" || snapshot.phase === "stopping") return;
			if (snapshot.phase === "opening") return;
			if (snapshot.result && snapshot.result.savedBy === null) return;

			if (snapshot.phase === "result") {
				await openCamera({ result: null });
			}
			if (snapshot.phase !== "preview") return;
			beginRecording(caption);
		},

		recordCaption(caption) {
			if (!active || snapshot.phase !== "recording") return;
			const last = active.captions[active.captions.length - 1];
			if (last && last.text === caption) return;
			active.captions.push({ atMs: deps.now() - active.startedAt, text: caption });
		},

		stop,

		async leavePage() {
			if (snapshot.phase === "recording") {
				await stop("left-page");
				return;
			}
			if (snapshot.phase === "opening" || snapshot.phase === "preview" || snapshot.phase === "error") {
				closeCamera();
			}
		},

		reportSave(blob, report) {
			const { result } = snapshot;
			// 分享選單可能很久以後才結束，那時已經是下一段影片
			if (!result || result.blob !== blob) return;
			commit({ result: applySaveReport(result, report) });
		},

		async discard() {
			if (snapshot.phase !== "result") return;
			await clearResultAndReopen();
		},

		async finishResult() {
			if (snapshot.phase !== "result" || !snapshot.result?.savedBy) return;
			await clearResultAndReopen();
		},

		setCollapsed(collapsed) {
			commit({ collapsed });
		},

		async retry() {
			if (snapshot.phase !== "error") return;
			await openCamera();
		},
	};
}
