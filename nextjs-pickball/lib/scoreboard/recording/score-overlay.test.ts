import { describe, it, expect } from "vitest";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import type { PlayerBadge, ScoreboardState } from "@pickball/core/scoreboard/types";
import { MISSING_PLAYER_NAME } from "../missing-player";
import {
	buildOverlayScene,
	buildScoreOverlayContent,
	overlayBarBox,
	type MeasureText,
	type OverlayScene,
	type ScoreOverlayContent,
	type OverlayTexts,
} from "./score-overlay";

const zhTexts: OverlayTexts = {
	teamUs: "我方",
	teamThem: "對方",
	missingPlayer: "已離開名單",
	winner: "勝",
	pair: (first, second) => `${first}／${second}`,
};

function makeState(overrides: Partial<ScoreboardState> = {}): ScoreboardState {
	return { ...createInitialState(), status: "playing", ...overrides };
}

function badge(name: string): PlayerBadge {
	return { name, colorFrom: "#000000", colorTo: "#111111", foreground: "#ffffff" };
}

describe("buildScoreOverlayContent", () => {
	it("獨立計分板的比分條以我方與對方為隊名並帶入兩隊分數", () => {
		const content = buildScoreOverlayContent(
			makeState({
				mode: "doubles",
				scoringMode: "sideOut",
				scores: { us: 7, them: 5 },
				servingTeam: "us",
				serverNumber: 2,
				teamPlayers: null,
			}),
			zhTexts,
		);

		expect(content.us).toEqual({ label: "我方", score: 7, marker: "serve2", highlighted: true });
		expect(content.them).toEqual({ label: "對方", score: 5, marker: "none", highlighted: false });
		expect(content.winnerText).toBe("勝");
	});

	it("只有雙打發球得分制以兩顆點表示第二發", () => {
		const states = [
			makeState({ mode: "doubles", scoringMode: "sideOut", servingTeam: "them", serverNumber: 1 }),
			makeState({ mode: "doubles", scoringMode: "rally", servingTeam: "them", serverNumber: 2 }),
			makeState({ mode: "singles", scoringMode: "sideOut", servingTeam: "them", serverNumber: 2 }),
		];

		for (const state of states) {
			const content = buildScoreOverlayContent(state, zhTexts);
			expect(content.them.marker).toBe("serve1");
			expect(content.us.marker).toBe("none");
		}
	});

	it("比賽結束時只標記獲勝方", () => {
		const themWon = buildScoreOverlayContent(
			makeState({ status: "finished", scores: { us: 9, them: 11 }, winner: "them" }),
			zhTexts,
		);
		expect(themWon.them.marker).toBe("winner");
		expect(themWon.them.highlighted).toBe(true);
		expect(themWon.us.marker).toBe("none");
		expect(themWon.us.highlighted).toBe(false);

		const usWon = buildScoreOverlayContent(
			makeState({ status: "finished", scores: { us: 11, them: 9 }, winner: null }),
			zhTexts,
		);
		expect(usWon.us.marker).toBe("winner");

		const themWonByScore = buildScoreOverlayContent(
			makeState({ status: "finished", scores: { us: 9, them: 11 }, winner: null }),
			zhTexts,
		);
		expect(themWonByScore.them.marker).toBe("winner");
	});

	it("綁定場次的比分條顯示球員姓名", () => {
		const doubles = buildScoreOverlayContent(
			makeState({
				mode: "doubles",
				teamPlayers: {
					us: [badge("小明"), badge("阿華")],
					them: [badge(MISSING_PLAYER_NAME), badge("胖虎")],
				},
			}),
			zhTexts,
		);
		expect(doubles.us.label).toBe("小明／阿華");
		expect(doubles.them.label).toBe("已離開名單／胖虎");

		const singles = buildScoreOverlayContent(
			makeState({
				mode: "singles",
				teamPlayers: { us: [badge("小明")], them: [badge("胖虎")] },
			}),
			zhTexts,
		);
		expect(singles.us.label).toBe("小明");
		expect(singles.them.label).toBe("胖虎");
	});
});

/** 假量測：每個字（含「…」）寬為字級的 0.6 倍，與字重無關 */
const fakeMeasure: MeasureText = (text, sizePx) => Array.from(text).length * sizePx * 0.6;

const HIGHLIGHT_COLOR = "#facc15";
const PLAIN_COLOR = "#ffffff";

function makeContent(overrides: Partial<ScoreOverlayContent> = {}): ScoreOverlayContent {
	return {
		us: { label: "我方", score: 7, marker: "serve2", highlighted: true },
		them: { label: "對方", score: 5, marker: "none", highlighted: false },
		winnerText: "勝",
		...overrides,
	};
}

/** 依 OverlayScene 約定的順序取文字：我方隊名、我方分數、冒號、對方分數、對方隊名 */
function pickTexts(scene: OverlayScene) {
	expect(scene.texts.length).toBeGreaterThanOrEqual(5);
	const [usLabel, usScore, colon, themScore, themLabel] = scene.texts;
	return { usLabel, usScore, colon, themScore, themLabel };
}

/** 截斷結果須是原文的非空前綴；再多留一個字就會超過寬度上限 */
function expectMinimalTruncation(scene: OverlayScene, original: string, maxBarWidth: number): void {
	const { usLabel } = pickTexts(scene);
	const kept = usLabel.text.slice(0, -1);
	expect(kept.length).toBeGreaterThan(0);
	expect(original.startsWith(kept)).toBe(true);
	const oneCharWidth = fakeMeasure("非", usLabel.sizePx, 700);
	expect(scene.rects[0].width + 2 * oneCharWidth).toBeGreaterThan(maxBarWidth);
}

describe("buildOverlayScene", () => {
	it("比分的冒號在畫面正中央且兩隊左右對稱", () => {
		const size = { width: 1280, height: 720 };
		const scene = buildOverlayScene(makeContent(), size, fakeMeasure);
		const { usLabel, usScore, colon, themScore, themLabel } = pickTexts(scene);

		expect(scene.rects).toHaveLength(3);
		const bar = scene.rects[0];
		expect(bar.height).toBe(50);
		expect(bar.y).toBe(20);
		expect(bar.x + bar.width / 2).toBeCloseTo(640, 5);

		expect(colon.align).toBe("center");
		expect(colon.x).toBe(640);

		expect(usScore.align).toBe("right");
		expect(usScore.x).toBeLessThan(640);
		expect(themScore.align).toBe("left");
		expect(themScore.x).toBeGreaterThan(640);
		expect(640 - usScore.x).toBeCloseTo(themScore.x - 640, 5);

		expect(usScore.color).toBe(HIGHLIGHT_COLOR);
		expect(themScore.color).toBe(PLAIN_COLOR);

		// 分數槽寬為兩位數 "00" 的量測寬；圓點必須落在我方分數槽左緣之外
		const usSlotLeft = usScore.x - fakeMeasure("00", usScore.sizePx, 800);
		expect(scene.circles).toHaveLength(2);
		for (const circle of scene.circles) {
			expect(circle.color).toBe(HIGHLIGHT_COLOR);
			expect(circle.cx).toBeLessThan(usSlotLeft);
			// 圓點不疊到隊名
			expect(circle.cx - circle.radius).toBeGreaterThanOrEqual(usLabel.x);
		}

		// 兩隊隊名都在底色矩形內（我方靠右對齊、對方靠左對齊）
		const usLabelLeft = usLabel.x - fakeMeasure(usLabel.text, usLabel.sizePx, 700);
		const themLabelRight = themLabel.x + fakeMeasure(themLabel.text, themLabel.sizePx, 700);
		expect(usLabelLeft).toBeGreaterThanOrEqual(bar.x);
		expect(themLabelRight).toBeLessThanOrEqual(bar.x + bar.width);

		// 兩條底線等寬、貼齊底色矩形下緣、左右對稱於中央
		const [, usUnderline, themUnderline] = scene.rects;
		expect(usUnderline.width).toBeGreaterThan(0);
		expect(themUnderline.width).toBeCloseTo(usUnderline.width, 5);
		expect(usUnderline.y + usUnderline.height).toBeCloseTo(bar.y + bar.height, 5);
		expect(themUnderline.y + themUnderline.height).toBeCloseTo(bar.y + bar.height, 5);
		expect(640 - usUnderline.x).toBeCloseTo(themUnderline.x + themUnderline.width - 640, 5);
		expect(640 - (usUnderline.x + usUnderline.width)).toBeCloseTo(themUnderline.x - 640, 5);

		expect(scene.rects[1].color).toBe("#10b981");
		expect(scene.rects[2].color).toBe("#f43f5e");

		expect(overlayBarBox(size)).toEqual({ top: 20, height: 50, centerX: 640 });
	});

	it("換發球、分數進位或比賽結束時比分條不跳動", () => {
		const size = { width: 1280, height: 720 };
		const contents = [
			makeContent(),
			makeContent({
				us: { label: "我方", score: 10, marker: "none", highlighted: false },
				them: { label: "對方", score: 10, marker: "serve1", highlighted: true },
			}),
			makeContent({
				us: { label: "我方", score: 11, marker: "winner", highlighted: true },
				them: { label: "對方", score: 9, marker: "none", highlighted: false },
			}),
		];
		const scenes = contents.map((content) => buildOverlayScene(content, size, fakeMeasure));
		const [first, ...others] = scenes.map((scene) => ({
			bar: scene.rects[0],
			texts: pickTexts(scene),
		}));

		for (const other of others) {
			expect(other.bar).toEqual(first.bar);
			expect(other.texts.usScore.x).toBe(first.texts.usScore.x);
			expect(other.texts.themScore.x).toBe(first.texts.themScore.x);
			expect(other.texts.usLabel.x).toBe(first.texts.usLabel.x);
			expect(other.texts.themLabel.x).toBe(first.texts.themLabel.x);
		}

		// 對方發球時圓點畫在對方分數槽之外
		const themServeScene = scenes[1];
		const themServeScore = pickTexts(themServeScene).themScore;
		const themSlotRight = themServeScore.x + fakeMeasure("00", themServeScore.sizePx, 800);
		expect(themServeScene.circles).toHaveLength(1);
		expect(themServeScene.circles[0].cx).toBeGreaterThan(themSlotRight);
	});

	it("隊名過長時截斷且比分條不超過寬度上限", () => {
		const longLabel = "非常長的隊名".repeat(5);
		expect(Array.from(longLabel)).toHaveLength(30);
		const content = makeContent({
			us: { label: longLabel, score: 7, marker: "serve2", highlighted: true },
		});

		const landscape = buildOverlayScene(content, { width: 1280, height: 720 }, fakeMeasure);
		const landscapeLabel = pickTexts(landscape).usLabel.text;
		expect(landscapeLabel.endsWith("…")).toBe(true);
		expect(Array.from(landscapeLabel).length).toBeLessThan(31);
		const landscapeBar = landscape.rects[0];
		expect(landscapeBar.width).toBeLessThanOrEqual(896);
		expect(landscapeBar.x).toBeGreaterThanOrEqual(0);
		expect(landscapeBar.x + landscapeBar.width).toBeLessThanOrEqual(1280);
		expectMinimalTruncation(landscape, longLabel, 896);

		const portrait = buildOverlayScene(content, { width: 720, height: 1280 }, fakeMeasure);
		const portraitLabel = pickTexts(portrait).usLabel.text;
		expect(portraitLabel.endsWith("…")).toBe(true);
		expect(Array.from(portraitLabel).length).toBeLessThan(31);
		const portraitBar = portrait.rects[0];
		expect(portraitBar.width).toBeLessThanOrEqual(648);
		expect(portraitBar.x).toBeGreaterThanOrEqual(0);
		expect(portraitBar.x + portraitBar.width).toBeLessThanOrEqual(720);
		expectMinimalTruncation(portrait, longLabel, 648);

		const short = buildOverlayScene(makeContent(), { width: 1280, height: 720 }, fakeMeasure);
		expect(pickTexts(short).usLabel.text).toBe("我方");
	});

	it("比分條大小依畫面短邊縮放", () => {
		const sizes = [
			{ width: 1920, height: 1080, barHeight: 76, top: 30 },
			{ width: 1280, height: 720, barHeight: 50, top: 20 },
			{ width: 720, height: 1280, barHeight: 50, top: 20 },
		];

		for (const { barHeight, top, ...size } of sizes) {
			const scene = buildOverlayScene(makeContent(), size, fakeMeasure);
			expect(scene.rects).toHaveLength(3);
			expect(scene.rects[0].height).toBe(barHeight);
			expect(scene.rects[0].y).toBe(top);
		}
	});

	it("比賽結束時在獲勝方的標記位置顯示勝字且不畫發球點", () => {
		const content = makeContent({
			us: { label: "我方", score: 11, marker: "winner", highlighted: true },
			them: { label: "對方", score: 9, marker: "none", highlighted: false },
		});
		const scene = buildOverlayScene(content, { width: 1280, height: 720 }, fakeMeasure);
		const { usScore } = pickTexts(scene);

		expect(scene.circles).toHaveLength(0);
		const winnerText = scene.texts.find((text) => text.text === "勝");
		expect(winnerText).toBeDefined();
		expect(winnerText?.color).toBe(HIGHLIGHT_COLOR);
		const usSlotLeft = usScore.x - fakeMeasure("00", usScore.sizePx, 800);
		expect(winnerText?.x).toBeLessThan(usSlotLeft);
		expect(winnerText?.align).toBe("right");

		// 對方獲勝時鏡射：勝字靠左對齊、位在對方分數槽之外，同樣不畫發球點
		const themWonScene = buildOverlayScene(
			makeContent({
				us: { label: "我方", score: 9, marker: "none", highlighted: false },
				them: { label: "對方", score: 11, marker: "winner", highlighted: true },
			}),
			{ width: 1280, height: 720 },
			fakeMeasure,
		);
		const { themScore } = pickTexts(themWonScene);
		const themSlotRight = themScore.x + fakeMeasure("00", themScore.sizePx, 800);
		const themWinnerText = themWonScene.texts.find((text) => text.text === "勝");
		expect(themWinnerText).toBeDefined();
		expect(themWinnerText?.align).toBe("left");
		expect(themWinnerText?.x).toBeGreaterThan(themSlotRight);
		expect(themWonScene.circles).toHaveLength(0);
	});
});
