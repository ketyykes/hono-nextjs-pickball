import { describe, expect, it } from "vitest";
import { createSeededRandom } from "@/tests/helpers/seeded-random";
import { createQuestion, stageAt, type DrillQuestion, type DrillStage } from "./question";

const STAGES: readonly DrillStage[] = [
	"singles",
	"point",
	"secondServer",
	"sideOut",
	"opening",
	"deuce",
	"side",
	"mixed",
];
const SEEDS = Array.from({ length: 500 }, (_, seed) => seed);

function questionsOf(stage: DrillStage): DrillQuestion[] {
	return SEEDS.map((seed) => createQuestion(stage, createSeededRandom(seed)));
}

/** 獨立的期望值：只看題目欄位，不呼叫核心計分。 */
function expectedAnswer({ ask, currentCall, currentSide, outcome }: DrillQuestion): string {
	if (ask === "side") {
		if (outcome === "sideOut") return "right";
		return currentSide === "right" ? "left" : "right";
	}
	const [serving, receiving, server] = currentCall.split("-").map(Number);
	let scores = [serving, receiving];
	let nextServer = 2;
	if (outcome === "point") {
		scores = [serving + 1, receiving];
		nextServer = server;
	}
	if (outcome === "sideOut") {
		scores = [receiving, serving];
		nextServer = 1;
	}
	return (server === undefined ? scores : [...scores, nextServer]).join("-");
}

describe("報分練習的出題", () => {
	it("每一種題目的正解都符合計分規則", () => {
		for (const stage of STAGES) {
			for (const [seed, question] of questionsOf(stage).entries()) {
				const label = `${stage} 種子 ${seed}`;
				const answer = question.options[question.correctIndex];
				expect(answer, label).toBe(expectedAnswer(question));
				if (question.ask === "call" && question.outcome === "point") {
					// 這局已經結束就不會再報分
					const [serving, receiving] = answer.split("-").map(Number);
					expect(serving >= 11 && serving - receiving >= 2, label).toBe(false);
				}
			}
		}
	});

	it("報分題固定三個選項且恰有一個正解", () => {
		for (const stage of STAGES) {
			for (const [seed, { ask, options }] of questionsOf(stage).entries()) {
				const label = `${stage} 種子 ${seed}`;
				if (ask === "side") {
					expect(options, label).toEqual(["left", "right"]);
				} else {
					expect([options.length, new Set(options).size], label).toEqual([3, 3]);
				}
			}
		}
	});

	it("相同種子得到相同的題目", () => {
		for (const stage of STAGES) {
			expect(createQuestion(stage, createSeededRandom(7)), stage).toEqual(
				createQuestion(stage, createSeededRandom(7)),
			);
		}
	});

	it("計分題由單打開始逐步變難，最後輪流出發球側與綜合題", () => {
		expect(Array.from({ length: 14 }, (_, index) => stageAt(index))).toEqual([
			"singles",
			"singles",
			"point",
			"point",
			"secondServer",
			"secondServer",
			"sideOut",
			"sideOut",
			"opening",
			"deuce",
			"side",
			"mixed",
			"side",
			"mixed",
		]);
	});

	it("各種題目只出該種局面", () => {
		for (const { mode, currentCall } of questionsOf("singles")) {
			expect(mode).toBe("singles");
			expect(currentCall).toMatch(/^\d+-\d+$/);
		}
		for (const stage of ["point", "secondServer", "sideOut"] as const) {
			for (const { mode, outcome } of questionsOf(stage)) expect([mode, outcome]).toEqual(["doubles", stage]);
		}
		for (const { currentCall } of questionsOf("secondServer")) expect(currentCall).toMatch(/-1$/);
		for (const { currentCall } of questionsOf("sideOut")) expect(currentCall).toMatch(/-2$/);
		for (const { currentCall } of questionsOf("opening")) expect(currentCall).toBe("0-0-2");
		for (const { currentCall } of questionsOf("deuce")) {
			const [serving, receiving] = currentCall.split("-").map(Number);
			expect(Math.min(serving, receiving), currentCall).toBeGreaterThanOrEqual(10);
		}
		// 延長題領先、平手、落後都要出現，否則很快就重複
		const leads = questionsOf("deuce").map(({ currentCall }) => {
			const [serving, receiving] = currentCall.split("-").map(Number);
			return Math.sign(serving - receiving);
		});
		expect(new Set(leads)).toEqual(new Set([-1, 0, 1]));
		const mixed = questionsOf("mixed");
		expect(new Set(mixed.map(({ outcome }) => outcome))).toEqual(new Set(["point", "secondServer", "sideOut"]));
		expect(mixed.every(({ ask, mode }) => ask === "call" && mode === "doubles")).toBe(true);
		for (const { ask } of questionsOf("side")) expect(ask).toBe("side");
	});
});
