import { describe, it, expect } from "vitest";
import { fitContain, isOverlayFrameDue, resolveCanvasSize } from "./overlay-frame";

describe("overlay frame", () => {
	it("預覽時畫布跟隨鏡頭影像尺寸，錄影中維持鎖定的尺寸", () => {
		const current = { width: 1280, height: 720 };
		const rotated = { width: 720, height: 1280 };

		expect(resolveCanvasSize(false, current, rotated)).toEqual({ width: 720, height: 1280 });
		expect(resolveCanvasSize(true, current, rotated)).toEqual({ width: 1280, height: 720 });
		expect(resolveCanvasSize(false, current, { width: 0, height: 0 })).toEqual({
			width: 1280,
			height: 720,
		});
		// 還沒採用過影像的實際尺寸：沒有可維持的尺寸，鎖定也要等第一個畫格
		expect(resolveCanvasSize(true, null, rotated)).toEqual({ width: 720, height: 1280 });
		expect(resolveCanvasSize(true, null, { width: 0, height: 0 })).toBeNull();
	});

	it("鏡頭影像與畫布比例不同時等比例縮放置中", () => {
		const canvas = { width: 1280, height: 720 };

		expect(fitContain({ width: 1280, height: 720 }, canvas)).toEqual({
			x: 0,
			y: 0,
			width: 1280,
			height: 720,
		});
		expect(fitContain({ width: 720, height: 1280 }, canvas)).toEqual({
			x: 438,
			y: 0,
			width: 405,
			height: 720,
		});
		// 受寬度限制的方向：橫向影像放進直向畫布，上下留白
		expect(fitContain({ width: 1280, height: 720 }, { width: 720, height: 1280 })).toEqual({
			x: 0,
			y: 438,
			width: 720,
			height: 405,
		});
		expect(fitContain({ width: 0, height: 0 }, canvas)).toBeNull();
	});

	it("重畫以每秒 30 格為上限", () => {
		expect(isOverlayFrameDue(123, null)).toBe(true);
		expect(isOverlayFrameDue(1008.3, 1000)).toBe(false);
		expect(isOverlayFrameDue(1016.7, 1000)).toBe(false);
		expect(isOverlayFrameDue(1025, 1000)).toBe(false);
		expect(isOverlayFrameDue(1033.3, 1000)).toBe(true);
	});
});
