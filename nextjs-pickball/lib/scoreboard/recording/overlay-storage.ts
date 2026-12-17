import { RECORDING_OVERLAY_KEY, hasLocalStorage } from "../storage-keys";

// 用字串而非布林，日後要加第三種狀態（例如比分條位置）時不必改 key
const OVERLAY_ON = "on";
const OVERLAY_OFF = "off";

/** 讀取「影片顯示比分」偏好；沒存過、值無效或 localStorage 不可用時回 false。 */
export function readOverlayEnabled(): boolean {
	if (!hasLocalStorage()) return false;
	try {
		return localStorage.getItem(RECORDING_OVERLAY_KEY) === OVERLAY_ON;
	} catch {
		return false;
	}
}

/** 寫入「影片顯示比分」偏好；localStorage 不可用或寫入失敗時靜默忽略（只是介面偏好）。 */
export function writeOverlayEnabled(enabled: boolean): void {
	if (!hasLocalStorage()) return;
	try {
		localStorage.setItem(RECORDING_OVERLAY_KEY, enabled ? OVERLAY_ON : OVERLAY_OFF);
	} catch {
		// 配額已滿或私密模式：偏好存不了不影響錄影
	}
}
