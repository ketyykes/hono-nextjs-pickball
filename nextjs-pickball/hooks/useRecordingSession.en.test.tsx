import { act, renderHook } from "@testing-library/react";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import type { ScoreboardState } from "@pickball/core/scoreboard/types";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import en from "@/messages/en.json";
import { createRecordingSession } from "@/lib/scoreboard/recording/session-store";
import type { CompositorLike, RecordingSessionDeps } from "@/lib/scoreboard/recording/session-store";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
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

	start(): void {}

	stop(): void {}

	finishStop(): void {
		this.emit("stop");
	}
}

interface FakeCompositor extends CompositorLike {
	setContent: Mock<CompositorLike["setContent"]>;
	setSizeLocked: Mock<CompositorLike["setSizeLocked"]>;
	dispose: Mock<CompositorLike["dispose"]>;
}

function createHarness(overlayEnabled = false) {
	const recorders: FakeRecorder[] = [];
	const compositors: FakeCompositor[] = [];
	const deps: RecordingSessionDeps = {
		getSupport: () => "supported",
		readQuality: () => "720p",
		writeQuality: vi.fn(),
		getUserMedia: async () => new FakeStream() as unknown as MediaStream,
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
		readOverlayEnabled: () => overlayEnabled,
		writeOverlayEnabled: vi.fn(),
		canComposite: () => true,
		createCompositor: () => {
			const compositor: FakeCompositor = {
				stream: new FakeStream() as unknown as MediaStream,
				setContent: vi.fn(),
				setSizeLocked: vi.fn(),
				dispose: vi.fn(),
			};
			compositors.push(compositor);
			return compositor;
		},
	};
	return { session: createRecordingSession(deps), recorders, compositors };
}

function singlesState(us: number, them: number): ScoreboardState {
	return {
		...createInitialState(),
		status: "playing",
		mode: "singles",
		servingTeam: "us",
		serverNumber: 1,
		scores: { us, them },
	};
}

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
});

describe("useRecordingSession 英文字幕", () => {
	it("英文語系開始錄影時字幕為英文", async () => {
		setTestLocale("en");
		const { session, recorders } = createHarness();
		await session.openPanel();
		const { result, rerender } = renderHook(
			({ state }: { state: ScoreboardState }) => useRecordingSession(state, session),
			{ initialProps: { state: singlesState(3, 2) } },
		);

		await act(async () => {
			await result.current.start();
		});
		vi.advanceTimersByTime(2000);
		rerender({ state: singlesState(4, 2) });
		vi.advanceTimersByTime(1000);

		await act(async () => {
			const stopped = session.stop("manual");
			recorders[0].finishStop();
			await stopped;
		});

		const srt = session.getSnapshot().result?.srt ?? "";
		expect(srt).toContain("1\n00:00:00,000 --> 00:00:02,000\nUs 3 : 2 Them\nOur serve · Left court");
		expect(srt).toContain("2\n00:00:02,000 --> 00:00:03,000\nUs 4 : 2 Them\nOur serve · Right court");
		expect(en.recording.caption.score).toBe("Us {us} : {them} Them");
		expect(srt).not.toMatch(CJK_PATTERN);
	});

	it("錄影途中切換語系時字幕維持開始錄影時的語系", async () => {
		setTestLocale("en");
		const { session, recorders } = createHarness();
		await session.openPanel();
		const { result, rerender } = renderHook(
			({ state }: { state: ScoreboardState }) => useRecordingSession(state, session),
			{ initialProps: { state: singlesState(3, 2) } },
		);

		await act(async () => {
			await result.current.start();
		});
		vi.advanceTimersByTime(2000);

		// 語系在錄影途中改變：字幕仍須沿用開始錄影當下的翻譯
		setTestLocale("zh-TW");
		rerender({ state: singlesState(4, 2) });
		vi.advanceTimersByTime(1000);

		await act(async () => {
			const stopped = session.stop("manual");
			recorders[0].finishStop();
			await stopped;
		});

		const srt = session.getSnapshot().result?.srt ?? "";
		expect(srt).not.toMatch(CJK_PATTERN);
		expect(srt).toContain("2\n00:00:02,000 --> 00:00:03,000\nUs 4 : 2 Them\nOur serve · Right court");
	});
});

describe("useRecordingSession 英文比分條", () => {
	it("英文語系的比分條以 Us 與 Them 為隊名", async () => {
		setTestLocale("en");
		const { session, compositors } = createHarness(true);
		await session.openPanel();
		const finished: ScoreboardState = {
			...singlesState(11, 5),
			status: "finished",
			winner: "us",
		};
		renderHook(() => useRecordingSession(finished, session));

		const content = compositors[0].setContent.mock.calls.at(-1)?.[0];
		expect(content?.us.label).toBe("Us");
		expect(content?.them.label).toBe("Them");
		expect(content?.winnerText).toBe("WIN");
		expect(content?.us.marker).toBe("winner");
	});

	it("錄影途中切換語系時比分條維持開始錄影時的語系", async () => {
		setTestLocale("en");
		const { session, compositors } = createHarness(true);
		await session.openPanel();
		const { result, rerender } = renderHook(
			({ state }: { state: ScoreboardState }) => useRecordingSession(state, session),
			{ initialProps: { state: singlesState(3, 2) } },
		);

		// 預覽中換語系並換比分：內容跟著最新語系
		setTestLocale("zh-TW");
		rerender({ state: singlesState(3, 3) });
		expect(compositors[0].setContent.mock.calls.at(-1)?.[0]?.us.label).toBe("我方");

		// 換回英文換比分後，再換成中文但沿用同一個 state 物件：內容 effect 不會重跑，
		// 合成器裡仍是英文，必須靠開始錄影前的補送才會是中文
		setTestLocale("en");
		const sameState = singlesState(4, 3);
		rerender({ state: sameState });
		expect(compositors[0].setContent.mock.calls.at(-1)?.[0]?.us.label).toBe("Us");
		setTestLocale("zh-TW");
		rerender({ state: sameState });

		await act(async () => {
			await result.current.start();
		});
		const { setContent, setSizeLocked } = compositors[0];
		const lockedAt = setSizeLocked.mock.invocationCallOrder[0];
		const beforeLock = setContent.mock.calls.filter(
			(_call, index) => setContent.mock.invocationCallOrder[index] < lockedAt,
		);
		expect(beforeLock.at(-1)?.[0]?.us.label).toBe("我方");
		expect(beforeLock.at(-1)?.[0]?.them.label).toBe("對方");

		setTestLocale("en");
		rerender({ state: singlesState(4, 2) });

		const content = compositors[0].setContent.mock.calls.at(-1)?.[0];
		expect(content?.us.score).toBe(4);
		expect(content?.us.label).toBe("我方");
		expect(content?.them.label).toBe("對方");
	});
});
