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
});
