import { afterEach, describe, expect, it, vi } from "vitest";
import { isValidElement, type ReactNode } from "react";
import { render } from "@testing-library/react";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";

// 段落是 server component，rows 會經 RSC 序列化傳給 client 的 ComparisonTable。
// React 在開發模式會檢查「陣列裡的元素」有沒有 key（不論之後是否被 map 渲染），
// 缺 key 時每張表在瀏覽器 console 報一次「Each child in a list should have a unique "key" prop」。
// happy-dom 的一般渲染不經過 RSC 序列化、看不到這個警告，所以直接檢查傳給表格的 rows。
const capturedRows: ReactNode[][][] = [];

vi.mock("./shared/ComparisonTable", () => ({
	ComparisonTable: ({ rows }: { rows: ReactNode[][] }) => {
		capturedRows.push(rows);
		return null;
	},
}));

const { CourtSection } = await import("./CourtSection");
const { MaterialsSection } = await import("./MaterialsSection");
const { SpecsSection } = await import("./SpecsSection");
const { TwMarketSection } = await import("./TwMarketSection");

const SECTIONS = [
	["CourtSection", CourtSection],
	["MaterialsSection", MaterialsSection],
	["SpecsSection", SpecsSection],
	["TwMarketSection", TwMarketSection],
] as const;

function cellsWithoutKey(rows: ReactNode[][]): string[] {
	const problems: string[] = [];
	rows.forEach((row, rowIndex) => {
		row.forEach((cell, cellIndex) => {
			if (isValidElement(cell) && cell.key === null) {
				problems.push(`row ${rowIndex} cell ${cellIndex}`);
			}
		});
	});
	return problems;
}

afterEach(() => {
	capturedRows.length = 0;
	resetTestLocale();
});

describe("指南比較表的 rows 元素", () => {
	for (const locale of ["zh-TW", "en"] as const) {
		for (const [name, Section] of SECTIONS) {
			it(`${locale} 語系的 ${name} 傳給比較表的每個元素儲存格都帶 key`, () => {
				setTestLocale(locale);
				render(<Section />);
				expect(capturedRows, "應攔到一次 ComparisonTable 的 rows").toHaveLength(1);
				expect(cellsWithoutKey(capturedRows[0])).toEqual([]);
			});
		}
	}
});
