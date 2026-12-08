import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import type { ScoreboardState } from "@pickball/core/scoreboard/types";
import { TeamPanel } from "./TeamPanel";

function buildState(overrides: Partial<ScoreboardState> = {}): ScoreboardState {
	return {
		...createInitialState({ mode: "doubles", firstServer: "us" }),
		status: "playing",
		...overrides,
	};
}

const noop = () => {};

function renderPanel(state: ScoreboardState) {
	return render(
		<TeamPanel team="us" label="我方" state={state} disabled={false} onWinRally={noop} />,
	);
}

describe("TeamPanel 計分方式", () => {
	it("落地得分制雙打的發球指示不顯示發球員編號", () => {
		const view = renderPanel(
			buildState({ scoringMode: "rally", scores: { us: 2, them: 0 } }),
		);
		expect(view.container.textContent).toContain("右場");
		expect(view.container.textContent).not.toContain("Server #");
	});

	it("發球得分制雙打的發球指示仍顯示發球員編號", () => {
		const view = renderPanel(buildState());
		expect(view.container.textContent).toContain("Server #2 · 右場");
	});

	it("落地得分制的名稱行顯示落地與目標分數", () => {
		const view = renderPanel(buildState({ scoringMode: "rally", targetScore: 15 }));
		expect(view.container.querySelector(".font-outfit")?.textContent).toContain("落地 15 分制");
	});

	it("發球得分制的名稱行維持只顯示目標分數", () => {
		const view = renderPanel(buildState({ targetScore: 15 }));
		const text = view.container.querySelector(".font-outfit")?.textContent ?? "";
		expect(text).toContain("15 分制");
		expect(text).not.toContain("落地");
	});
});
