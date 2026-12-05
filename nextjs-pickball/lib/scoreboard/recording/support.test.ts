import { describe, it, expect } from "vitest";
import { RECORDING_SUPPORT_MESSAGES } from "@/tests/zh-text/recording-support";
import { detectRecordingSupport } from "./support";

const fullEnv = {
	isSecureContext: true,
	hasGetUserMedia: true,
	hasMediaRecorder: true,
};

describe("detectRecordingSupport", () => {
	it("非安全連線時判定為不支援並說明需改用 HTTPS", () => {
		expect(detectRecordingSupport({ ...fullEnv, isSecureContext: false })).toBe(
			"insecure-context",
		);
		// 非安全連線優先於缺 API：判定順序的第一條
		expect(
			detectRecordingSupport({
				isSecureContext: false,
				hasGetUserMedia: false,
				hasMediaRecorder: false,
			}),
		).toBe("insecure-context");
		expect(RECORDING_SUPPORT_MESSAGES["insecure-context"]).toBe(
			"錄影需要安全連線（https），請改用正式網址開啟",
		);
	});

	it("缺少相機 API 或 MediaRecorder 時判定為瀏覽器不支援", () => {
		expect(detectRecordingSupport({ ...fullEnv, hasGetUserMedia: false })).toBe(
			"unsupported-browser",
		);
		expect(detectRecordingSupport({ ...fullEnv, hasMediaRecorder: false })).toBe(
			"unsupported-browser",
		);
		expect(RECORDING_SUPPORT_MESSAGES["unsupported-browser"]).toBe(
			"此瀏覽器不支援錄影，請改用 Safari 或 Chrome 開啟",
		);
	});

	it("安全連線且相機 API 與 MediaRecorder 皆可用時判定為支援", () => {
		expect(detectRecordingSupport(fullEnv)).toBe("supported");
	});
});
