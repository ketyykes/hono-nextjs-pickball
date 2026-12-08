import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import type { ScoreboardState, TeamPlayers } from "@pickball/core/scoreboard/types";
import { TeamPanel } from "./TeamPanel";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import en from "@/messages/en.json";

function buildState(usScore: number, overrides: Partial<ScoreboardState> = {}): ScoreboardState {
	return {
		...createInitialState({ mode: "doubles", firstServer: "us" }),
		status: "playing",
		scores: { us: usScore, them: 0 },
		...overrides,
	};
}

const noop = () => {};

describe("TeamPanel 英文語系", () => {
	it("英文語系的隊伍面板顯示英文標籤、目標分數與贏球按鈕", () => {
		setTestLocale("en");
		const label = en.scoreboard.teams.us;
		const view = render(
			<TeamPanel team="us" label={label} state={buildState(3)} disabled={false} onWinRally={noop} />,
		);

		const nameRow = view.container.querySelector(".font-outfit");
		expect(nameRow?.textContent).toContain("Us");
		expect(nameRow?.textContent).toContain("Play to 11");

		const button = screen.getByRole("button", { name: /^Rally to Us/ });
		expect(button.textContent).toBe(en.scoreboard.panel.winRally);
		expect(button.textContent).toBe("Won rally +");
		expect(button.getAttribute("aria-label")).toContain("3 points");

		const score = screen.getByLabelText("Us: 3 points");
		expect(score.textContent).toBe("3");

		expect(view.container.textContent).not.toMatch(CJK_PATTERN);
		expect(button.getAttribute("aria-label")).not.toMatch(CJK_PATTERN);
		expect(score.getAttribute("aria-label")).not.toMatch(CJK_PATTERN);
		view.unmount();

		// 目標分數不是預設的 11 時，名稱行要跟著變
		const fifteen = render(
			<TeamPanel
				team="us"
				label={label}
				state={buildState(3, { targetScore: 15 })}
				disabled={false}
				onWinRally={noop}
			/>,
		);
		expect(fifteen.container.querySelector(".font-outfit")?.textContent).toContain("Play to 15");
	});

	it("英文語系的隊伍面板分數為 1 分時使用單數", () => {
		setTestLocale("en");
		render(
			<TeamPanel
				team="us"
				label={en.scoreboard.teams.us}
				state={buildState(1)}
				disabled={false}
				onWinRally={noop}
			/>,
		);

		expect(screen.getByLabelText("Us: 1 point")).toBeTruthy();
		expect(screen.getByRole("button", { name: "Rally to Us, 1 point" })).toBeTruthy();
	});

	it("已離開名單的球員依語系顯示佔位文字", () => {
		const teamPlayers: TeamPlayers = {
			us: [
				{ name: "陳小美", colorFrom: "#111111", colorTo: "#222222", foreground: "#ffffff" },
				{ name: "已離開名單", colorFrom: "#333333", colorTo: "#444444", foreground: "#ffffff" },
			],
			them: [
				{ name: "王大明", colorFrom: "#555555", colorTo: "#666666", foreground: "#ffffff" },
			],
		};
		const state = buildState(0, { teamPlayers });

		setTestLocale("en");
		const english = render(
			<TeamPanel
				team="us"
				label={en.scoreboard.teams.us}
				state={state}
				disabled={false}
				onWinRally={noop}
			/>,
		);
		const englishBadges = [...english.container.querySelectorAll("span[title]")];
		expect(englishBadges.map((badge) => badge.textContent)).toEqual([
			"陳小美",
			en.scoreboard.missingPlayer,
		]);
		expect(englishBadges[1].getAttribute("title")).toBe(en.scoreboard.missingPlayer);
		expect(englishBadges[1].getAttribute("title")).toBe("Left the roster");
		english.unmount();

		setTestLocale("zh-TW");
		const chinese = render(
			<TeamPanel label="我方" team="us" state={state} disabled={false} onWinRally={noop} />,
		);
		const chineseBadges = [...chinese.container.querySelectorAll("span[title]")];
		expect(chineseBadges.map((badge) => badge.textContent)).toEqual(["陳小美", "已離開名單"]);
		expect(chineseBadges[1].getAttribute("title")).toBe("已離開名單");
	});

	it("中文語系的隊伍面板與變更前逐字相同", () => {
		const view = render(
			<TeamPanel team="us" label="我方" state={buildState(0)} disabled={false} onWinRally={noop} />,
		);

		const nameRow = view.container.querySelector(".font-outfit");
		expect(nameRow?.textContent).toContain(" · 11 分制");

		const button = screen.getByRole("button", { name: "我方贏這一球，當前 0 分" });
		expect(button.textContent).toBe("贏這球 +");

		expect(screen.getByLabelText("我方目前 0 分")).toBeTruthy();
		view.unmount();

		// 對方分支：select 的 other 分支在中文也要逐字相同
		render(
			<TeamPanel team="them" label="對方" state={buildState(0)} disabled={false} onWinRally={noop} />,
		);
		expect(screen.getByRole("button", { name: "對方贏這一球，當前 0 分" })).toBeTruthy();
		expect(screen.getByLabelText("對方目前 0 分")).toBeTruthy();
	});

	it("英文落地得分制的名稱行顯示 Rally to 與目標分數", () => {
		setTestLocale("en");
		const view = render(
			<TeamPanel
				team="us"
				label={en.scoreboard.teams.us}
				state={buildState(3, { scoringMode: "rally", targetScore: 15 })}
				disabled={false}
				onWinRally={noop}
			/>,
		);
		expect(view.container.querySelector(".font-outfit")?.textContent).toContain("Rally to 15");
	});
});
