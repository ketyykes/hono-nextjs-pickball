import { act, configure, renderHook } from "@testing-library/react";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import type { ScoreboardState } from "@pickball/core/scoreboard/types";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { describeScoreCaption } from "@/tests/zh-text/captions";
import { createRecordingSession } from "@/lib/scoreboard/recording/session-store";
import type { RecordingSessionDeps } from "@/lib/scoreboard/recording/session-store";
import { useRecordingSession } from "./useRecordingSession";

// ---- 假媒體軌道、串流與錄影器（happy-dom 沒有 MediaRecorder 與相機） ----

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
}

class FakeTrack extends FakeTarget {
	stop = vi.fn();

	getSettings(): { width: number; height: number } {
		return { width: 1280, height: 720 };
	}
}

class FakeStream {
	readonly video = new FakeTrack();
	readonly audio = new FakeTrack();

	getTracks(): FakeTrack[] {
		return [this.video, this.audio];
	}

	getVideoTracks(): FakeTrack[] {
		return [this.video];
	}
}

class FakeRecorder extends FakeTarget {
	readonly mimeType = "video/webm";
	stopCalls = 0;

	start(): void {}

	stop(): void {
		this.stopCalls += 1;
	}

	finishStop(): void {
		this.emit("stop");
	}
}

interface Harness {
	session: ReturnType<typeof createRecordingSession>;
	streams: FakeStream[];
	recorders: FakeRecorder[];
}

function createHarness(): Harness {
	const streams: FakeStream[] = [];
	const recorders: FakeRecorder[] = [];
	const deps: RecordingSessionDeps = {
		getSupport: () => "supported",
		readQuality: () => "720p",
		writeQuality: vi.fn(),
		getUserMedia: async () => {
			const stream = new FakeStream();
			streams.push(stream);
			return stream as unknown as MediaStream;
		},
		isTypeSupported: () => true,
		createRecorder: () => {
			const recorder = new FakeRecorder();
			recorders.push(recorder);
			return recorder;
		},
		now: () => Date.now(),
		getDate: () => new Date(2026, 10, 28, 9, 5),
		setTimeout: (callback, ms) => setTimeout(callback, ms),
		clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
		addBeforeUnloadListener: () => {},
		removeBeforeUnloadListener: () => {},
		readOverlayEnabled: () => false,
		writeOverlayEnabled: vi.fn(),
		canComposite: () => true,
		createCompositor: () => ({
			stream: new FakeStream() as unknown as MediaStream,
			setContent: vi.fn(),
			setSizeLocked: vi.fn(),
			dispose: vi.fn(),
		}),
	};
	return { session: createRecordingSession(deps), streams, recorders };
}

function playingState(us: number, them: number): ScoreboardState {
	return { ...createInitialState(), status: "playing", scores: { us, them } };
}

interface OverlayHarness {
	session: ReturnType<typeof createRecordingSession>;
	compositors: Array<{ setContent: ReturnType<typeof vi.fn> }>;
}

/** 偏好為 overlayEnabled、每次建立合成器都記錄下來的工作階段 */
function createOverlayHarness(overlayEnabled: boolean): OverlayHarness {
	const compositors: OverlayHarness["compositors"] = [];
	const deps: RecordingSessionDeps = {
		getSupport: () => "supported",
		readQuality: () => "720p",
		writeQuality: vi.fn(),
		getUserMedia: async () => new FakeStream() as unknown as MediaStream,
		isTypeSupported: () => true,
		createRecorder: () => new FakeRecorder(),
		now: () => Date.now(),
		getDate: () => new Date(2026, 10, 28, 9, 5),
		setTimeout: (callback, ms) => setTimeout(callback, ms),
		clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
		addBeforeUnloadListener: () => {},
		removeBeforeUnloadListener: () => {},
		readOverlayEnabled: () => overlayEnabled,
		writeOverlayEnabled: vi.fn(),
		canComposite: () => true,
		createCompositor: () => {
			const compositor = {
				stream: new FakeStream() as unknown as MediaStream,
				setContent: vi.fn(),
				setSizeLocked: vi.fn(),
				dispose: vi.fn(),
			};
			compositors.push(compositor);
			return compositor;
		},
	};
	return { session: createRecordingSession(deps), compositors };
}

// ---- 環境 stub：visibilityState 與 Wake Lock ----

let visibility: "visible" | "hidden" = "visible";

function setVisibility(next: "visible" | "hidden"): void {
	visibility = next;
	document.dispatchEvent(new Event("visibilitychange"));
}

interface FakeSentinel {
	release: ReturnType<typeof vi.fn>;
	addEventListener: ReturnType<typeof vi.fn>;
	removeEventListener: ReturnType<typeof vi.fn>;
}

function createSentinel(): FakeSentinel {
	return { release: vi.fn(async () => {}), addEventListener: vi.fn(), removeEventListener: vi.fn() };
}

beforeEach(() => {
	vi.useFakeTimers();
	visibility = "visible";
	Object.defineProperty(document, "visibilityState", {
		configurable: true,
		get: () => visibility,
	});
});

afterEach(() => {
	configure({ reactStrictMode: false });
	vi.useRealTimers();
	vi.unstubAllGlobals();
	Reflect.deleteProperty(document, "visibilityState");
	Reflect.deleteProperty(navigator, "wakeLock");
});

/** 讓 hook 內以微任務延後的動作與 effect 跑完。 */
async function flush(): Promise<void> {
	await act(async () => {
		await Promise.resolve();
	});
}

describe("useRecordingSession", () => {
	it("中途開始錄影時第一則字幕為開始當下的比分", async () => {
		const { session, recorders } = createHarness();
		await session.openPanel();
		const { result, rerender } = renderHook(
			({ state }: { state: ScoreboardState }) => useRecordingSession(state, session),
			{ initialProps: { state: playingState(3, 2) } },
		);

		await act(async () => {
			await result.current.start();
		});
		vi.advanceTimersByTime(2000);
		rerender({ state: playingState(4, 2) });
		vi.advanceTimersByTime(1000);

		await act(async () => {
			const stopped = session.stop("manual");
			recorders[0].finishStop();
			await stopped;
		});

		const first = describeScoreCaption(playingState(3, 2));
		const second = describeScoreCaption(playingState(4, 2));
		const srt = session.getSnapshot().result?.srt ?? "";
		expect(srt.startsWith("1\n00:00:00,000 --> 00:00:02,000\n" + first)).toBe(true);
		expect(srt).toContain("2\n00:00:02,000 --> 00:00:03,000\n" + second);
		expect(srt).not.toContain("3\n");
	});

	it("未錄影時計分狀態改變不記錄字幕", async () => {
		const { session, recorders } = createHarness();
		await session.openPanel();
		const recordCaption = vi.spyOn(session, "recordCaption");
		const { result, rerender } = renderHook(
			({ state }: { state: ScoreboardState }) => useRecordingSession(state, session),
			{ initialProps: { state: playingState(0, 0) } },
		);

		rerender({ state: playingState(1, 0) });
		rerender({ state: playingState(2, 0) });
		expect(recordCaption).not.toHaveBeenCalled();

		const start = vi.spyOn(session, "start");
		await act(async () => {
			await result.current.start();
		});
		expect(start).toHaveBeenCalledWith(describeScoreCaption(playingState(2, 0)));
		vi.advanceTimersByTime(1000);
		await act(async () => {
			const stopped = session.stop("manual");
			recorders[0].finishStop();
			await stopped;
		});

		const srt = session.getSnapshot().result?.srt ?? "";
		expect(srt).toContain(describeScoreCaption(playingState(2, 0)));
		expect(srt).not.toContain(describeScoreCaption(playingState(1, 0)));
		expect(srt).not.toContain("2\n00:");
	});

	it("頁面切到背景時停止錄影並標記為中斷", async () => {
		const { session, recorders } = createHarness();
		await session.openPanel();
		const { result } = renderHook(() => useRecordingSession(playingState(0, 0), session));
		await act(async () => {
			await result.current.start();
		});
		expect(session.getSnapshot().phase).toBe("recording");

		await act(async () => {
			setVisibility("hidden");
		});
		expect(session.getSnapshot().phase).toBe("stopping");
		await act(async () => {
			recorders[0].finishStop();
		});

		expect(session.getSnapshot().result?.stopReason).toBe("interrupted");
	});

	it("元件卸載時停止錄影並保留成果", async () => {
		const { session, streams, recorders } = createHarness();
		await session.openPanel();
		await session.start(describeScoreCaption(playingState(0, 0)));
		// Strict Mode 會在掛載後立刻卸載再掛載一次，這不是真的離開頁面
		configure({ reactStrictMode: true });
		const { unmount } = renderHook(() => useRecordingSession(playingState(0, 0), session));
		await flush();
		expect(recorders[0].stopCalls).toBe(0);
		expect(session.getSnapshot().phase).toBe("recording");

		unmount();
		await flush();
		expect(recorders[0].stopCalls).toBe(1);
		await act(async () => {
			recorders[0].finishStop();
		});

		const saved = session.getSnapshot().result;
		expect(saved?.stopReason).toBe("left-page");
		expect(streams[0].video.stop).toHaveBeenCalled();
		expect(streams[0].audio.stop).toHaveBeenCalled();

		const again = renderHook(() => useRecordingSession(playingState(0, 0), session));
		expect(again.result.current.snapshot.result).toBe(saved);
	});

	it("開啟相機且頁面可見時申請螢幕常亮，關閉後釋放", async () => {
		const { session } = createHarness();
		const sentinel = createSentinel();
		const request = vi.fn(async () => sentinel);
		vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { wakeLock: { request } }));

		const { result } = renderHook(() => useRecordingSession(playingState(0, 0), session));
		await act(async () => {
			await session.openPanel();
		});
		await flush();

		expect(request).toHaveBeenCalledTimes(1);
		expect(request).toHaveBeenCalledWith("screen");
		expect(result.current.wakeLockUnavailable).toBe(false);

		// 瀏覽器在背景時自行釋放：背景中不重新申請，回到前景才重新申請
		const onReleased = sentinel.addEventListener.mock.calls[0][1] as () => void;
		onReleased();
		await act(async () => {
			setVisibility("hidden");
		});
		await flush();
		expect(request).toHaveBeenCalledTimes(1);
		await act(async () => {
			setVisibility("visible");
		});
		await flush();
		expect(request).toHaveBeenCalledTimes(2);

		await act(async () => {
			session.closeCamera();
		});
		await flush();
		expect(sentinel.release).toHaveBeenCalledTimes(1);

		// 申請被拒絕時只回報不可用，不影響相機預覽
		request.mockRejectedValueOnce(new Error("NotAllowedError"));
		await act(async () => {
			await session.openPanel();
		});
		await flush();

		expect(result.current.wakeLockUnavailable).toBe(true);
		expect(session.getSnapshot().phase).toBe("preview");

		// 關閉再重開相機時，上一輪的失敗不可殘留到新一輪申請有結果之前
		await act(async () => {
			session.closeCamera();
		});
		let resolveLate!: (value: FakeSentinel) => void;
		request.mockReturnValueOnce(
			new Promise<FakeSentinel>((resolve) => {
				resolveLate = resolve;
			}),
		);
		await act(async () => {
			await session.openPanel();
		});
		await flush();

		expect(result.current.wakeLockUnavailable).toBe(false);

		// 申請還沒回來就關了相機：晚到的 sentinel 必須立刻釋放，不能一直鎖著螢幕
		await act(async () => {
			session.closeCamera();
		});
		const lateSentinel = createSentinel();
		await act(async () => {
			resolveLate(lateSentinel);
		});
		await flush();
		expect(lateSentinel.release).toHaveBeenCalledTimes(1);
	});

	it("影片顯示比分開啟時計分狀態改變會更新比分條", async () => {
		const { session, compositors } = createOverlayHarness(true);
		await session.openPanel();
		const { rerender } = renderHook(
			({ state }: { state: ScoreboardState }) => useRecordingSession(state, session),
			{ initialProps: { state: playingState(0, 0) } },
		);

		expect(compositors).toHaveLength(1);
		const setContent = compositors[0].setContent;
		const firstContent = setContent.mock.calls.at(-1)?.[0];
		expect(firstContent?.us.score).toBe(0);
		expect(firstContent?.us.label).toBe("我方");
		expect(firstContent?.them.label).toBe("對方");

		rerender({ state: playingState(1, 0) });
		expect(setContent.mock.calls.at(-1)?.[0]?.us.score).toBe(1);
	});

	it("影片顯示比分關閉時不產生比分條內容", async () => {
		const { session, compositors } = createOverlayHarness(false);
		await session.openPanel();
		const setOverlayContent = vi.spyOn(session, "setOverlayContent");
		const { rerender } = renderHook(
			({ state }: { state: ScoreboardState }) => useRecordingSession(state, session),
			{ initialProps: { state: playingState(0, 0) } },
		);

		rerender({ state: playingState(1, 0) });
		rerender({ state: playingState(2, 1) });

		expect(setOverlayContent).not.toHaveBeenCalled();
		expect(compositors).toHaveLength(0);
	});
});
