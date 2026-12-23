// 每日挑戰紀錄的讀寫：只存在這台裝置，儲存不可用時當作沒有紀錄，仍可作答。
import { DAILY_QUESTION_COUNT } from "./challenge";
import { EMPTY_DAILY_RECORD, type DailyRecord, type DailyResult } from "./record";

export const DAILY_RECORD_KEY = "quiz:daily:v1";

function isNonNegativeInteger(value: unknown): value is number {
	return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isResult(value: unknown): value is DailyResult {
	if (typeof value !== "object" || value === null) return false;
	const result = value as Record<string, unknown>;
	return (
		isNonNegativeInteger(result.number) &&
		result.number >= 1 &&
		Array.isArray(result.choices) &&
		result.choices.length === DAILY_QUESTION_COUNT &&
		result.choices.every(isNonNegativeInteger)
	);
}

function isRecord(value: unknown): value is DailyRecord {
	if (typeof value !== "object" || value === null) return false;
	const record = value as Record<string, unknown>;
	return (
		(record.last === null || isResult(record.last)) &&
		isNonNegativeInteger(record.streak) &&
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
