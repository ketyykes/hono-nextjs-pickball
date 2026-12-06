import { describe, it, expect } from "vitest";

import enMessages from "@/messages/en.json";
import { QUESTION_BANK_EN } from "@/data/quiz/questions.en";

// 路徑不存在或不是字串時直接失敗並帶出 key，避免斷言對 undefined 靜默通過。
function getEn(key: string): string {
	let node: unknown = enMessages;
	for (const part of key.split(".")) {
		if (node === null || typeof node !== "object" || !Object.hasOwn(node, part)) {
			throw new Error(`找不到 ${key}（en）`);
		}
		node = (node as Record<string, unknown>)[part];
	}
	if (typeof node !== "string") {
		throw new Error(`${key}（en）不是字串`);
	}
	return node;
}

// 找不到題目時直接失敗並帶出 id，避免斷言對 undefined 靜默通過。
function getEnQuestionExplanation(id: string): string {
	const found = QUESTION_BANK_EN.find((q) => q.id === id);
	if (!found) {
		throw new Error(`找不到題目 ${id}（en）`);
	}
	return found.explanation;
}

function mustInclude(key: string, parts: string[]) {
	const value = getEn(key);
	parts.forEach((part) => {
		expect(value.includes(part), `${key} en 應含「${part}」：${value}`).toBe(true);
	});
}

function mustExclude(key: string, parts: string[]) {
	const value = getEn(key);
	parts.forEach((part) => {
		expect(value.includes(part), `${key} en 不應含「${part}」：${value}`).toBe(false);
	});
}

function findKeysMatching(node: unknown, pattern: RegExp, path: string[] = []): string[] {
	if (typeof node === "string") {
		return pattern.test(node) ? [path.join(".")] : [];
	}
	if (node !== null && typeof node === "object") {
		return Object.entries(node).flatMap(([name, child]) => findKeysMatching(child, pattern, [...path, name]));
	}
	return [];
}

// 英文文案忠於中文原意與站內稱呼：新片段須存在、舊的說法不得回來。
describe("英文文案驗收", () => {
	it("名單頁的英文稱呼統一為 the Players page", () => {
		mustInclude("matchStage.controls.insufficientPlayers", ["on the Players page"]);
		mustInclude("matchStage.emptyStage.noPlayersDescription", ["on the Players page"]);
		mustInclude("matchStage.emptyMatches.description", ["Go to the Players page"]);
		expect(getEn("matchStage.emptyMatches.goToRoster"), "matchStage.emptyMatches.goToRoster").toBe("Go to Players");
		const offenders = findKeysMatching(enMessages, /roster page/i);
		expect(offenders, `en.json 仍有值含 roster page：${offenders.join("、")}`).toEqual([]);
	});

	it("台灣在地價位與全球品牌的英文描述與中文一致", () => {
		expect(getEn("tour.carbonDesc"), "tour.carbonDesc").toBe("Responsive, great control, mid-to-high price in Taiwan");
		expect(getEn("tour.fiberglassDesc"), "tour.fiberglassDesc").toBe("Affordable in Taiwan, durable, powerful");
		expect(getEn("guide.brands.title"), "guide.brands.title").toBe(
			"Well-known global brands, each with its own strengths (stars show Taiwan price levels)",
		);
	});

	it("指南段落標題使用 sentence case", () => {
		expect(getEn("guide.twMarket.title"), "guide.twMarket.title").toBe(
			"Where to buy in Taiwan: Taiwan market prices (NT$)",
		);
		expect(getEn("guide.levels.title"), "guide.levels.title").toBe("Skill level guide (for self-assessment)");
		expect(getEn("guide.conclusion.title"), "guide.conclusion.title").toBe(
			"Conclusion: key decisions from rules to gear",
		);
	});

	it("指南與測驗的英文敘述不弱化或漏譯中文原意", () => {
		mustInclude("guide.serve.p1", ["You get only one serve attempt; unlike tennis, there is no second attempt."]);
		mustExclude("guide.serve.p1", ["(unlike tennis)"]);
		mustInclude("guide.scoring.tip", [
			"though it is not allowed in some events (such as double-elimination doubles and the USA Pickleball National Championships).",
		]);
		mustExclude("guide.scoring.tip", ["may not"]);
		mustInclude("guide.twMarket.p1", ["<strong>Decathlon</strong> (the most convenient option)"]);
		mustExclude("guide.twMarket.p1", ["the easiest way to get started", "the most convenient place to buy"]);
		const explanation = getEnQuestionExplanation("score-04");
		expect(
			explanation.includes("so the score is called 0-0-2, and losing one rally is a side out."),
			`score-04 en 解說應含開局輸一球即換邊發球：${explanation}`,
		).toBe(true);
	});

	it("資料工具的英文說明與錯誤訊息符合中文所述條件", () => {
		const rule = getEn("matchmakerData.appendRuleSamePerson");
		const expectedStart =
			"A player whose name exactly matches a cloud player's, or who is already in the cloud, is treated as the same person: they are not added again and the cloud data is not overwritten.";
		expect(rule.startsWith(expectedStart), `matchmakerData.appendRuleSamePerson 應以定稿首句開頭：${rule}`).toBe(true);
		mustExclude("matchmakerData.appendRuleSamePerson", ["whose name matches one already in the cloud exactly"]);
		mustInclude("errors.transfer.invalidJson", ["It may have been damaged or edited by hand, so no data was imported."]);
		mustExclude("errors.transfer.invalidJson", ["It may be damaged"]);
		["errors.transfer.localStorageUnavailable", "errors.transfer.unsupportedVersion"].forEach((key) => {
			mustInclude(key, [", so no data was imported."]);
			mustExclude(key, [", and no data was imported"]);
		});
	});
});
