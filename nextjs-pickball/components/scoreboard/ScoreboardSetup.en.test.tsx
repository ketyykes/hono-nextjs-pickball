import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ScoreboardSetup } from "./ScoreboardSetup";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import en from "@/messages/en.json";

function buildProps(overrides: Partial<React.ComponentProps<typeof ScoreboardSetup>> = {}) {
	return {
		mode: "doubles" as const,
		firstServer: "us" as const,
		targetScore: 11 as const,
		scoringMode: "sideOut" as const,
		locked: false,
		isFocusMode: false,
		matchId: null,
		courtNumber: null,
		onModeChange: vi.fn(),
		onFirstServerChange: vi.fn(),
		onScoringModeChange: vi.fn(),
		onTargetScoreChange: vi.fn(),
		onToggleFocus: vi.fn(),
		...overrides,
	};
}

describe("ScoreboardSetup 英文語系", () => {
	it("英文語系的設定列控制項與綁定模式標示為英文", async () => {
		setTestLocale("en");
		const user = userEvent.setup();
		const setup = en.scoreboard.setup;

		const standalone = render(<ScoreboardSetup {...buildProps()} />);
		const modeSelect = screen.getByRole("combobox", { name: setup.modeLabel });
		const firstServerSelect = screen.getByRole("combobox", { name: setup.firstServerLabel });
		expect(modeSelect).toBeTruthy();
		expect(firstServerSelect).toBeTruthy();
		expect(screen.getByRole("radiogroup", { name: setup.targetScoreLabel })).toBeTruthy();
		expect(screen.getByRole("button", { name: en.scoreboard.focus.enter })).toBeTruthy();
		for (const name of ["Match format", "Serving first", "Target score", "Enter focus mode"]) {
			expect(standalone.container.querySelector(`[aria-label="${name}"]`)).not.toBeNull();
		}
		expect(standalone.container.textContent).not.toMatch(CJK_PATTERN);

		await user.click(modeSelect);
		const modeOptions = (await screen.findAllByRole("option")).map((item) => item.textContent);
		expect(modeOptions).toEqual([setup.doubles, setup.singles]);
		expect(modeOptions).toEqual(["Doubles", "Singles"]);
		await user.keyboard("{Escape}");

		await user.click(firstServerSelect);
		const serverOptions = (await screen.findAllByRole("option")).map((item) => item.textContent);
		expect(serverOptions).toEqual([setup.firstServerUs, setup.firstServerThem]);
		expect(serverOptions).toEqual(["Serve: Us", "Serve: Them"]);
		for (const text of [...modeOptions, ...serverOptions]) {
			expect(text).not.toMatch(CJK_PATTERN);
		}
		await user.keyboard("{Escape}");
		standalone.unmount();

		const bound = render(
			<ScoreboardSetup {...buildProps({ matchId: "m1", courtNumber: 2, targetScore: 15 })} />,
		);
		expect(screen.getByText("Court 2")).toBeTruthy();
		expect(screen.getByText("Round: play to 15")).toBeTruthy();
		const back = screen.getByRole("link", { name: en.scoreboard.setup.backToMatchmaker });
		expect(back.textContent).toBe("Back to matches");
		expect(bound.container.textContent).not.toMatch(CJK_PATTERN);
	});

	it("中文語系的設定列與變更前逐字相同", () => {
		const bound = render(
			<ScoreboardSetup {...buildProps({ matchId: "m1", courtNumber: 2, targetScore: 15 })} />,
		);
		expect(screen.getByText("場地 2")).toBeTruthy();
		expect(screen.getByText("本輪 15 分制")).toBeTruthy();
		expect(screen.getByRole("link", { name: "返回對戰" })).toBeTruthy();
		bound.unmount();

		render(<ScoreboardSetup {...buildProps()} />);
		expect(screen.getByRole("combobox", { name: "比賽形式" })).toBeTruthy();
		expect(screen.getByRole("combobox", { name: "先發球方" })).toBeTruthy();
		expect(screen.getByRole("radiogroup", { name: "目標分數" })).toBeTruthy();
		expect(screen.getByRole("button", { name: "進入專注模式" })).toBeTruthy();
	});

	it("英文計分方式下拉的名稱為 Scoring", () => {
		setTestLocale("en");
		render(<ScoreboardSetup {...buildProps()} />);
		const select = screen.getByRole("combobox", { name: "Scoring" });
		expect(select.textContent).toContain("Side-out");
	});

	it("英文綁定落地得分制的唯讀文字為 Round: rally to", () => {
		setTestLocale("en");
		render(
			<ScoreboardSetup
				{...buildProps({ matchId: "m1", courtNumber: 2, scoringMode: "rally", targetScore: 15 })}
			/>,
		);
		expect(screen.getByText("Round: rally to 15")).toBeTruthy();
	});
});
