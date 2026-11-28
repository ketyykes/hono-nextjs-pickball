import { describe, it, expect } from "vitest";
import { clampPosition } from "./drag-bounds";

describe("clampPosition", () => {
	it("拖曳位置限制在視窗內", () => {
		const box = { width: 200, height: 120 };
		const viewport = { width: 390, height: 844 };

		expect(clampPosition({ x: -50, y: 900 }, box, viewport)).toEqual({ x: 0, y: 724 });
		expect(clampPosition({ x: 300, y: 10 }, box, viewport)).toEqual({ x: 190, y: 10 });
		expect(clampPosition({ x: 100, y: 400 }, box, viewport)).toEqual({ x: 100, y: 400 });
		expect(clampPosition({ x: 10, y: -30 }, box, viewport)).toEqual({ x: 10, y: 0 });

		// 懸浮框比視窗還大時貼齊左上角，不出現負座標
		expect(clampPosition({ x: 50, y: 50 }, { width: 500, height: 900 }, viewport)).toEqual({
			x: 0,
			y: 0,
		});
	});
});
