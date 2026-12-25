// 題庫只能以型別匯入：題庫由呼叫端（server 端頁面依語系選定）傳入，
// 否則所有語系的題庫都會被打進 client bundle。
import type { Question, ShuffledQuestion } from "@/data/quiz/questions";

/** 亂數來源，回傳值範圍與 `Math.random` 相同（0 以上、小於 1）。 */
export type RandomSource = () => number;

/** mulberry32：同一個種子在任何瀏覽器都得到相同的亂數序列。每日挑戰與報分練習的題目依賴它，不可改。 */
export function createSeededRandom(seed: number): RandomSource {
	let state = seed | 0;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
	};
}

/** Fisher-Yates 洗牌，不改動傳入的陣列。 */
export function shuffleArray<T>(items: readonly T[], random: RandomSource = Math.random): T[] {
	const result = [...items];
	for (let i = result.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[result[i], result[j]] = [result[j], result[i]];
	}
	return result;
}

/**
 * 洗牌單選題的選項並回傳洗牌後正解的索引。
 * 初次抽題與「只重考錯題」共用：重考時使用者已看過綠色正解，不重洗就只是在背位置。
 */
export function shuffleOptions(
	options: readonly string[],
	correctIndex: number,
	random: RandomSource = Math.random,
): { options: string[]; shuffledCorrectIndex: number } {
	const indices = shuffleArray([...options.keys()], random);
	return {
		options: indices.map((i) => options[i]),
		shuffledCorrectIndex: indices.indexOf(correctIndex),
	};
}

/**
 * 把題庫的一題轉成作答用的題目：
 * - multiple-choice：選項 Fisher-Yates 洗牌，shuffledCorrectIndex 同步更新。
 * - true-false：選項固定為「正確在前、錯誤在後」（文字由 QuestionCard 依語系帶入），shuffledCorrectIndex = correct ? 0 : 1。
 */
export function toShuffledQuestion(question: Question, random: RandomSource = Math.random): ShuffledQuestion {
	if (question.type === "true-false") {
		return { ...question, shuffledCorrectIndex: question.correct ? 0 : 1 };
	}
	const { correctIndex, ...rest } = question;
	return { ...rest, ...shuffleOptions(question.options, correctIndex, random) };
}
