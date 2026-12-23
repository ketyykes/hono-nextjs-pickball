// 開團接龍文：把欄位組成可貼進群組的文字。收單後要能原樣貼回「貼上接龍點名」，
// 而解析把「數字開頭的行」當成名單，所以標題以括號包住、每一項都以欄位名稱開頭、使用者輸入的換行一律改為空白。

export const MIN_CAPACITY = 4;
export const MAX_CAPACITY = 40;

export interface SignupPostFields {
	readonly title: string;
	/** YYYY-MM-DD，空字串代表未填 */
	readonly date: string;
	/** HH:MM，空字串代表未填 */
	readonly startTime: string;
	readonly endTime: string;
	readonly place: string;
	readonly fee: string;
	readonly level: string;
	readonly note: string;
	readonly host: string;
	readonly capacity: number;
	readonly includeCheatsheet: boolean;
}

export const EMPTY_SIGNUP_POST: SignupPostFields = {
	title: "",
	date: "",
	startTime: "",
	endTime: "",
	place: "",
	fee: "",
	level: "",
	note: "",
	host: "",
	capacity: 8,
	// 接龍時每個人都會重貼整則訊息，連結也跟著重貼，所以預設不加
	includeCheatsheet: false,
};

/** 會各自輸出成一行的項目，依輸出順序。 */
export type SignupPostLine = "date" | "time" | "place" | "fee" | "level" | "note";

/** 依語系提供的字詞；由元件以翻譯組成。 */
export interface SignupPostWording {
	readonly defaultTitle: string;
	/** 標題行，須以括號開頭，標題以數字開頭時才不會被當成名單 */
	readonly title: (title: string) => string;
	readonly line: (name: SignupPostLine, value: string) => string;
	readonly date: (date: string) => string;
	readonly time: (start: string, end: string) => string;
	readonly capacity: (count: number) => string;
	/** 第 1 號的主揪；附註須放在括號內，貼回點名時才不會變成名字的一部分 */
	readonly host: (name: string) => string;
	readonly howTo: string;
	readonly cheatsheet: string;
}

/** 是否為真的存在的日期（YYYY-MM-DD）；瀏覽器的日期欄位可以打出五位數的年份。 */
export function isCalendarDate(value: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
	const date = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function singleLine(value: string): string {
	return value.replace(/\s+/gu, " ").trim();
}

/** 沒有填的項目不輸出。名單放最後，接龍時每個人複製整則，說明與連結都留在名單上方。 */
export function buildSignupPost(fields: SignupPostFields, wording: SignupPostWording): string {
	const { startTime, endTime } = fields;
	const values: readonly (readonly [SignupPostLine, string])[] = [
		["date", isCalendarDate(fields.date) ? wording.date(fields.date) : ""],
		["time", startTime === "" && endTime === "" ? "" : wording.time(startTime, endTime)],
		["place", singleLine(fields.place)],
		["fee", singleLine(fields.fee)],
		["level", singleLine(fields.level)],
		["note", singleLine(fields.note)],
	];
	const details = values.filter(([, value]) => value !== "").map(([name, value]) => wording.line(name, value));
	const host = singleLine(fields.host);
	const slots = Array.from({ length: fields.capacity }, (_, index) => `${index + 1}.`);
	if (host !== "") slots[0] += ` ${wording.host(host)}`;

	return [
		wording.title(singleLine(fields.title) || wording.defaultTitle),
		...details,
		wording.capacity(fields.capacity),
		...(fields.includeCheatsheet ? [wording.cheatsheet] : []),
		"",
		wording.howTo,
		...slots,
	].join("\n");
}
