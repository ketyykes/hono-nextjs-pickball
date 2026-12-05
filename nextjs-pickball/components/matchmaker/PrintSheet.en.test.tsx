// components/matchmaker/PrintSheet.en.test.tsx
import { afterEach, describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { PrintSheet } from "./PrintSheet";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import type { ExportCourt, ExportScene, ExportTile } from "@/lib/matchmaker/export-scene";

function buildTile(name: string, teamIndex: 0 | 1, row: number, column: number): ExportTile {
	return { name, teamIndex, row, column, colorFrom: "#0E6B63", colorTo: "#134E4A", textColor: "#FFFFFF" };
}

function buildCourt(courtNumber: number): ExportCourt {
	return {
		courtNumber,
		// 與列印版標題刻意不同：列印版的「Court N」取自自己的翻譯與場地編號，不沿用畫布的標示。
		label: `Canvas label ${courtNumber}`,
		statusText: "Not finished",
		blockHeight: 144,
		tiles: [buildTile("Alex", 0, 0, 0), buildTile("Sam", 1, 0, 1)],
	};
}

function buildScene(courtNumbers: readonly number[]): ExportScene {
	return {
		background: "#FFFFFF",
		width: 800,
		height: 300,
		title: "Pickleball Matchmaker · Round 1 · Singles",
		courts: courtNumbers.map(buildCourt),
	};
}

describe("PrintSheet（英文語系）", () => {
	afterEach(() => {
		resetTestLocale();
	});

	it("英文語系的列印版場地與隊伍標題為英文", () => {
		setTestLocale("en");

		const { container } = render(<PrintSheet scene={buildScene([1, 2])} />);

		const courtHeadings = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
		expect(courtHeadings).toEqual(["Court 1", "Court 2"]);
		for (const courtNumber of [1, 2]) {
			const court = screen.getByTestId(`print-court-${courtNumber}`);
			const teamHeadings = within(court)
				.getAllByRole("heading", { level: 3 })
				.map((heading) => heading.textContent);
			expect(teamHeadings).toEqual(["Team 1", "Team 2"]);
		}
		expect(container.textContent ?? "").not.toMatch(CJK_PATTERN);
	});

	it("英文語系的列印版場地標題取自場地編號而非位置", () => {
		setTestLocale("en");

		render(<PrintSheet scene={buildScene([3, 7])} />);

		const courtHeadings = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
		expect(courtHeadings).toEqual(["Court 3", "Court 7"]);
	});
});
