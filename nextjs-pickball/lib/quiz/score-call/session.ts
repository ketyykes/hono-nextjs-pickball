// 報分練習一輪的進度：前幾題可為不計分的練習題，之後答錯三題就結束。
import { createSeededRandom, type RandomSource } from "@/lib/quiz/shuffle";
import {
	createQuestion,
	PRACTICE_STAGES,
	stageAt,
	topicOf,
	type DrillQuestion,
	type DrillTopic,
} from "./question";

export const MAX_MISSES = 3;

export interface DrillSession {
	/** 決定這一輪的計分題；相同種子得到同一組題目。 */
	seed: number;
	/** 剩下幾題練習題，含目前這題；0 代表目前是計分題。 */
	practiceLeft: number;
	question: DrillQuestion;
	/** 目前這題選了哪個選項；還沒作答為 `null`。 */
	selected: number | null;
	correctCount: number;
	/** 計分題中答錯的類別，依發生順序。 */
	missedTopics: readonly DrillTopic[];
	isFinished: boolean;
}

/** 第幾題計分題（從 0 起算）；每題各自起算亂數，所以不受練習題與作答結果影響。 */
function createScoredQuestion(seed: number, scoredIndex: number): DrillQuestion {
	return createQuestion(stageAt(scoredIndex), createSeededRandom(seed ^ Math.imul(scoredIndex + 1, 0x9e3779b1)));
}

/** 開始一輪。`random` 只用在練習題，以及沒有指定 `seed` 時產生種子。 */
export function startSession(random: RandomSource, options: { withPractice: boolean; seed?: number }): DrillSession {
	const seed = options.seed ?? Math.floor(random() * 2 ** 32);
	return {
		seed,
		practiceLeft: options.withPractice ? PRACTICE_STAGES.length : 0,
		question: options.withPractice ? createQuestion(PRACTICE_STAGES[0], random) : createScoredQuestion(seed, 0),
		selected: null,
		correctCount: 0,
		missedTopics: [],
		isFinished: false,
	};
}

/** 作答。已作答、已結束或沒有這個選項時原樣回傳。 */
export function answerQuestion(session: DrillSession, optionIndex: number): DrillSession {
	const { question } = session;
	if (session.selected !== null || session.isFinished || optionIndex >= question.options.length) return session;

	const answered = { ...session, selected: optionIndex };
	if (session.practiceLeft > 0) return answered;
	if (optionIndex === question.correctIndex) return { ...answered, correctCount: session.correctCount + 1 };
	return { ...answered, missedTopics: [...session.missedTopics, topicOf(question)] };
}

/** 作答後前往下一題；已經錯滿三題則結束這一輪。 */
export function nextQuestion(session: DrillSession, random: RandomSource): DrillSession {
	if (session.selected === null || session.isFinished) return session;
	if (session.missedTopics.length >= MAX_MISSES) return finishSession(session);

	const practiceLeft = Math.max(session.practiceLeft - 1, 0);
	const question =
		practiceLeft > 0
			? createQuestion(PRACTICE_STAGES[PRACTICE_STAGES.length - practiceLeft], random)
			: createScoredQuestion(session.seed, session.correctCount + session.missedTopics.length);
	return { ...session, practiceLeft, question, selected: null };
}

export function finishSession(session: DrillSession): DrillSession {
	return { ...session, isFinished: true };
}

/** 錯最多次的類別；次數相同時取最近錯的。沒有錯題時為 `null`。 */
export function weakestTopic(missedTopics: readonly DrillTopic[]): DrillTopic | null {
	const countOf = (topic: DrillTopic) => missedTopics.filter((missed) => missed === topic).length;
	let weakest: DrillTopic | null = null;
	for (const topic of missedTopics) {
		if (weakest === null || countOf(topic) >= countOf(weakest)) weakest = topic;
	}
	return weakest;
}
