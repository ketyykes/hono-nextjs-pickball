import { describe, expect, it } from "vitest";
import { render, within } from "@testing-library/react";
import { createTranslator } from "next-intl";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import type { ScoreboardState, Team } from "@pickball/core/scoreboard/types";
import { contrastRatio } from "@/lib/matchmaker/colors";
import zh from "@/messages/zh-TW.json";
import { classColor, effectiveBackground, themeColor } from "@/tests/helpers/theme-colors";
import { TeamPanel } from "./TeamPanel";

const t = createTranslator({ locale: "zh-TW", messages: zh, namespace: "scoreboard" });

// 雙打、我方發球
const STATE: ScoreboardState = {
	...createInitialState({ mode: "doubles", firstServer: "us" }),
	status: "playing",
};

function renderPanel(team: Team) {
	const { container } = render(
		<TeamPanel team={team} label={t(`teams.${team}`)} state={STATE} disabled={false} onWinRally={() => {}} />,
	);
	const root = container.firstElementChild;
	if (!root) throw new Error(`${team} 面板沒有渲染`);
	return { root, panel: within(container) };
}

/** 往上找第一個有文字色 class 的元素，都沒有則為 --foreground。 */
function inheritedTextColor(element: Element): string {
	for (let current: Element | null = element; current; current = current.parentElement) {
		const color = classColor(current, "text");
		if (color !== null) return color;
	}
	return themeColor("foreground");
}

function contrastOnPanel(element: Element): number {
	return contrastRatio(inheritedTextColor(element), effectiveBackground(element));
}

describe("TeamPanel 的對比與發球方標示", () => {
	it("發球方與非發球方的分數都是深色字", () => {
		for (const team of ["us", "them"] as const) {
			const score = renderPanel(team).panel.getByLabelText(t("panel.scoreLabel", { team, score: 0 }));

			expect(classColor(score, "text"), team).toBe(themeColor("foreground"));
			expect(contrastOnPanel(score), team).toBeGreaterThanOrEqual(4.5);
		}
	});

	it("發球方面板以底色與不佔版面的外框標示", () => {
		const serving = renderPanel("us").root;
		const receiving = renderPanel("them").root;

		expect(serving.hasAttribute("data-serving")).toBe(true);
		expect(receiving.hasAttribute("data-serving")).toBe(false);

		const background = classColor(serving, "bg");
		const ring = classColor(serving, "inset-ring");
		expect(background).toBe(themeColor("lime-50"));
		if (background === null || ring === null) throw new Error("發球方面板沒有底色或外框");
		expect(contrastRatio(ring, themeColor("white"))).toBeGreaterThanOrEqual(3);
		expect(contrastRatio(ring, background)).toBeGreaterThanOrEqual(3);

		// 差異只有底色與 box-shadow 外框：多出 border 或 padding 會讓內容在換發時位移
		const receivingClasses = new Set(receiving.classList);
		const added = [...serving.classList].filter((className) => !receivingClasses.has(className));
		const removed = [...receivingClasses].filter((className) => !serving.classList.contains(className));
		expect(added.sort()).toEqual(["bg-lime-50", "inset-ring-4", "inset-ring-lime-700"]);
		expect(removed).toEqual([]);
	});

	it("名稱行與發球指示的文字對面板底色至少 4.5:1", () => {
		const { panel } = renderPanel("us");
		const teamName = panel.getByText(t("teams.us"));
		const targetScore = panel.getByText(t("panel.targetScore", { targetScore: 11 }), { exact: false });
		const serve = panel.getByText(t("serve.withServer", { serverNumber: 2, side: "right" }));

		for (const element of [teamName, targetScore, serve]) {
			expect(contrastOnPanel(element), element.textContent ?? "").toBeGreaterThanOrEqual(4.5);
		}

		// 透明度會讓實際對比低於由 class 算出的值
		const nameLine = teamName.parentElement;
		if (!nameLine) throw new Error("找不到名稱行");
		const faded = [nameLine, ...nameLine.querySelectorAll("*")].filter((element) =>
			[...element.classList].some((className) => className.startsWith("opacity-")),
		);
		expect(faded.map((element) => element.textContent)).toEqual([]);
	});
});
