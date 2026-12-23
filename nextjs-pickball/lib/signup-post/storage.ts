// 上次填的開團內容：只存在這台裝置，下次開團只要改日期。
import { EMPTY_SIGNUP_POST, MAX_CAPACITY, MIN_CAPACITY, type SignupPostFields } from "./signup-post";

export const SIGNUP_POST_KEY = "signup-post:draft:v1";

/** 逐欄檢查，缺少或型別不符的欄位用預設值；`today`（YYYY-MM-DD）之前的日期清空，避免把上一團的日期發出去。 */
export function loadSignupPost(today: string): SignupPostFields {
	try {
		const stored: unknown = JSON.parse(localStorage.getItem(SIGNUP_POST_KEY) ?? "null");
		if (typeof stored !== "object" || stored === null) return EMPTY_SIGNUP_POST;
		const saved = stored as Partial<Record<keyof SignupPostFields, unknown>>;
		const text = (key: keyof SignupPostFields) => {
			const value = saved[key];
			return typeof value === "string" ? value : "";
		};
		const { capacity } = saved;
		const isCapacityValid =
			typeof capacity === "number" &&
			Number.isInteger(capacity) &&
			capacity >= MIN_CAPACITY &&
			capacity <= MAX_CAPACITY;
		const date = text("date");
		return {
			title: text("title"),
			// 同為 YYYY-MM-DD，字串順序即日期順序
			date: /^\d{4}-\d{2}-\d{2}$/u.test(date) && date >= today ? date : "",
			startTime: text("startTime"),
			endTime: text("endTime"),
			place: text("place"),
			fee: text("fee"),
			level: text("level"),
			note: text("note"),
			host: text("host"),
			capacity: isCapacityValid ? capacity : EMPTY_SIGNUP_POST.capacity,
			includeCheatsheet: saved.includeCheatsheet !== false,
		};
	} catch {
		return EMPTY_SIGNUP_POST;
	}
}

export function saveSignupPost(fields: SignupPostFields): void {
	try {
		localStorage.setItem(SIGNUP_POST_KEY, JSON.stringify(fields));
	} catch {
		// 無痕模式或儲存空間被禁用時只是下次要重填，不影響這次使用
	}
}
