import { describe, expect, it } from "vitest";
import { createSeededRandom } from "@/tests/helpers/seeded-random";
import { topicOf } from "./question";
import { answerQuestion, nextQuestion, startSession, weakestTopic, type DrillSession } from "./session";

const random = createSeededRandom(2);

function answerRight(session: DrillSession): DrillSession {
	return answerQuestion(session, session.question.correctIndex);
}

function answerWrong(session: DrillSession): DrillSession {
	return answerQuestion(session, session.question.correctIndex === 0 ? 1 : 0);
}

describe("報分練習的一輪", () => {
	it("前三題為練習題，答錯不計次", () => {
		let session = startSession(random, { withPractice: true });
		const practice: unknown[] = [];
		for (let count = 0; count < 3; count++) {
			practice.push([session.practiceLeft, topicOf(session.question)]);
			session = nextQuestion(answerWrong(session), random);
		}

		expect(practice).toEqual([
			[3, "singles"],
			[2, "point"],
			[1, "sideOut"],
		]);
		expect(session).toMatchObject({ practiceLeft: 0, correctCount: 0, missedTopics: [], isFinished: false });
	});

	it("不含練習題時直接從計分題開始", () => {
		const session = startSession(random, { withPractice: false });
		expect(session.practiceLeft).toBe(0);
		expect(session.question.mode).toBe("singles");
	});

	it("答錯三題後結束，之前答對的題數保留", () => {
		let session = startSession(random, { withPractice: false });
		for (const answer of [answerRight, answerRight, answerWrong, answerWrong]) {
			session = nextQuestion(answer(session), random);
		}

		const lastAnswered = answerWrong(session);
		// 還要讓人看完這一題的原因
		expect(lastAnswered.isFinished).toBe(false);
		expect(lastAnswered.missedTopics).toHaveLength(3);
		expect(nextQuestion(lastAnswered, random)).toMatchObject({ isFinished: true, correctCount: 2 });
	});

	it("作答後不能改答案，未作答不能前往下一題", () => {
		const session = startSession(random, { withPractice: false });
		expect(nextQuestion(session, random)).toBe(session);
		expect(answerQuestion(session, session.question.options.length)).toBe(session);

		const answered = answerWrong(session);
		expect(answerRight(answered)).toBe(answered);
	});

	it("最常錯的類別取次數最多者，次數相同取最近錯的", () => {
		expect(weakestTopic(["side", "point", "side"])).toBe("side");
		expect(weakestTopic(["point", "secondServer", "sideOut"])).toBe("sideOut");
		expect(weakestTopic([])).toBeNull();
	});
});
