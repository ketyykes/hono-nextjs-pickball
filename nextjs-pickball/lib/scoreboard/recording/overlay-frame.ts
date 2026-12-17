export const OVERLAY_FRAME_RATE = 30;
export const OVERLAY_FRAME_INTERVAL_MS = 1000 / OVERLAY_FRAME_RATE;
export const OVERLAY_FRAME_TOLERANCE_MS = 4;

export interface FrameSize {
	width: number;
	height: number;
}

export function resolveCanvasSize(
	locked: boolean,
	current: FrameSize,
	source: FrameSize,
): FrameSize {
	void locked;
	void current;
	void source;
	return { width: 0, height: 0 };
}

export function fitContain(
	source: FrameSize,
	target: FrameSize,
): { x: number; y: number; width: number; height: number } | null {
	void source;
	void target;
	return null;
}

export function isOverlayFrameDue(now: number, lastDrawnAt: number | null): boolean {
	void now;
	void lastDrawnAt;
	return false;
}
