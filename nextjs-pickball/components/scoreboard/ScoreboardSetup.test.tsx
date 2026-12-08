import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ScoreboardSetup } from "./ScoreboardSetup";

function buildProps(overrides: Partial<React.ComponentProps<typeof ScoreboardSetup>> = {}) {
	return {
		mode: "doubles" as const,
		firstServer: "us" as const,
		targetScore: 11 as const,
		scoringMode: "sideOut" as const,
		locked: false,
		isFocusMode: false,
		matchId: null as string | null,
		courtNumber: null,
		onModeChange: vi.fn(),
		onFirstServerChange: vi.fn(),
		onScoringModeChange: vi.fn(),
		onTargetScoreChange: vi.fn(),
		onToggleFocus: vi.fn(),
		...overrides,
	};
}

describe("ScoreboardSetup 計分方式", () => {
	it("未綁定時顯示計分方式下拉並在比賽開始後停用", () => {
		const unlocked = render(<ScoreboardSetup {...buildProps({ locked: false })} />);
		const openSelect = screen.getByRole("combobox", { name: "計分方式" });
		expect(openSelect.hasAttribute("disabled")).toBe(false);
		unlocked.unmount();

		render(<ScoreboardSetup {...buildProps({ locked: true })} />);
		const lockedSelect = screen.getByRole("combobox", { name: "計分方式" });
		expect(lockedSelect.hasAttribute("disabled")).toBe(true);
	});

	it("綁定對戰場次時不顯示計分方式下拉", () => {
		render(<ScoreboardSetup {...buildProps({ matchId: "m1", courtNumber: 2 })} />);
		expect(screen.queryByRole("combobox", { name: "計分方式" })).toBeNull();
	});

	it("綁定落地得分制的場次時唯讀文字顯示本輪落地與目標分數", () => {
		render(
			<ScoreboardSetup
				{...buildProps({ matchId: "m1", courtNumber: 2, scoringMode: "rally", targetScore: 15 })}
			/>,
		);
		expect(screen.getByText("本輪落地 15 分制")).toBeTruthy();
		expect(screen.queryByRole("combobox", { name: "計分方式" })).toBeNull();
	});

	it("綁定發球得分制的場次時唯讀文字維持本輪與目標分數", () => {
		render(
			<ScoreboardSetup
				{...buildProps({ matchId: "m1", courtNumber: 2, scoringMode: "sideOut", targetScore: 15 })}
			/>,
		);
		expect(screen.getByText("本輪 15 分制")).toBeTruthy();
		expect(screen.queryByText(/落地/)).toBeNull();
	});
});
