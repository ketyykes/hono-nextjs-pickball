import { describe, expect, it } from "vitest";
import { qrMatrix } from "./qr";

const BORDER = 2;
// 假分享碼（43 字元，格式與正式的相同但不是真實值）。
const URL = "https://example.test/zh-TW/live#AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

/** 以左上角座標檢查 7x7 定位圖形：外框全黑、次外圈全白、中心 3x3 全黑。 */
function hasFinderPattern(matrix: boolean[][], top: number, left: number): boolean {
	for (let row = 0; row < 7; row++) {
		for (let col = 0; col < 7; col++) {
			const onOuter = row === 0 || row === 6 || col === 0 || col === 6;
			const inCenter = row >= 2 && row <= 4 && col >= 2 && col <= 4;
			const expected = onOuter || inCenter;
			if (matrix[top + row][left + col] !== expected) return false;
		}
	}
	return true;
}

describe("qrMatrix", () => {
	it("看板連結的 QR 矩陣為正方形且三個角有定位圖形", () => {
		const matrix = qrMatrix(URL);
		const size = matrix.length;

		// 正方形，且邊長 = 4 × 版本 + 17 + 兩側靜區
		expect(matrix.every((row) => row.length === size)).toBe(true);
		const modules = size - BORDER * 2;
		expect((modules - 17) % 4).toBe(0);
		const version = (modules - 17) / 4;
		expect(version).toBeGreaterThanOrEqual(1);
		expect(version).toBeLessThanOrEqual(40);

		// 靜區全白
		expect(matrix[0].every((cell) => cell === false)).toBe(true);
		expect(matrix[size - 1].every((cell) => cell === false)).toBe(true);
		expect(matrix.every((row) => row[0] === false && row[size - 1] === false)).toBe(true);

		// 左上、右上、左下三個角有定位圖形
		const far = size - BORDER - 7;
		expect(hasFinderPattern(matrix, BORDER, BORDER)).toBe(true);
		expect(hasFinderPattern(matrix, BORDER, far)).toBe(true);
		expect(hasFinderPattern(matrix, far, BORDER)).toBe(true);

		// 右下角沒有定位圖形
		expect(hasFinderPattern(matrix, far, far)).toBe(false);

		// 同一輸入的結果固定
		expect(qrMatrix(URL)).toEqual(matrix);
	});
});
