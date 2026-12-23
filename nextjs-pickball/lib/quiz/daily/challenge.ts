// 每日挑戰的編號與題組，全站與兩語系相同。起始日、種子與洗牌順序都是題目的定義，
// 上線後不可改：改任何一處，所有日期的題目都會變，已存的紀錄也對不上。
import type { Question, ShuffledQuestion } from "@/data/quiz/questions";
import { shuffleArray, toShuffledQuestion, type RandomSource } from "@/lib/quiz/shuffle";

export const DAILY_QUESTION_COUNT = 5;

const DAY_MS = 24 * 60 * 60 * 1000;
// 台灣沒有日光節約時間，台北時間固定為 UTC+8。
const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000;
const FIRST_CHALLENGE_DAY = Date.UTC(2026, 11, 21) / DAY_MS;

// 與輪次編號（0、1、2…）錯開，避免題序與選項順序用到同一串亂數。
const OPTION_SEED_OFFSET = 0x10000;

/** 挑戰編號：以台北時間的日期計，2026-12-21 為第 1 號；更早的時間（裝置時鐘不準）一律視為第 1 號。 */
export function getChallengeNumber(now: number): number {
	const taipeiDay = Math.floor((now + TAIPEI_OFFSET_MS) / DAY_MS);
	return Math.max(1, taipeiDay - FIRST_CHALLENGE_DAY + 1);
}

/** mulberry32：同一個種子在任何瀏覽器都得到相同的亂數序列。 */
function createSeededRandom(seed: number): RandomSource {
	let state = seed | 0;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
	};
}

/**
 * 取得某一號挑戰的題組，只由題庫與編號決定。
 * 每輪把整份題庫洗牌一次、每天依序取 5 題，所以同一輪內不會重複；選項順序每天另外洗牌。
 */
export function getDailyQuestions(bank: readonly Question[], challengeNumber: number): ShuffledQuestion[] {
	const daysPerCycle = Math.floor(bank.length / DAILY_QUESTION_COUNT);
	const dayIndex = challengeNumber - 1;
	const cycle = Math.floor(dayIndex / daysPerCycle);
	const start = (dayIndex % daysPerCycle) * DAILY_QUESTION_COUNT;
	const questions = shuffleArray(bank, createSeededRandom(cycle)).slice(start, start + DAILY_QUESTION_COUNT);
	const optionRandom = createSeededRandom(OPTION_SEED_OFFSET + challengeNumber);
	return questions.map((question) => toShuffledQuestion(question, optionRandom));
}
