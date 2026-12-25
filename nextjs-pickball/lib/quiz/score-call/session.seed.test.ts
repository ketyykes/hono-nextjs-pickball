import { describe, expect, it } from "vitest";
import { answerQuestion, nextQuestion, startSession, type DrillSession } from "./session";

/** 依序作答，回傳前三題計分題 */
function firstScoredQuestions(start: DrillSession, isRight: (scoredIndex: number) => boolean) {
	const questions = [];
	let session = start;
	while (questions.length < 3) {
		const { question, practiceLeft } = session;
		const right = practiceLeft > 0 || isRight(questions.length);
		if (practiceLeft === 0) questions.push(question);
		const wrongIndex = question.correctIndex === 0 ? 1 : 0;
		session = nextQuestion(answerQuestion(session, right ? question.correctIndex : wrongIndex), Math.random);
	}
	return questions;
}

describe("報分練習的種子", () => {
	it("計分題只由種子與題號決定", () => {
		const withPractice = startSession(Math.random, { withPractice: true, seed: 72 });
		const skipped = startSession(Math.random, { withPractice: false, seed: 72 });
		const questions = firstScoredQuestions(withPractice, () => true);

		expect(withPractice.seed).toBe(72);
		expect(firstScoredQuestions(skipped, (index) => index === 2)).toEqual(questions);
		expect(firstScoredQuestions(startSession(Math.random, { withPractice: false, seed: 73 }), () => true)).not.toEqual(questions);
		// 沒有指定時由亂數產生，換一輪就換題目
		expect(startSession(() => 0.5, { withPractice: false }).seed).toBe(2 ** 31);
	});
});
