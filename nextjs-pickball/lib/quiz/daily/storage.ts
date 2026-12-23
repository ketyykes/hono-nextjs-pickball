// 每日挑戰紀錄的讀寫：只存在這台裝置，儲存不可用時當作沒有紀錄，仍可作答。
import { DAILY_QUESTION_COUNT } from "./challenge";
import { EMPTY_DAILY_RECORD, type DailyRecord, type DailyResult } from "./record";

export const DAILY_RECORD_KEY = "quiz:daily:v1";
export const DAILY_PROGRESS_KEY = "quiz:daily:progress:v1";

function isNonNegativeInteger(value: unknown): value is number {
	return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

/** 編號與所選索引的格式正確；題數由呼叫端檢查，已完成與作答中的要求不同。 */
function hasChoices(value: unknown): value is DailyResult {
	if (typeof value !== "object" || value === null) return false;
	const result = value as Record<string, unknown>;
	return (
		isNonNegativeInteger(result.number) &&
		result.number >= 1 &&
		Array.isArray(result.choices) &&
		result.choices.every(isNonNegativeInteger)
	);
}

function isResult(value: unknown): value is DailyResult {
	return hasChoices(value) && value.choices.length === DAILY_QUESTION_COUNT;
}

function isProgress(value: unknown): value is DailyResult {
	return hasChoices(value) && value.choices.length >= 1 && value.choices.length < DAILY_QUESTION_COUNT;
}

function isRecord(value: unknown): value is DailyRecord {
	if (typeof value !== "object" || value === null) return false;
	const record = value as Record<string, unknown>;
	return (
		(record.last === null || isResult(record.last)) &&
		isNonNegativeInteger(record.streak) &&
		// 有完成過就至少連續 1 天
		(record.last === null || record.streak >= 1) &&
		isNonNegativeInteger(record.bestStreak)
	);
}

export function loadDailyRecord(): DailyRecord {
	try {
		const raw = localStorage.getItem(DAILY_RECORD_KEY);
		if (raw === null) return EMPTY_DAILY_RECORD;
		const parsed: unknown = JSON.parse(raw);
		return isRecord(parsed) ? parsed : EMPTY_DAILY_RECORD;
	} catch {
		return EMPTY_DAILY_RECORD;
	}
}

export function saveDailyRecord(record: DailyRecord): void {
	try {
		localStorage.setItem(DAILY_RECORD_KEY, JSON.stringify(record));
	} catch {
		// 無痕模式或儲存空間被禁用時只是不保存紀錄，不影響作答與看成績
	}
}

/** 讀取作答到一半的進度：已選的索引，1 到 4 題。沒有進度或資料損壞時為 `null`。 */
export function loadDailyProgress(): DailyResult | null {
	try {
		const parsed: unknown = JSON.parse(localStorage.getItem(DAILY_PROGRESS_KEY) ?? "null");
		return isProgress(parsed) ? parsed : null;
	} catch {
		return null;
	}
}

export function saveDailyProgress(progress: DailyResult): void {
	try {
		localStorage.setItem(DAILY_PROGRESS_KEY, JSON.stringify(progress));
	} catch {
		// 同上：不保存進度，仍可繼續作答
	}
}

/** 清除指定編號的進度；進度屬於其他編號時不動，避免停在前一天的分頁刪掉今天的進度。 */
export function clearDailyProgress(challengeNumber: number): void {
	try {
		if (loadDailyProgress()?.number === challengeNumber) localStorage.removeItem(DAILY_PROGRESS_KEY);
	} catch {
		// 同上：清不掉時，當天有紀錄就不會讀進度
	}
}
