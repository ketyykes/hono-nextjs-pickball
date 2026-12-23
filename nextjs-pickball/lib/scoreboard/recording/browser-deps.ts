// lib/scoreboard/recording/browser-deps.ts
//
// 【例外層】本檔是本 workspace TDD 規則的例外層，不走「先紅燈單元測試」——原因：
// 本檔只是把真實的 navigator.mediaDevices、MediaRecorder、window 事件、performance.now 與
// 計時器逐一轉接成 session-store 的 deps，沒有網域分支（僅 getRecordingSession 的延遲單例判斷；狀態轉換與時間上限都在
// session-store.ts，已用假 deps 以單元測試覆蓋）。happy-dom 沒有 MediaRecorder 與
// mediaDevices，硬測只會驗證「我呼叫了我自己寫的呼叫」，沒有意義。
// 改以 E2E 驗收（Chromium 假攝影機的錄影 spec），確認真的錄得出非空影片。
//
// Cloudflare Workers（OpenNext）部署注意：本檔所有瀏覽器 API 呼叫 MUST 只在函式內部觸發，
// 模組層級零觸碰，否則 SSR／prerender 階段會在 workerd 內炸掉。

import { createOverlayCompositor } from "./overlay-compositor";
import { readOverlayEnabled, writeOverlayEnabled } from "./overlay-storage";
import { readRecordingQuality, writeRecordingQuality } from "./quality-storage";
import { createRecordingSession } from "./session-store";
import type { RecordingSession, RecordingSessionDeps } from "./session-store";
import { detectRecordingSupport } from "./support";

export function createBrowserDeps(): RecordingSessionDeps {
	return {
		getSupport: () =>
			detectRecordingSupport({
				isSecureContext: window.isSecureContext,
				hasGetUserMedia: typeof navigator.mediaDevices?.getUserMedia === "function",
				hasMediaRecorder: typeof MediaRecorder !== "undefined",
			}),
		readQuality: readRecordingQuality,
		writeQuality: writeRecordingQuality,
		getUserMedia: (constraints) => navigator.mediaDevices.getUserMedia(constraints),
		isTypeSupported: (type) => MediaRecorder.isTypeSupported(type),
		createRecorder: (stream, options) => new MediaRecorder(stream, options),
		now: () => performance.now(),
		getDate: () => new Date(),
		setTimeout: (callback, ms) => window.setTimeout(callback, ms),
		clearTimeout: (handle) => window.clearTimeout(handle as number),
		addBeforeUnloadListener: (listener) => window.addEventListener("beforeunload", listener),
		removeBeforeUnloadListener: (listener) => window.removeEventListener("beforeunload", listener),
		readOverlayEnabled,
		writeOverlayEnabled,
		canComposite: () =>
			typeof HTMLCanvasElement !== "undefined" &&
			typeof HTMLCanvasElement.prototype.captureStream === "function",
		createCompositor: createOverlayCompositor,
	};
}

let instance: RecordingSession | null = null;

/** 第一次呼叫才建立；模組層級的單一實例才能撐過計分板卸載。 */
export function getRecordingSession(): RecordingSession {
	if (!instance) instance = createRecordingSession(createBrowserDeps());
	return instance;
}
