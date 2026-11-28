export interface Point {
	x: number;
	y: number;
}

export interface Size {
	width: number;
	height: number;
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(Math.max(value, min), max);
}

/**
 * 把懸浮框左上角限制在視窗內，使整個懸浮框完整可見。
 * 懸浮框比視窗大時上限會是負數，此時貼齊 0，避免座標跑到畫面外。
 */
export function clampPosition(position: Point, box: Size, viewport: Size): Point {
	const maxX = Math.max(0, viewport.width - box.width);
	const maxY = Math.max(0, viewport.height - box.height);
	return {
		x: clamp(position.x, 0, maxX),
		y: clamp(position.y, 0, maxY),
	};
}
