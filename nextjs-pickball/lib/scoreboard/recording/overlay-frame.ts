export const OVERLAY_FRAME_RATE = 30;
export const OVERLAY_FRAME_INTERVAL_MS = 1000 / OVERLAY_FRAME_RATE;
/** 60Hz 螢幕每兩格畫一次，rAF 時間戳有抖動，留容差才不會掉成每三格一次 */
export const OVERLAY_FRAME_TOLERANCE_MS = 4;

export interface FrameSize {
	width: number;
	height: number;
}

function hasNoSize(size: FrameSize): boolean {
	return size.width === 0 || size.height === 0;
}

/**
 * 錄影途中旋轉手機會讓影像軌寬高對調，畫布若跟著改，錄影器的輸入解析度中途改變，
 * 影片很可能失效，所以錄影中（鎖定）維持原尺寸、以黑邊呈現；
 * 預覽時不鎖定，使用者在開始錄影前轉向才不會一開始就錄出黑邊。
 */
export function resolveCanvasSize(
	locked: boolean,
	current: FrameSize | null,
	source: FrameSize,
): FrameSize | null {
	if (locked || hasNoSize(source)) return current;
	return source;
}

/** 等比例縮放並置中（不變形、不裁切）；影像尚無尺寸時回傳 null。 */
export function fitContain(
	source: FrameSize,
	target: FrameSize,
): { x: number; y: number; width: number; height: number } | null {
	if (hasNoSize(source)) return null;
	const scale = Math.min(target.width / source.width, target.height / source.height);
	const width = Math.round(source.width * scale);
	const height = Math.round(source.height * scale);
	return {
		x: Math.round((target.width - width) / 2),
		y: Math.round((target.height - height) / 2),
		width,
		height,
	};
}

/** 重畫上限為每秒 30 格：高更新率螢幕不必每個顯示畫格都重畫，擷取端本來就只取 30fps。 */
export function isOverlayFrameDue(now: number, lastDrawnAt: number | null): boolean {
	if (lastDrawnAt === null) return true;
	return now - lastDrawnAt >= OVERLAY_FRAME_INTERVAL_MS - OVERLAY_FRAME_TOLERANCE_MS;
}
