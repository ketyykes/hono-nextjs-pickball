import { RECORDING_QUALITY_KEY, hasLocalStorage } from "../storage-keys";
import {
	DEFAULT_RECORDING_QUALITY,
	RECORDING_QUALITIES,
	type RecordingQuality,
} from "./quality";

function isRecordingQuality(value: string | null): value is RecordingQuality {
	return RECORDING_QUALITIES.some((quality) => quality === value);
}

/** 讀取上次選擇的畫質；沒存過、值無效或 localStorage 不可用時回 720p。 */
export function readRecordingQuality(): RecordingQuality {
	if (!hasLocalStorage()) return DEFAULT_RECORDING_QUALITY;
	try {
		const raw = localStorage.getItem(RECORDING_QUALITY_KEY);
		return isRecordingQuality(raw) ? raw : DEFAULT_RECORDING_QUALITY;
	} catch {
		return DEFAULT_RECORDING_QUALITY;
	}
}

/** 寫入畫質偏好；localStorage 不可用或寫入失敗時靜默忽略（只是介面偏好）。 */
export function writeRecordingQuality(quality: RecordingQuality): void {
	if (!hasLocalStorage()) return;
	try {
		localStorage.setItem(RECORDING_QUALITY_KEY, quality);
	} catch {
		// 配額已滿或私密模式：偏好存不了不影響錄影
	}
}
