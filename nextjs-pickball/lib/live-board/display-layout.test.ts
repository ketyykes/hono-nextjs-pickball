import { describe, expect, it } from "vitest";
import { displayLayout } from "./display-layout";

describe("display-layout", () => {
	it("依場地數決定大螢幕的欄數與字級", () => {
		const layouts = Array.from({ length: 9 }, (_, courtCount) => displayLayout(courtCount));

		expect(layouts.map(({ columns }) => columns)).toEqual([1, 1, 2, 2, 2, 3, 3, 4, 4]);
		const sizes = layouts.map(({ fontSize }) => {
			const match = /^max\(16px, min\(([\d.]+)vh, ([\d.]+)vw\)\)$/.exec(fontSize);
			expect(match, fontSize).not.toBeNull();
			return [Number(match![1]), Number(match![2])];
		});
		for (const [index, [height, width]] of sizes.slice(1).entries()) {
			expect(height, `${index + 1} 面場地`).toBeLessThanOrEqual(sizes[index][0]);
			expect(width, `${index + 1} 面場地`).toBeLessThanOrEqual(sizes[index][1]);
		}
	});
});
