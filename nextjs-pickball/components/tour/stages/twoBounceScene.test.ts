import { describe, expect, it } from "vitest";
import {
	BALL_RADIUS,
	BOUNCE_MARKS,
	EARLY_VOLLEY_AT,
	EARLY_VOLLEY_SERVER_X,
	GROUND_Y,
	NET_TOP_Y,
	NET_X,
	SHOT_MARKS,
	TRAIL_DOTS,
	ballPosition,
	markOpacity,
	serverX,
} from "./twoBounceScene";

const SAMPLES = Array.from({ length: 1001 }, (_, index) => index / 1000);
const BOUNCE_Y = GROUND_Y - BALL_RADIUS;
// 半場 200 單位為 22 呎，廚房（非截擊區）深 7 呎
const KITCHEN_DEPTH = (200 * 7) / 22;

function touchesGround(p: number): boolean {
	return Math.abs(ballPosition(p)[1] - BOUNCE_Y) < 1e-6;
}

describe("兩跳規則場景", () => {
	it("發球與回發球都先落地，才被下一拍擊出", () => {
		const touches = SAMPLES.filter(touchesGround);
		expect(touches).toEqual(BOUNCE_MARKS.map((mark) => mark.appearAt));

		const [serve, serviceReturn, thirdShot] = SHOT_MARKS.map((mark) => mark.appearAt);
		const [firstBounce, secondBounce] = touches;
		const order = [serve, firstBounce, serviceReturn, secondBounce, thirdShot];
		expect(order).toEqual([...new Set(order)].sort((a, b) => a - b));
	});

	it("第四拍在廚房外凌空截擊，之前沒有第三次落地", () => {
		const afterThirdShot = SAMPLES.filter((p) => p >= SHOT_MARKS[2].appearAt);
		for (const p of afterThirdShot) {
			expect(ballPosition(p)[1], `進度 ${p} 的球心高度`).toBeLessThan(BOUNCE_Y);
		}
		expect(ballPosition(1)[0]).toBeGreaterThan(NET_X + KITCHEN_DEPTH);
	});

	it("三次過網都高於網頂", () => {
		const crossings = SAMPLES.slice(1)
			.map((p, index) => [ballPosition(SAMPLES[index]), ballPosition(p)] as const)
			.filter(([before, after]) => before[0] < NET_X !== after[0] < NET_X);

		expect(crossings).toHaveLength(3);
		for (const [, y] of crossings.flat()) {
			expect(y + BALL_RADIUS).toBeLessThan(NET_TOP_Y);
		}
	});

	it("球的移動連續且不會穿過地面", () => {
		for (const [index, p] of SAMPLES.entries()) {
			const [x, y] = ballPosition(p);
			expect(y, `進度 ${p} 的球心高度`).toBeLessThanOrEqual(BOUNCE_Y + 1e-6);
			if (index === 0) continue;
			const [previousX, previousY] = ballPosition(SAMPLES[index - 1]);
			expect(Math.hypot(x - previousX, y - previousY), `進度 ${p} 的位移`).toBeLessThan(BALL_RADIUS);
		}
	});

	it("軌跡點都在球實際經過的位置上", () => {
		expect(TRAIL_DOTS.length).toBeGreaterThanOrEqual(40);
		for (const dot of TRAIL_DOTS) {
			expect([dot.x, dot.y]).toEqual(ballPosition(dot.appearAt));
		}
	});

	it("終點畫面看得到四拍編號、兩次落地與完整軌跡", () => {
		expect([SHOT_MARKS.length, BOUNCE_MARKS.length]).toEqual([4, 2]);
		for (const mark of [...SHOT_MARKS, ...BOUNCE_MARKS, ...TRAIL_DOTS]) {
			expect(markOpacity(1, mark.appearAt), `進度 ${mark.appearAt} 的標記`).toBe(1);
		}
	});

	it("犯規對照停在回發球落地之前，擊球點在廚房外", () => {
		const [firstBounce, secondBounce] = BOUNCE_MARKS;
		expect(markOpacity(EARLY_VOLLEY_AT, firstBounce.appearAt)).toBe(1);
		expect(markOpacity(EARLY_VOLLEY_AT, secondBounce.appearAt)).toBe(0);
		expect(markOpacity(EARLY_VOLLEY_AT, SHOT_MARKS[2].appearAt)).toBe(0);

		const [x, y] = ballPosition(EARLY_VOLLEY_AT);
		expect(y).toBeLessThan(BOUNCE_Y);
		expect(x).toBeLessThan(NET_X - KITCHEN_DEPTH);
		// 擊球距離與發球時相同，球拍才會剛好碰到球
		expect(x - EARLY_VOLLEY_SERVER_X).toBeCloseTo(ballPosition(0)[0] - serverX(0));
	});
});
