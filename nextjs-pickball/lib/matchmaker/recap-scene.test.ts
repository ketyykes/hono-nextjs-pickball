// lib/matchmaker/recap-scene.test.ts
import { describe, expect, it } from "vitest";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import { buildRecapScene } from "./recap-scene";
import type { MeasureText, RecapScene, RecapSceneText, RecapText } from "./recap-scene";
import { computeSessionRecap } from "./session-recap";
import type { RecapPlayer, SessionRecap } from "./session-recap";

const IMAGE_WIDTH = 1080;

const text: RecapText = {
	siteName: "SITE",
	siteUrl: "site.example",
	title: "TITLE",
	nameSeparator: "+",
	matchesLabel: "MATCHES",
	playersLabel: "PLAYERS",
	pointsLabel: "POINTS",
	longestWinStreak: "STREAK",
	mostPlayed: "PLAYED",
	topPartners: "PARTNERS",
	date: (playedAt) => `DATE ${playedAt.slice(11, 16)}`,
	closestMatch: (count) => `CLOSEST of ${count}`,
	wins: (count) => `${count}W`,
	matches: (count) => `${count}M`,
	tiedPlayers: (count) => `TIE${count}`,
	tiedPairs: (count) => `PAIRS${count}`,
	hiddenPlayer: (number) => `P${number}`,
};

/** 字數 × 字級，不依賴字型。比真實字型寬很多，未要求截斷的固定文字因此都取得很短 */
const measure: MeasureText = (value, sizePx) => Array.from(value).length * sizePx;

type Team = readonly [string, string];

/** 五場範例的 [第一隊, 第二隊, 第一隊得分, 第二隊得分] */
const FIVE_MATCHES: readonly (readonly [Team, Team, number, number])[] = [
	[["a", "b"], ["c", "d"], 11, 9],
	[["a", "b"], ["c", "d"], 11, 4],
	[["a", "c"], ["b", "d"], 11, 7],
	[["a", "b"], ["c", "e"], 13, 11],
	[["a", "d"], ["b", "c"], 6, 11],
];

const defaultName = (id: string): string => `名${id}`;

function buildEntries(nameOf: (id: string) => string = defaultName): MatchHistoryEntry[] {
	const toTeam = (ids: Team) => ({
		rating: 3.14,
		players: ids.map((id) => ({ id, name: nameOf(id), ratingBefore: 3.14, ratingAfter: 3.14 })),
	});
	return FIVE_MATCHES.map(([teamA, teamB, scoreA, scoreB], index) => ({
		matchId: `m${index + 1}`,
		courtNumber: 1,
		playedAt: playedAtOf(index + 1),
		format: "doubles",
		doublesComposition: "general",
		teamA: toTeam(teamA),
		teamB: toTeam(teamB),
		scoreA,
		scoreB,
		winner: scoreA > scoreB ? "teamA" : "teamB",
	}));
}

function playedAtOf(order: number): string {
	return new Date(Date.UTC(2026, 11, 23, 2, order)).toISOString();
}

function build(recap: SessionRecap, hideNames = false): RecapScene {
	return buildRecapScene(recap, { text, hideNames, measure });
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

describe("buildRecapScene", () => {
	it("依序排出站名、標題、日期、總計與各項目，頁尾為網址", () => {
		const scene = build(computeSessionRecap(buildEntries()));

		expect(wordsOf(scene)).toEqual([
			"SITE",
			"TITLE",
			"DATE 02:05",
			"5",
			"MATCHES",
			"5",
			"PLAYERS",
			"94",
			"POINTS",
			"CLOSEST of 5",
			"名a",
			"名b",
			"13 : 11",
			"名c",
			"名e",
			"STREAK",
			"名a",
			"4W",
			"PLAYED",
			"TIE3",
			"5M",
			"PARTNERS",
			"名a+名b",
			"3M",
			"site.example",
		]);
		expect({ width: scene.width, height: scene.height }).toEqual({ width: IMAGE_WIDTH, height: 1520 });
		expect(scene.rects[0]).toMatchObject({ x: 0, y: 0, width: IMAGE_WIDTH, height: 1520 });
	});

	it("只有一場時標示為本場比分，沒有結果的項目不佔版面", () => {
		const scene = build(computeSessionRecap(buildEntries().slice(0, 1)));

		const words = wordsOf(scene);
		expect(words).toHaveLength(16);
		expect(words).toContain("CLOSEST of 1");
		for (const absent of [text.longestWinStreak, text.mostPlayed, text.topPartners]) {
			expect(words).not.toContain(absent);
		}
		expect({ width: scene.width, height: scene.height }).toEqual({ width: IMAGE_WIDTH, height: 1080 });
	});

	it("過長姓名截斷加刪節號，文字不超出畫布也不互相重疊", () => {
		// a 的每個字都是代理對：從中間切開就會留下落單的代理字元
		const scene = build(
			computeSessionRecap(buildEntries((id) => (id === "a" ? "𠮷".repeat(40) : id.repeat(40)))),
		);

		const names = scene.texts.filter((item) => item.text.includes("…"));
		// 最接近的一場四人、連勝一人、搭檔一行兩人
		expect(names).toHaveLength(6);
		for (const { text: name } of names) {
			expect(name.endsWith("…")).toBe(true);
			expect(name).not.toMatch(/\p{Surrogate}/u);
		}
		expect(names.at(-1)?.text.split("+").every((name) => name.endsWith("…"))).toBe(true);
		// 沒有任何姓名以完整長度出現
		expect(wordsOf(scene).some((word) => Array.from(word).length >= 40)).toBe(false);

		for (const item of scene.texts) {
			const { left, right } = edgesOf(item);
			expect(left, item.text).toBeGreaterThanOrEqual(0);
			expect(right, item.text).toBeLessThanOrEqual(scene.width);
		}

		// 同一張卡內，靠左的文字不得碰到比分與靠右的文字；標題自成一列，不比較
		const cards = scene.rects.slice(1).filter((rect) => rect.width > 100);
		let comparedPairs = 0;
		for (const card of cards) {
			const inside = scene.texts.filter(
				(item) => item.y > card.y + 80 && item.y < card.y + card.height && item.x >= card.x && item.x <= card.x + card.width,
			);
			const leftTexts = inside.filter((item) => item.align === "left");
			const others = inside.filter((item) => item.align !== "left");
			for (const leftText of leftTexts) {
				for (const other of others) {
					expect(edgesOf(leftText).right, `${leftText.text} 與 ${other.text}`).toBeLessThan(edgesOf(other).left);
					comparedPairs += 1;
				}
			}
			// 第二隊靠右，也不得碰到中間的比分
			const score = inside.find((item) => item.align === "center" && item.text.includes(" : "));
			if (score !== undefined) {
				for (const rightText of inside.filter((item) => item.align === "right")) {
					expect(edgesOf(score).right, rightText.text).toBeLessThan(edgesOf(rightText).left);
					comparedPairs += 1;
				}
			}
		}
		// 比分卡：左隊 2 人 ×（比分＋右隊 2 人）＋右隊 2 人；另三張各 1 組
		expect(comparedPairs).toBe(11);
	});

	it("較短姓名用不到的寬度讓給另一人", () => {
		// 假量測下，姓名列扣掉數字與分隔符號後放得下 13 個字，平分時每人 6 個字
		const partnersText = (...names: readonly [string, string]): string => {
			const pair = names.map((name): RecapPlayer => ({ id: name, name }));
			const words = wordsOf(
				build({
					latestPlayedAt: playedAtOf(1),
					matchCount: 3,
					playerCount: 4,
					pointCount: 60,
					closestMatch: null,
					longestWinStreak: null,
					mostPlayed: null,
					topPartners: { count: 3, holders: [pair] },
				}),
			);
			return words[words.indexOf(text.topPartners) + 1];
		};

		expect(partnersText("Al", "Christopher")).toBe("Al+Christopher");
		expect(partnersText("Christopher", "Al")).toBe("Christopher+Al");
		expect(partnersText("Al", "Christopherson")).toBe("Al+Christophe…");
		expect(partnersText("Alexandria", "Christopher")).toBe("Alexa…+Chris…");
	});

	it("並列超過兩人時只寫並列數量", () => {
		const [amy, ben, cara, dan] = ["Amy", "Ben", "Cara", "Dan"].map((name): RecapPlayer => ({ id: name, name }));
		const base: SessionRecap = {
			latestPlayedAt: playedAtOf(1),
			matchCount: 2,
			playerCount: 4,
			pointCount: 40,
			closestMatch: null,
			longestWinStreak: null,
			mostPlayed: null,
			topPartners: null,
		};

		const twoPlayers = wordsOf(build({ ...base, mostPlayed: { count: 2, holders: [[amy], [ben]] } }));
		expect(twoPlayers).toContain("Amy+Ben");
		expect(twoPlayers).not.toContain("TIE2");

		const threePlayers = wordsOf(build({ ...base, mostPlayed: { count: 2, holders: [[amy], [ben], [cara]] } }));
		expect(threePlayers).toContain("TIE3");
		expect(threePlayers.join()).not.toMatch(/Amy|Ben|Cara/);

		const twoPairs = wordsOf(build({ ...base, topPartners: { count: 2, holders: [[amy, ben], [cara, dan]] } }));
		expect(twoPairs).toContain("PAIRS2");
		expect(twoPairs.join()).not.toMatch(/Amy|Ben|Cara|Dan/);
	});

	it("隱藏姓名時同一人編號相同且文字不含任何原姓名", () => {
		const words = wordsOf(build(computeSessionRecap(buildEntries()), true));

		const closest = words.indexOf("CLOSEST of 5");
		expect(words.slice(closest + 1, closest + 6)).toEqual(["P1", "P2", "13 : 11", "P3", "P4"]);
		expect(words[words.indexOf(text.longestWinStreak) + 1]).toBe("P1");
		expect(words[words.indexOf(text.topPartners) + 1]).toBe("P1+P2");
		for (const id of ["a", "b", "c", "d", "e"]) {
			expect(words.join("\n")).not.toContain(defaultName(id));
		}
	});
});
