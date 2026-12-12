import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { WrongAnswerReview } from "./WrongAnswerReview";
import type { WrongAnswer } from "@/hooks/useQuiz";
import zh from "@/messages/zh-TW.json";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";

/** 比對前把連續空白正規化：英文標籤結尾帶一個半形空白，不同標記寫法的空白數不應影響斷言。 */
function normalize(text: string | null): string {
	return (text ?? "").replace(/\s+/g, " ").trim();
}

/** 連結的可及名稱：翻譯值去掉 srOnly 標籤後的整串文字。 */
function stripTags(value: string): string {
	return normalize(value.replace(/<\/?srOnly>/g, ""));
}

/**
 * 連結名稱的比對器：happy-dom 計算可及名稱時，會在一般文字與 sr-only 的 span 之間補一個空白，
 * 所以以「忽略空白」比對，不綁死該空白。
 */
function linkNameOf(value: string): (accessibleName: string) => boolean {
	const expected = stripTags(value).replace(/\s+/g, "");
	return (accessibleName) => accessibleName.replace(/\s+/g, "") === expected;
}

/** 斷言 haystack 依序含有 needles（各自可在任意位置，但先後順序固定）。 */
function expectInOrder(haystack: string, needles: string[]) {
	let from = 0;
	for (const needle of needles) {
		const at = haystack.indexOf(normalize(needle), from);
		expect(at, `依序找不到「${needle}」於「${haystack}」`).toBeGreaterThanOrEqual(0);
		from = at + normalize(needle).length;
	}
}

// 單選題：選了第 2 個選項（索引 1），正解為第 1 個（索引 0）；是非題：敘述正確，選了「錯誤」（索引 1）。
function zhWrongAnswers(): WrongAnswer[] {
	return [
		{
			question: {
				id: "review-mc",
				type: "multiple-choice",
				guideAnchor: "kitchen",
				text: "非截擊區是哪一塊區域？",
				options: ["甲選項", "乙選項", "丙選項"],
				explanation: "非截擊區是球網兩側的七英尺區域。",
				shuffledCorrectIndex: 0,
			},
			selectedOption: 1,
		},
		{
			question: {
				id: "review-tf",
				type: "true-false",
				guideAnchor: "serve",
				text: "發球必須在腰部以下擊球。",
				correct: true,
				explanation: "發球時擊球點必須低於腰部。",
				shuffledCorrectIndex: 0,
			},
			selectedOption: 1,
		},
	];
}

function enWrongAnswers(): WrongAnswer[] {
	return [
		{
			question: {
				id: "review-mc-en",
				type: "multiple-choice",
				guideAnchor: "kitchen",
				text: "Which area is the kitchen?",
				options: ["Option Alpha", "Option Beta", "Option Gamma"],
				explanation: "The kitchen is the seven-foot zone on both sides of the net.",
				shuffledCorrectIndex: 0,
			},
			selectedOption: 1,
		},
		{
			question: {
				id: "review-tf-en",
				type: "true-false",
				guideAnchor: "serve",
				text: "The serve must be struck below the waist.",
				correct: true,
				explanation: "The contact point of a serve must be below the waist.",
				shuffledCorrectIndex: 0,
			},
			selectedOption: 1,
		},
	];
}

describe("WrongAnswerReview", () => {
	it("錯題回顧列出每一題的題目、你的答案、正確答案與解說", () => {
		const wrongAnswers = zhWrongAnswers();
		render(<WrongAnswerReview wrongAnswers={wrongAnswers} />);

		expect(screen.getByRole("heading", { name: zh.quiz.result.reviewHeading })).toBeTruthy();

		const items = screen.getAllByRole("listitem");
		expect(items).toHaveLength(2);

		const first = normalize(items[0].textContent);
		expectInOrder(first, [
			wrongAnswers[0].question.text,
			zh.quiz.result.yourAnswerLabel + "乙選項",
			zh.quiz.result.correctAnswerLabel + "甲選項",
			zh.quiz.explanationLabel + wrongAnswers[0].question.explanation,
		]);

		const second = normalize(items[1].textContent);
		expectInOrder(second, [
			wrongAnswers[1].question.text,
			zh.quiz.result.yourAnswerLabel + zh.quiz.falseOption,
			zh.quiz.result.correctAnswerLabel + zh.quiz.trueOption,
			zh.quiz.explanationLabel + wrongAnswers[1].question.explanation,
		]);
	});

	it("看規則連結指向指南首頁的對應段落並另開分頁", () => {
		render(<WrongAnswerReview wrongAnswers={zhWrongAnswers()} />);

		const items = screen.getAllByRole("listitem");
		const expectedHrefs = ["/#kitchen", "/#serve"];
		items.forEach((item, index) => {
			const links = within(item).getAllByRole("link");
			expect(links).toHaveLength(1);
			expect(normalize(links[0].textContent)).toBe(stripTags(zh.quiz.result.reviewRuleLink));
			expect(within(item).getByRole("link", { name: linkNameOf(zh.quiz.result.reviewRuleLink) })).toBe(links[0]);
			expect(links[0].getAttribute("href")).toBe(expectedHrefs[index]);
			expect(links[0].getAttribute("target")).toBe("_blank");
			expect(links[0].getAttribute("rel")).toBe("noopener noreferrer");
		});
	});

	it("沒有錯題時不渲染錯題回顧", () => {
		const { container } = render(<WrongAnswerReview wrongAnswers={[]} />);
		expect(container.childElementCount).toBe(0);
	});

	it("英文語系下錯題回顧的標題、標籤與連結文字為英文", () => {
		setTestLocale("en");
		const wrongAnswers = enWrongAnswers();
		const { container } = render(<WrongAnswerReview wrongAnswers={wrongAnswers} />);

		expect(screen.getByRole("heading", { name: en.quiz.result.reviewHeading })).toBeTruthy();

		const items = screen.getAllByRole("listitem");
		expect(items).toHaveLength(2);

		expectInOrder(normalize(items[0].textContent), [
			wrongAnswers[0].question.text,
			en.quiz.result.yourAnswerLabel + "Option Beta",
			en.quiz.result.correctAnswerLabel + "Option Alpha",
			en.quiz.explanationLabel + wrongAnswers[0].question.explanation,
		]);
		expectInOrder(normalize(items[1].textContent), [
			wrongAnswers[1].question.text,
			en.quiz.result.yourAnswerLabel + en.quiz.falseOption,
			en.quiz.result.correctAnswerLabel + en.quiz.trueOption,
			en.quiz.explanationLabel + wrongAnswers[1].question.explanation,
		]);

		for (const item of items) {
			expect(within(item).getByRole("link", { name: linkNameOf(en.quiz.result.reviewRuleLink) })).toBeTruthy();
		}
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});
});
