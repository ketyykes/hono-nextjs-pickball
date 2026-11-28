import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RecordingQuality } from "./quality";
import { STOP_EVENT_TIMEOUT_MS, createRecordingSession } from "./session-store";
import type { RecordingSessionDeps } from "./session-store";

const MINUTE = 60 * 1000;

// ---- 假媒體軌道、串流與錄影器 ----

type Listener = (event: Event) => void;

class FakeTarget {
	private listeners = new Map<string, Set<Listener>>();

	addEventListener(type: string, listener: Listener): void {
		const set = this.listeners.get(type) ?? new Set<Listener>();
		set.add(listener);
		this.listeners.set(type, set);
	}

	removeEventListener(type: string, listener: Listener): void {
		this.listeners.get(type)?.delete(listener);
	}

	emit(type: string, event: unknown = {}): void {
		for (const listener of [...(this.listeners.get(type) ?? [])]) listener(event as Event);
	}

	listenerCount(type: string): number {
		return this.listeners.get(type)?.size ?? 0;
	}
}

class FakeTrack extends FakeTarget {
	stop = vi.fn();

	constructor(
		readonly kind: "video" | "audio",
		private settings: { width?: number; height?: number },
		callLog: string[],
	) {
		super();
		this.stop.mockImplementation(() => {
			callLog.push("track.stop");
		});
	}

	getSettings(): { width?: number; height?: number } {
		return this.settings;
	}
}

class FakeStream {
	readonly video: FakeTrack;
	readonly audio: FakeTrack;

	constructor(settings: { width?: number; height?: number }, callLog: string[]) {
		this.video = new FakeTrack("video", settings, callLog);
		this.audio = new FakeTrack("audio", {}, callLog);
	}

	getTracks(): FakeTrack[] {
		return [this.video, this.audio];
	}

	getVideoTracks(): FakeTrack[] {
		return [this.video];
	}
}

class FakeRecorder extends FakeTarget {
	readonly mimeType = "video/webm";
	started = false;
	timeslice: number | undefined;
	stopCalls = 0;

	constructor(
		readonly stream: FakeStream,
		readonly options: { mimeType?: string; videoBitsPerSecond: number },
		private callLog: string[],
	) {
		super();
	}

	start(timeslice?: number): void {
		this.started = true;
		this.timeslice = timeslice;
	}

	stop(): void {
		this.stopCalls += 1;
		this.callLog.push("recorder.stop");
	}

	emitData(size: number): void {
		this.emit("dataavailable", { data: new Blob([new Uint8Array(size)]) });
	}

	/** 模擬錄影器吐出最後一段資料並送出 stop 事件。 */
	finishStop(): void {
		this.emit("stop");
	}
}

interface Harness {
	session: ReturnType<typeof createRecordingSession>;
	deps: RecordingSessionDeps;
	getUserMedia: ReturnType<typeof vi.fn>;
	streams: FakeStream[];
	recorders: FakeRecorder[];
	unloadTarget: FakeTarget;
	callLog: string[];
	/** 派發 beforeunload，回傳是否被 preventDefault */
	fireBeforeUnload: () => boolean;
}

interface HarnessOptions {
	/** getUserMedia 取得的影像軌實際解析度 */
	actual?: { width?: number; height?: number };
	storedQuality?: RecordingQuality;
}

function createHarness(options: HarnessOptions = {}): Harness {
	const callLog: string[] = [];
	const streams: FakeStream[] = [];
	const recorders: FakeRecorder[] = [];
	const unloadTarget = new FakeTarget();
	const actual = options.actual ?? { width: 1280, height: 720 };

	const getUserMedia = vi.fn(async () => {
		const stream = new FakeStream(actual, callLog);
		streams.push(stream);
		return stream as unknown as MediaStream;
	});

	const deps: RecordingSessionDeps = {
		getSupport: () => "supported",
		readQuality: () => options.storedQuality ?? "720p",
		writeQuality: vi.fn(),
		getUserMedia,
		isTypeSupported: () => true,
		createRecorder: (stream, recorderOptions) => {
			const recorder = new FakeRecorder(
				stream as unknown as FakeStream,
				recorderOptions,
				callLog,
			);
			recorders.push(recorder);
			return recorder;
		},
		now: () => Date.now(),
		getDate: () => new Date(2026, 10, 28, 9, 5),
		setTimeout: (callback, ms) => setTimeout(callback, ms),
		clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
		addBeforeUnloadListener: (listener) => unloadTarget.addEventListener("beforeunload", listener),
		removeBeforeUnloadListener: (listener) =>
			unloadTarget.removeEventListener("beforeunload", listener),
	};

	const fireBeforeUnload = (): boolean => {
		const event = new Event("beforeunload", { cancelable: true });
		unloadTarget.emit("beforeunload", event);
		return event.defaultPrevented;
	};

	return {
		session: createRecordingSession(deps),
		deps,
		getUserMedia,
		streams,
		recorders,
		unloadTarget,
		callLog,
		fireBeforeUnload,
	};
}

/** 開啟相機並開始錄影，回傳目前的錄影器。 */
async function openAndStart(harness: Harness, caption = "我方 0 : 0 對方"): Promise<FakeRecorder> {
	await harness.session.openPanel();
	await harness.session.start(caption);
	return harness.recorders[harness.recorders.length - 1];
}

/** 手動停止並等錄影器送出 stop 事件。 */
async function stopAndFinish(
	harness: Harness,
	reason: "manual" | "limit" | "interrupted" | "left-page" = "manual",
): Promise<void> {
	const recorder = harness.recorders[harness.recorders.length - 1];
	const stopped = harness.session.stop(reason);
	recorder.finishStop();
	await stopped;
}

describe("session-store", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it("開啟相機時以後鏡頭與所選畫質要求影像並同時要求聲音", async () => {
		const harness = createHarness();

		await harness.session.openPanel();

		expect(harness.getUserMedia).toHaveBeenCalledTimes(1);
		expect(harness.getUserMedia).toHaveBeenCalledWith({
			video: {
				facingMode: { ideal: "environment" },
				width: { ideal: 1280 },
				height: { ideal: 720 },
			},
			audio: true,
		});
		const snapshot = harness.session.getSnapshot();
		expect(snapshot.phase).toBe("preview");
		expect(snapshot.actual).toEqual({ width: 1280, height: 720 });
		expect(snapshot.stream).toBe(harness.streams[0]);
		// 內容未變時必須回傳同一個參考，useSyncExternalStore 才不會無限重繪
		expect(harness.session.getSnapshot()).toBe(snapshot);
	});

	it("相機權限被拒時回報 permission-denied 且不建立錄影", async () => {
		const harness = createHarness();
		harness.getUserMedia.mockRejectedValueOnce(
			Object.assign(new Error("denied"), { name: "NotAllowedError" }),
		);

		await harness.session.openPanel();
		await harness.session.start("我方 0 : 0 對方");

		const snapshot = harness.session.getSnapshot();
		expect(snapshot.phase).toBe("error");
		expect(snapshot.errorKind).toBe("permission-denied");
		expect(harness.recorders).toHaveLength(0);

		// 晚到的失敗不可把已關閉的面板改成錯誤
		harness.session.closeCamera();
		let rejectLate!: (error: unknown) => void;
		harness.getUserMedia.mockImplementationOnce(
			() => new Promise<MediaStream>((_resolve, reject) => (rejectLate = reject)),
		);
		const opening = harness.session.openPanel();
		harness.session.closeCamera();
		rejectLate(Object.assign(new Error("denied"), { name: "NotAllowedError" }));
		await opening;
		expect(harness.session.getSnapshot().phase).toBe("closed");
		expect(harness.session.getSnapshot().errorKind).toBeNull();
	});

	it("關閉相機時停止所有媒體軌道", async () => {
		const harness = createHarness();
		await harness.session.openPanel();
		const listener = vi.fn();
		harness.session.subscribe(listener);

		harness.session.closeCamera();

		const stream = harness.streams[0];
		expect(stream.video.stop).toHaveBeenCalledTimes(1);
		expect(stream.audio.stop).toHaveBeenCalledTimes(1);
		const snapshot = harness.session.getSnapshot();
		expect(snapshot.phase).toBe("closed");
		expect(snapshot.stream).toBeNull();

		// 已關閉時再關一次與設定相同值都不應通知，也不應換新快照
		const notified = listener.mock.calls.length;
		harness.session.closeCamera();
		harness.session.setCollapsed(false);
		expect(listener).toHaveBeenCalledTimes(notified);
		expect(harness.session.getSnapshot()).toBe(snapshot);

		// 開啟中就關閉：晚到的串流不可留著相機開啟
		let resolveLate!: (stream: MediaStream) => void;
		harness.getUserMedia.mockImplementationOnce(
			() => new Promise<MediaStream>((resolve) => (resolveLate = resolve)),
		);
		const opening = harness.session.openPanel();
		harness.session.closeCamera();
		const lateStream = new FakeStream({ width: 1280, height: 720 }, harness.callLog);
		resolveLate(lateStream as unknown as MediaStream);
		await opening;
		expect(lateStream.video.stop).toHaveBeenCalledTimes(1);
		expect(lateStream.audio.stop).toHaveBeenCalledTimes(1);
		expect(harness.session.getSnapshot().phase).toBe("closed");
		expect(harness.session.getSnapshot().stream).toBeNull();
	});

	it("預覽中切換畫質會以新畫質重新開啟相機，錄影中不可切換", async () => {
		const harness = createHarness({ actual: { width: 1920, height: 1080 } });
		await harness.session.openPanel();

		await harness.session.setQuality("1080p");

		expect(harness.streams[0].video.stop).toHaveBeenCalledTimes(1);
		expect(harness.streams[0].audio.stop).toHaveBeenCalledTimes(1);
		expect(harness.getUserMedia).toHaveBeenCalledTimes(2);
		expect(harness.getUserMedia).toHaveBeenLastCalledWith({
			video: {
				facingMode: { ideal: "environment" },
				width: { ideal: 1920 },
				height: { ideal: 1080 },
			},
			audio: true,
		});
		expect(harness.deps.writeQuality).toHaveBeenCalledWith("1080p");

		await harness.session.start("我方 0 : 0 對方");
		await harness.session.setQuality("720p");

		expect(harness.session.getSnapshot().quality).toBe("1080p");
		expect(harness.deps.writeQuality).toHaveBeenCalledTimes(1);
		expect(harness.getUserMedia).toHaveBeenCalledTimes(2);
		expect(harness.streams[1].video.stop).not.toHaveBeenCalled();
	});

	it("720p 錄到 18 分鐘時發出即將停止提示，20 分鐘時自動停止並保留成果", async () => {
		const harness = createHarness();
		const recorder = await openAndStart(harness);

		vi.advanceTimersByTime(18 * MINUTE - 1000);
		expect(harness.session.getSnapshot().warned).toBe(false);
		expect(harness.session.getSnapshot().phase).toBe("recording");

		vi.advanceTimersByTime(1000);
		expect(harness.session.getSnapshot().warned).toBe(true);
		expect(harness.session.getSnapshot().phase).toBe("recording");

		vi.advanceTimersByTime(2 * MINUTE);
		expect(recorder.stopCalls).toBe(1);

		// 停止中再要求停止：不重複停止錄影器，也不改寫原因，並等成果組好才完成
		let secondStopDone = false;
		const secondStop = harness.session.stop("manual").then(() => {
			secondStopDone = true;
		});
		await Promise.resolve();
		expect(secondStopDone).toBe(false);
		expect(recorder.stopCalls).toBe(1);
		recorder.finishStop();
		await secondStop;
		expect(secondStopDone).toBe(true);

		const snapshot = harness.session.getSnapshot();
		expect(snapshot.phase).toBe("result");
		expect(snapshot.result?.stopReason).toBe("limit");
		expect(snapshot.warned).toBe(false);
		// 停止後不應殘留任何計時器
		expect(vi.getTimerCount()).toBe(0);
	});

	it("1080p 的上限為 15 分鐘", async () => {
		const harness = createHarness({ actual: { width: 1920, height: 1080 }, storedQuality: "1080p" });
		const recorder = await openAndStart(harness);
		expect(recorder.options.videoBitsPerSecond).toBe(4_000_000);

		vi.advanceTimersByTime(13 * MINUTE - 1000);
		expect(harness.session.getSnapshot().warned).toBe(false);
		vi.advanceTimersByTime(1000);
		expect(harness.session.getSnapshot().warned).toBe(true);

		vi.advanceTimersByTime(2 * MINUTE);
		expect(recorder.stopCalls).toBe(1);
		recorder.finishStop();

		expect(harness.session.getSnapshot().result?.stopReason).toBe("limit");
	});

	it("建立 MediaRecorder 時依實際畫質級距設定碼率", async () => {
		// 所選 1080p，但相機只給 1280x720
		const harness = createHarness({ actual: { width: 1280, height: 720 }, storedQuality: "1080p" });

		const recorder = await openAndStart(harness);

		expect(harness.session.getSnapshot().quality).toBe("1080p");
		expect(recorder.options.videoBitsPerSecond).toBe(2_000_000);
		expect(harness.session.getSnapshot().limitMs).toBe(20 * MINUTE);

		// 上限也要跟著實際級距：15 分鐘時還不能停
		vi.advanceTimersByTime(15 * MINUTE);
		expect(recorder.stopCalls).toBe(0);
		vi.advanceTimersByTime(5 * MINUTE);
		expect(recorder.stopCalls).toBe(1);
	});

	it("停止錄影後成果含影片、字幕與檔名", async () => {
		const harness = createHarness();
		const recorder = await openAndStart(harness, "我方 0 : 0 對方");
		recorder.emitData(3);
		vi.advanceTimersByTime(65_000);
		harness.session.recordCaption("我方 1 : 0 對方");
		recorder.emitData(5);
		vi.advanceTimersByTime(5000);

		expect(recorder.timeslice).toBe(1000);
		harness.session.setCollapsed(true);
		const stopped = harness.session.stop("manual");

		// 要等 stop 事件之後才組成果、停軌道；先停軌道會讓最後一段資料遺失
		expect(harness.session.getSnapshot().phase).toBe("stopping");
		expect(harness.session.getSnapshot().result).toBeNull();
		expect(harness.callLog).toEqual(["recorder.stop"]);

		recorder.finishStop();
		await stopped;

		expect(harness.callLog).toEqual(["recorder.stop", "track.stop", "track.stop"]);
		expect(recorder.listenerCount("dataavailable")).toBe(0);
		expect(recorder.listenerCount("stop")).toBe(0);
		const snapshot = harness.session.getSnapshot();
		expect(snapshot.phase).toBe("result");
		expect(snapshot.stream).toBeNull();
		expect(snapshot.collapsed).toBe(false);
		const result = snapshot.result;
		expect(result?.blob.size).toBe(8);
		expect(result?.blob.type).toBe("video/webm");
		expect(result?.mimeType).toBe("video/webm");
		expect(result?.extension).toBe("webm");
		expect(result?.stopReason).toBe("manual");
		expect(result?.videoSaved).toBe(false);
		expect(result?.durationMs).toBe(70_000);
		expect(result?.sizeBytes).toBe(8);
		expect(result?.baseName).toBe("pickleball-20261128-0905");
		// 存檔畫面要顯示實際畫質，而停止後快照的 actual 會清掉
		expect(result?.actual).toEqual({ width: 1280, height: 720 });
		expect(result?.srt).toBe(
			[
				"1\n00:00:00,000 --> 00:01:05,000\n我方 0 : 0 對方\n",
				"2\n00:01:05,000 --> 00:01:10,000\n我方 1 : 0 對方\n",
			].join("\n"),
		);
	});

	it("影片未存檔前不能開始下一段錄影", async () => {
		const harness = createHarness();
		await openAndStart(harness);
		await stopAndFinish(harness);
		expect(harness.recorders).toHaveLength(1);

		const unsavedResult = harness.session.getSnapshot().result;
		await harness.session.start("我方 0 : 0 對方");
		expect(harness.recorders).toHaveLength(1);
		expect(harness.session.getSnapshot().result).toBe(unsavedResult);

		harness.session.markVideoSaved();
		await harness.session.start("我方 0 : 0 對方");

		expect(harness.recorders).toHaveLength(2);
		const snapshot = harness.session.getSnapshot();
		expect(snapshot.result).toBeNull();
		expect(snapshot.phase).toBe("recording");
	});

	it("放棄影片後清除成果", async () => {
		const harness = createHarness();
		await openAndStart(harness);
		await stopAndFinish(harness);
		expect(harness.session.getSnapshot().result).not.toBeNull();

		await harness.session.discard();

		const snapshot = harness.session.getSnapshot();
		expect(snapshot.result).toBeNull();
		expect(snapshot.phase).toBe("preview");
		expect(snapshot.stream).not.toBeNull();
	});

	it("錄影中或影片未存檔時註冊 beforeunload，存檔或放棄後移除", async () => {
		const harness = createHarness();
		await harness.session.openPanel();
		expect(harness.fireBeforeUnload()).toBe(false);

		await harness.session.start("我方 0 : 0 對方");
		expect(harness.fireBeforeUnload()).toBe(true);
		// 錄影中不可關閉相機
		harness.session.closeCamera();
		expect(harness.session.getSnapshot().phase).toBe("recording");
		expect(harness.streams[0].video.stop).not.toHaveBeenCalled();

		await stopAndFinish(harness);
		expect(harness.fireBeforeUnload()).toBe(true);
		// 影片未存檔也不可關閉相機（會連成果一起清掉）
		const unsaved = harness.session.getSnapshot().result;
		harness.session.closeCamera();
		expect(harness.session.getSnapshot().result).toBe(unsaved);
		expect(harness.fireBeforeUnload()).toBe(true);
		// 狀態多次變動也不可重複註冊
		harness.session.setCollapsed(true);
		harness.session.setCollapsed(false);
		expect(harness.unloadTarget.listenerCount("beforeunload")).toBe(1);

		harness.session.markVideoSaved();
		expect(harness.fireBeforeUnload()).toBe(false);
		expect(harness.unloadTarget.listenerCount("beforeunload")).toBe(0);

		await harness.session.start("我方 0 : 0 對方");
		expect(harness.fireBeforeUnload()).toBe(true);
		await stopAndFinish(harness);
		expect(harness.fireBeforeUnload()).toBe(true);

		// 放棄後重開相機要等 getUserMedia，保護必須在等待之前就解除
		const discarding = harness.session.discard();
		expect(harness.fireBeforeUnload()).toBe(false);
		expect(harness.unloadTarget.listenerCount("beforeunload")).toBe(0);
		await discarding;
		expect(harness.fireBeforeUnload()).toBe(false);
	});

	it("相機軌道被系統結束時停止錄影並標記為中斷", async () => {
		const harness = createHarness();
		const recorder = await openAndStart(harness);

		harness.streams[0].video.emit("ended");

		expect(recorder.stopCalls).toBe(1);
		recorder.finishStop();
		const snapshot = harness.session.getSnapshot();
		expect(snapshot.phase).toBe("result");
		expect(snapshot.result?.stopReason).toBe("interrupted");
		// 停止後軌道上不應殘留 ended 監聽
		expect(harness.streams[0].video.listenerCount("ended")).toBe(0);

		// 瀏覽器因所有軌道結束而自行停止錄影器：沒經過 stop()、也沒有 ended 事件
		harness.session.markVideoSaved();
		await harness.session.start("我方 2 : 0 對方");
		const selfStopped = harness.recorders[harness.recorders.length - 1];
		vi.advanceTimersByTime(5000);
		selfStopped.finishStop();

		const selfStoppedResult = harness.session.getSnapshot().result;
		expect(harness.session.getSnapshot().phase).toBe("result");
		expect(selfStoppedResult?.stopReason).toBe("interrupted");
		expect(selfStoppedResult?.durationMs).toBe(5000);
		expect(selfStoppedResult?.srt).toContain("我方 2 : 0 對方");
		expect(vi.getTimerCount()).toBe(0);

		// 停止請求後錄影器遲遲不送 stop 事件：逾時就以現有片段結案並釋放相機
		harness.session.markVideoSaved();
		await harness.session.start("我方 3 : 0 對方");
		const silent = harness.recorders[harness.recorders.length - 1];
		const silentStream = harness.streams[harness.streams.length - 1];
		silentStream.video.emit("ended");
		expect(harness.session.getSnapshot().phase).toBe("stopping");
		vi.advanceTimersByTime(STOP_EVENT_TIMEOUT_MS);

		const timedOut = harness.session.getSnapshot();
		expect(timedOut.phase).toBe("result");
		expect(timedOut.result?.stopReason).toBe("interrupted");
		expect(silentStream.video.stop).toHaveBeenCalledTimes(1);
		expect(silentStream.audio.stop).toHaveBeenCalledTimes(1);
		expect(silent.listenerCount("stop")).toBe(0);
		expect(vi.getTimerCount()).toBe(0);
	});
});
