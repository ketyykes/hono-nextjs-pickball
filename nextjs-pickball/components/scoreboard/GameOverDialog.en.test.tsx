import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import type { Team } from "@pickball/core/scoreboard/types";
import { GameOverDialog } from "./GameOverDialog";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import en from "@/messages/en.json";

function buildFinishedState(winner: Team) {
	return {
		...createInitialState(),
		status: "finished" as const,
		winner,
		scores: winner === "us" ? { us: 11, them: 5 } : { us: 5, them: 11 },
	};
}

describe("GameOverDialog 英文語系", () => {
	it("英文語系的比賽結束對話框顯示英文勝方與動作", () => {
		setTestLocale("en");

		const standalone = render(
			<GameOverDialog state={buildFinishedState("us")} onPlayAgain={vi.fn()} />,
		);
		let dialog = screen.getByRole("dialog");
		expect(screen.getByRole("heading").textContent).toContain("We win");
		expect(within(dialog).getByRole("button", { name: en.scoreboard.gameOver.playAgain })).toBeTruthy();
		expect(within(dialog).getByRole("button", { name: "Play again" })).toBeTruthy();
		expect(within(dialog).getByRole("button", { name: en.scoreboard.gameOver.close })).toBeTruthy();
		expect(within(dialog).getByRole("button", { name: "Close" })).toBeTruthy();
		expect(dialog.textContent).not.toMatch(CJK_PATTERN);
		standalone.unmount();

		const bound = render(
			<GameOverDialog state={buildFinishedState("us")} onPlayAgain={vi.fn()} matchId="m1" />,
		);
		dialog = screen.getByRole("dialog");
		expect(
			within(dialog).getByRole("link", { name: en.scoreboard.gameOver.backToMatchmaker }),
		).toBeTruthy();
		expect(within(dialog).getByRole("link", { name: "Back to matches" })).toBeTruthy();
		expect(within(dialog).getByRole("button", { name: "Close" })).toBeTruthy();
		expect(within(dialog).queryByRole("button", { name: "Play again" })).toBeNull();
		expect(dialog.textContent).not.toMatch(CJK_PATTERN);
		bound.unmount();

		render(<GameOverDialog state={buildFinishedState("them")} onPlayAgain={vi.fn()} />);
		expect(screen.getByRole("heading").textContent).toContain("They win");
		expect(screen.getByRole("dialog").textContent).not.toMatch(CJK_PATTERN);
	});

	it("英文語系錄影中的比賽結束對話框顯示英文錄影提示", () => {
		setTestLocale("en");
		render(
			<GameOverDialog
				state={buildFinishedState("us")}
				onPlayAgain={vi.fn()}
				recording
				onStopRecording={vi.fn()}
			/>,
		);

		const dialog = screen.getByRole("dialog");
		expect(within(dialog).getByText(en.recording.gameOver.stillRecording)).toBeTruthy();
		expect(
			within(dialog).getByRole("button", { name: en.recording.gameOver.stopAndSave }),
		).toBeTruthy();
		expect(within(dialog).getByRole("button", { name: "Stop recording and save" })).toBeTruthy();
		expect(dialog.textContent).not.toMatch(CJK_PATTERN);
	});

	it("中文語系的比賽結束對話框勝方文字與變更前逐字相同", () => {
		render(<GameOverDialog state={buildFinishedState("them")} onPlayAgain={vi.fn()} />);

		expect(screen.getByRole("heading").textContent).toContain("對方獲勝");
	});
});
