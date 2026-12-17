"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import type { ScoreboardState } from "@pickball/core/scoreboard/types";
import { getRecordingSession } from "@/lib/scoreboard/recording/browser-deps";
import { describeScoreCaption } from "@/lib/scoreboard/recording/captions";
import { buildScoreOverlayContent, type OverlayTexts } from "@/lib/scoreboard/recording/score-overlay";
import type { RecordingSession, RecordingSnapshot } from "@/lib/scoreboard/recording/session-store";

type CaptionTranslator = ReturnType<typeof useTranslations<"recording.caption">>;

interface UseRecordingSessionResult {
	snapshot: RecordingSnapshot;
	/** 錄影工作階段本體：開關相機、停止、存檔等動作都直接呼叫它 */
	session: RecordingSession;
	/** 以呼叫當下最新的計分狀態產生第一則字幕並開始錄影 */
	start: () => Promise<void>;
	/** 相機開啟卻無法保持螢幕常亮（不支援或申請被拒）；不影響錄影 */
	wakeLockUnavailable: boolean;
}

// 訂閱模組層級的錄影工作階段，並接上只有 React 端才知道的事：計分狀態變化（字幕）、
// 頁面可見性（中斷）、螢幕常亮與元件卸載。工作階段本身不隨元件卸載而消失。
// session 參數只供測試注入假工作階段，正式使用不傳。
export function useRecordingSession(
	state: ScoreboardState,
	session: RecordingSession = getRecordingSession(),
): UseRecordingSessionResult {
	// 工作階段在未開啟時快照穩定且不碰瀏覽器 API，server 端直接用同一個快照即可
	const snapshot = useSyncExternalStore(
		session.subscribe,
		session.getSnapshot,
		session.getSnapshot,
	);
	const phase = snapshot.phase;
	const cameraOn = snapshot.stream !== null;
	const isRecording = phase === "recording";

	const stateRef = useRef(state);
	useEffect(() => {
		stateRef.current = state;
	});

	// SRT 是一整份檔案，不能前半中文後半英文：開始錄影時才把當下的翻譯函式存起來，
	// 之後每則字幕都用它翻，錄影途中語系改變也不受影響；下一段錄影才換新的
	const t = useTranslations("recording.caption");
	const translatorRef = useRef<CaptionTranslator>(t);
	const latestTranslatorRef = useRef<CaptionTranslator>(t);
	useEffect(() => {
		latestTranslatorRef.current = t;
	});

	// 比分條的文字與字幕同理：開始錄影時鎖定語系，同一段影片不會前半中文後半英文
	const tScoreboard = useTranslations("scoreboard");
	const tOverlay = useTranslations("recording.overlay");
	const overlayTexts: OverlayTexts = {
		teamUs: tScoreboard("teams.us"),
		teamThem: tScoreboard("teams.them"),
		missingPlayer: tScoreboard("missingPlayer"),
		winner: tOverlay("winner"),
		pair: (first, second) => tOverlay("pair", { first, second }),
	};
	const latestOverlayTextsRef = useRef<OverlayTexts>(overlayTexts);
	const lockedOverlayTextsRef = useRef<OverlayTexts>(overlayTexts);
	useEffect(() => {
		latestOverlayTextsRef.current = overlayTexts;
	});

	const overlayActive = snapshot.overlayEnabled && snapshot.overlayAvailable && cameraOn;
	const isCaptureLive = phase === "recording" || phase === "stopping";

	// 預覽時用最新語系、錄影中用開始時鎖定的語系；關閉比分條時完全不組內容
	useEffect(() => {
		if (!overlayActive) return;
		const texts = isCaptureLive ? lockedOverlayTextsRef.current : latestOverlayTextsRef.current;
		session.setOverlayContent(buildScoreOverlayContent(state, texts));
	}, [state, isCaptureLive, overlayActive, session]);

	const buildCaption = useCallback((captionState: ScoreboardState): string => {
		const translate = translatorRef.current;
		return describeScoreCaption(captionState)
			.map((descriptor) => translate(descriptor.key, descriptor.params))
			.join("\n");
	}, []);

	// 只在錄影中記錄：錄影前的比分變化不屬於影片。重複文字由工作階段略過，
	// 所以開始錄影當下（phase 剛變為 recording）再記一次不會多出字幕
	useEffect(() => {
		if (phase !== "recording") return;
		session.recordCaption(buildCaption(state));
	}, [state, phase, session, buildCaption]);

	const start = useCallback(async () => {
		translatorRef.current = latestTranslatorRef.current;
		lockedOverlayTextsRef.current = latestOverlayTextsRef.current;
		// 開始錄影後第一格就要是鎖定語系的文字：此時 phase 還是 preview，
		// 上面的 effect 會用最新語系，所以先在 session.start 之前以鎖定的文字送一次
		const current = session.getSnapshot();
		if (current.overlayEnabled && current.overlayAvailable && current.stream !== null) {
			session.setOverlayContent(
				buildScoreOverlayContent(stateRef.current, lockedOverlayTextsRef.current),
			);
		}
		await session.start(buildCaption(stateRef.current));
	}, [session, buildCaption]);

	// iPhone 切換 App 或鎖定螢幕會停掉相機，繼續錄只會得到凍結或黑畫面
	useEffect(() => {
		if (!isRecording) return;
		const onVisibilityChange = (): void => {
			if (document.visibilityState === "hidden") void session.stop("interrupted");
		};
		document.addEventListener("visibilitychange", onVisibilityChange);
		return () => {
			document.removeEventListener("visibilitychange", onVisibilityChange);
		};
	}, [isRecording, session]);

	const [wakeLockFailed, setWakeLockFailed] = useState(false);
	useEffect(() => {
		if (!cameraOn) return;
		let cancelled = false;
		let requesting = false;
		let sentinel: WakeLockSentinel | null = null;

		const onSentinelReleased = (): void => {
			// 頁面進入背景時瀏覽器會自行釋放；清掉參照，回到前景才會重新申請
			sentinel = null;
		};

		const acquire = async (): Promise<void> => {
			if (sentinel || requesting || document.visibilityState !== "visible") return;
			if (!navigator.wakeLock) {
				setWakeLockFailed(true);
				return;
			}
			requesting = true;
			try {
				const acquired = await navigator.wakeLock.request("screen");
				if (cancelled) {
					void acquired.release();
					return;
				}
				sentinel = acquired;
				acquired.addEventListener("release", onSentinelReleased);
				setWakeLockFailed(false);
			} catch {
				if (!cancelled) setWakeLockFailed(true);
			} finally {
				requesting = false;
			}
		};

		const onVisibilityChange = (): void => {
			void acquire();
		};
		document.addEventListener("visibilitychange", onVisibilityChange);
		void acquire();

		return () => {
			cancelled = true;
			document.removeEventListener("visibilitychange", onVisibilityChange);
			sentinel?.removeEventListener("release", onSentinelReleased);
			void sentinel?.release();
			sentinel = null;
			// 相機關閉時清掉失敗旗標，上一輪的失敗不可帶到下一輪
			setWakeLockFailed(false);
		};
	}, [cameraOn]);

	// 卸載才離開計分板。React Strict Mode 會在掛載後立刻卸載再掛載一次，
	// 所以延到微任務再判斷：同一個 commit 內若又掛載回來就不是真的離開，不能停錄影或關相機
	const mountedRef = useRef(false);
	useEffect(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
			void Promise.resolve().then(() => {
				if (!mountedRef.current) void session.leavePage();
			});
		};
	}, [session]);

	return { snapshot, session, start, wakeLockUnavailable: cameraOn && wakeLockFailed };
}
