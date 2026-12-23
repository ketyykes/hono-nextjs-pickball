import { describe, expect, it } from "vitest";
import type { PlayerRecap } from "./player-recap";
import { buildPlayerRecapScene } from "./player-recap-scene";
import type { PlayerRecapText } from "./player-recap-scene";
import type { MeasureText, RecapScene, RecapSceneText } from "./recap-scene";

const text: PlayerRecapText = {
	siteName: "SITE",
	siteUrl: "site.example",
	title: "TITLE",
	nameSeparator: "+",
	matchesLabel: "MATCHES",
	winsLabel: "WINS",
	pointsLabel: "POINTS",
	closestWin: (count) => `CLOSEST of ${count}`,
	longestWinStreak: "STREAK",
	topPartner: "PARTNER",
	dateRange: (first, last) => `${first}~${last}`,
	wins: (count) => `${count}W`,
	matches: (count) => `${count}M`,
	tiedPlayers: (count) => `TIE${count}`,
	hiddenPlayer: (number) => `P${number}`,
};

/** 字數 × 字級，不依賴字型 */
const measure: MeasureText = (value, sizePx) => Array.from(value).length * sizePx;

function buildRecap(nameOf: (id: string) => string = (id) => `名${id}`): PlayerRecap {
	const player = (id: string) => ({ id, name: nameOf(id) });
	return {
		player: player("a"),
		firstPlayedAt: "D1",
		latestPlayedAt: "D2",
		matchCount: 5,
		winCount: 4,
		pointCount: 50,
		longestWinStreak: 3,
		topPartners: { count: 2, holders: [[player("b")], [player("c")]] },
		closestWin: { teamA: [player("c"), player("a")], teamB: [player("d"), player("e")], scoreA: 11, scoreB: 9 },
	};
}

function build(recap: PlayerRecap, hideNames = false): RecapScene {
	return buildPlayerRecapScene(recap, { text, hideNames, measure });
}

function wordsOf(scene: RecapScene): string[] {
	return scene.texts.map((item) => item.text);
}

/** 依 align 由錨點推算左右緣 */
function edgesOf(item: RecapSceneText): { left: number; right: number } {
	const width = measure(item.text, item.sizePx, item.weight);
	if (item.align === "left") return { left: item.x, right: item.x + width };
	if (item.align === "right") return { left: item.x - width, right: item.x };
	return { left: item.x - width / 2, right: item.x + width / 2 };
}

describe("buildPlayerRecapScene", () => {
	it("依序排出姓名、日期、總計與有結果的項目", () => {
		const recap = buildRecap();
		const head = ["SITE", "名a", "TITLE · D1~D2"];
		const totals = ["5", "MATCHES", "4", "WINS", "50", "POINTS"];

		expect(wordsOf(build(recap))).toEqual([
			...head,
			...totals,
			...["CLOSEST of 4", "名c", "名a", "11 : 9", "名d", "名e"],
			...["STREAK", "3W"],
			...["PARTNER", "名b+名c", "2M"],
			"site.example",
		]);

		const empty = build({ ...recap, longestWinStreak: null, topPartners: null, closestWin: null });
		expect(wordsOf(empty)).toEqual([...head, ...totals, "site.example"]);
		expect({ width: empty.width, height: empty.height }).toEqual({ width: 1080, height: 1080 });
	});

	it("隱藏姓名時標題不寫姓名，圖上不含任何原姓名", () => {
		const words = wordsOf(build(buildRecap(), true));

		expect(words.slice(0, 3)).toEqual(["SITE", "TITLE", "D1~D2"]);
		expect(words.slice(9)).toEqual([
			...["CLOSEST of 4", "P1", "P2", "11 : 9", "P3", "P4"],
			...["STREAK", "3W"],
			...["PARTNER", "P5+P1", "2M"],
			"site.example",
		]);
		expect(words.join()).not.toContain("名");
	});

	it("過長的姓名截斷，文字不超出畫布", () => {
		const scene = build(buildRecap((id) => id.repeat(40)));

		expect(scene.texts[1].text).toMatch(/^a+…$/);
		for (const item of scene.texts) {
			const { left, right } = edgesOf(item);
			expect(left, item.text).toBeGreaterThanOrEqual(0);
			expect(right, item.text).toBeLessThanOrEqual(1080);
		}
	});
});
