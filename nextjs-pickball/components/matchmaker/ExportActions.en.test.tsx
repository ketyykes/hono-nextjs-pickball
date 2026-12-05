// components/matchmaker/ExportActions.en.test.tsx
import { afterEach, describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ExportActions } from "./ExportActions";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import type { ExportScene } from "@/lib/matchmaker/export-scene";

function buildScene(): ExportScene {
	return {
		background: "#FFFFFF",
		width: 800,
		height: 300,
		title: "Pickleball Matchmaker · Round 1 · Singles",
		courts: [
			{
				courtNumber: 1,
				label: "Court 1",
				statusText: "Not finished",
				blockHeight: 144,
				tiles: [
					{ name: "Alex", teamIndex: 0, row: 0, column: 0, colorFrom: "#0E6B63", colorTo: "#134E4A", textColor: "#FFFFFF" },
					{ name: "Sam", teamIndex: 1, row: 0, column: 1, colorFrom: "#7C2D12", colorTo: "#F97316", textColor: "#FFFFFF" },
				],
			},
		],
	};
}

describe("ExportActions（英文語系）", () => {
	afterEach(() => {
		resetTestLocale();
	});

	it("英文語系的匯出按鈕、停用說明與列印被阻擋提示為英文", async () => {
		setTestLocale("en");

		const noRound = render(<ExportActions scene={null} fileName="round-1.jpg" exportJpg={vi.fn()} />);
		const exportButton = screen.getByRole("button", { name: "Export JPG" }) as HTMLButtonElement;
		const printButton = screen.getByRole("button", { name: "Print PDF" }) as HTMLButtonElement;
		expect(exportButton.disabled).toBe(true);
		expect(printButton.disabled).toBe(true);
		expect(screen.getByText(en.matchmakerExport.noRound)).not.toBeNull();
		expect(noRound.container.textContent ?? "").not.toMatch(CJK_PATTERN);
		noRound.unmount();

		const printer = vi.fn(() => {
			throw new Error("blocked");
		});
		const user = userEvent.setup();
		const withRound = render(
			<ExportActions scene={buildScene()} fileName="round-1.jpg" exportJpg={vi.fn()} printer={printer} />,
		);

		expect((screen.getByRole("button", { name: "Export JPG" }) as HTMLButtonElement).disabled).toBe(false);
		await user.click(screen.getByRole("button", { name: "Print PDF" }));
		const alert = screen.getByRole("alert");
		expect(alert.textContent).toBe(en.matchmakerExport.printBlocked);
		expect(alert.textContent).toContain("pop-up");
		expect(alert.textContent).toContain("Ctrl/Cmd + P");
		expect(withRound.container.textContent ?? "").not.toMatch(CJK_PATTERN);
	});
});
