// LINE 接龍文字的解析。只靠結構規則（編號、附註、標點）判斷，不比對任何中文關鍵字：
// 關鍵字放在字串常值會被寫死漢字守門擋下，放進正規表示式則是繞過守門，翻譯檔又不能隨介面語系改變解析規則。
// 結構規則對英文接龍同樣有效。本模組只回傳翻譯 key（MessageDescriptor），由元件翻譯。

import type zhTW from "@/messages/zh-TW.json";
import type { MessageDescriptor } from "@/i18n/message-descriptor";
import { MAX_PLAYERS_PER_IMPORT } from "@pickball/core/api/players";

/** 解析結果可能帶出的翻譯 key，相對於 `useTranslations("players")`；Extract 讓翻譯檔缺 key 時在編譯期就報錯。 */
export type RollCallMessageKey = `rollCall.${Extract<
	keyof (typeof zhTW)["players"]["rollCall"],
	"reasonUnnumbered" | "reasonNotName" | "tooManyNames"
>}`;

/** 姓名長度上限（以 code point 計）；超過的多半是說明文字而不是名字。 */
export const MAX_ROLL_CALL_NAME_LENGTH = 20;

/** 取出的一個姓名：行號從 1 起算（空行也佔行號），companions 為該名字後面的 +N。 */
export interface RollCallName {
	readonly name: string;
	readonly line: number;
	readonly companions: number;
}

/** 重複出現的名字：只記姓名與行號，同行者已加到第一次出現的那筆。 */
export interface RollCallDuplicate {
	readonly name: string;
	readonly line: number;
}

/** 未採用的行：text 為去除頭尾空白後的原文，reason 由元件翻譯。 */
export interface RollCallIgnoredLine {
	readonly line: number;
	readonly text: string;
	readonly reason: MessageDescriptor<RollCallMessageKey>;
}

export interface ParsedRollCall {
	readonly ok: true;
	/** numbered：任一行有編號，只取編號行；lines：沒有任何編號，逐行取。 */
	readonly mode: "numbered" | "lines";
	readonly names: readonly RollCallName[];
	readonly duplicates: readonly RollCallDuplicate[];
	/** 編號後沒有名字的格子數（只在編號模式出現）。 */
	readonly emptySlots: number;
	readonly ignored: readonly RollCallIgnoredLine[];
	/** 全份的未具名同行者合計（含重複行與空號上的 +N）。 */
	readonly companionsTotal: number;
}

export type ParseRollCallResult =
	| ParsedRollCall
	| { readonly ok: false; readonly reason: MessageDescriptor<RollCallMessageKey> };

// ---- 編號 ----
// 數字一律接受半形與全形。「數字後接 / : - 或漢字」不算編號，避免把 12/14、19:00、2026年 當成名單項目。

const DIGIT = "[0-9\\uFF10-\\uFF19]";

/** 依序嘗試的編號格式；每個 regex 的比對結果即編號本身，其後的文字才是姓名。 */
const NUMBER_PREFIXES: readonly RegExp[] = [
	// keycap（1️⃣、1️⃣2️⃣）與 🔟
	new RegExp(`^(?:[0-9]\\uFE0F?\\u20E3)+`, "u"),
	/^\u{1F51F}/u,
	// 圈號 ①～⑳
	/^[①-⑳]/u,
	// 括號包住的數字
	new RegExp(`^[(\\uFF08]\\s*${DIGIT}+\\s*[)\\uFF09]`, "u"),
	// 數字後接句點、頓號、右括號
	new RegExp(`^${DIGIT}+\\s*[.\\uFF0E\\u3002\\u3001)\\uFF09]`, "u"),
	// 數字後接空白
	new RegExp(`^${DIGIT}+\\s+`, "u"),
	// 整行只有數字
	new RegExp(`^${DIGIT}+$`, "u"),
];

/** 回傳編號之後的文字；這一行沒有編號時回傳 null。 */
function stripNumber(line: string): string | null {
	for (const prefix of NUMBER_PREFIXES) {
		const match = prefix.exec(line);
		if (match) return line.slice(match[0].length);
	}
	return null;
}

// ---- 姓名抽取 ----

const LEADING_BULLET = /^[-*•・‧·]\s*/u;
const PLUS_COUNT = new RegExp(`[+\\uFF0B]\\s*(${DIGIT}+)`, "gu");
const STRAY_PLUS = /[+＋]/gu;
// 右括號可省略：未閉合的左括號從該處一路移除到行尾
const PAREN_NOTE = /[(（][^)）]*[)）]?/gu;
const BRACKET_NOTE = /[[【][^\]】]*[\]】]?/gu;
const MENTION = /[@＠]\S+/gu;
const EMOJI = /[\p{Extended_Pictographic}️‍⃣\u{1F3FB}-\u{1F3FF}]/gu;
const WHITESPACE_RUN = /\s+/gu;
const HAN = /\p{Script=Han}/u;

/** 全形數字轉半形後轉成整數。 */
function digitsToNumber(digits: string): number {
	return Number(digits.normalize("NFKC"));
}

interface ExtractedName {
	readonly name: string;
	readonly companions: number;
}

/**
 * 從編號之後的文字（或逐行模式的整行）取出姓名與同行者數。
 * 順序固定：項目符號、+N、括號附註、提及、表情符號、空白、截斷。+N 必須早於括號，
 * 否則「Amy(+1)」的 +1 會隨括號一起被丟掉。
 */
function extractName(raw: string): ExtractedName {
	let companions = 0;
	let text = raw.replace(LEADING_BULLET, "");

	text = text.replace(PLUS_COUNT, (_match, digits: string) => {
		companions += digitsToNumber(digits);
		return " ";
	});
	text = text.replace(STRAY_PLUS, " ");

	text = text.replace(PAREN_NOTE, " ").replace(BRACKET_NOTE, " ");

	// 只有提及（「@Bob」）時以提及當名字；有其他文字時提及只是通知對象，丟掉
	const mentions = text.match(MENTION) ?? [];
	text = text.replace(MENTION, " ");
	if (text.trim() === "" && mentions.length === 1) {
		text = mentions[0].slice(1);
	}

	text = text.replace(EMOJI, "").replace(WHITESPACE_RUN, " ").trim();

	return { name: truncateAtFirstSpace(text), companions };
}

/**
 * 「王小明 晚到」這類名字後面接說明的寫法，只留第一個空白前的片段。
 * 限定「含漢字且至少 2 個字」才截：英文姓名（Amy Chen）與「王 小明」這種姓名中間加空白的寫法不能被截掉。
 * 已知取捨：複姓加空白（歐陽 娜娜）會被截成「歐陽」，結果會在預覽看到。
 */
function truncateAtFirstSpace(name: string): string {
	const spaceIndex = name.indexOf(" ");
	if (spaceIndex === -1) return name;
	const head = name.slice(0, spaceIndex);
	return HAN.test(head) && [...head].length >= 2 ? head : name;
}

// ---- 不是名字 ----

const NOT_NAME_PATTERNS: readonly RegExp[] = [
	new RegExp(DIGIT, "u"),
	/[:：]/u,
	/[，。！？；,!?;]/u,
	/^[#＃]/u,
];
const HAS_LETTER = /\p{L}/u;

function looksLikeName(name: string): boolean {
	if (NOT_NAME_PATTERNS.some((pattern) => pattern.test(name))) return false;
	if (!HAS_LETTER.test(name)) return false;
	return [...name].length <= MAX_ROLL_CALL_NAME_LENGTH;
}

const REASON_UNNUMBERED: MessageDescriptor<RollCallMessageKey> = { key: "rollCall.reasonUnnumbered" };
const REASON_NOT_NAME: MessageDescriptor<RollCallMessageKey> = {
	key: "rollCall.reasonNotName",
	params: { max: MAX_ROLL_CALL_NAME_LENGTH },
};

// ---- 解析 ----

interface Candidate {
	readonly line: number;
	/** 去除頭尾空白後的原文，未採用時原樣回報。 */
	readonly text: string;
	/** 編號之後的文字；逐行模式為整行。 */
	readonly body: string;
}

/**
 * 解析接龍文字。任一行有編號時只取編號行（其餘列為未採用的標題與說明），否則每個非空行都是候選。
 * 姓名依第一次出現的順序回傳，完全相同的名字只留第一次；去重後超過上限時回傳失敗。
 */
export function parseRollCall(text: string): ParseRollCallResult {
	const lines = text
		.split(/\r\n|\r|\n/u)
		.map((raw, index) => ({ line: index + 1, text: raw.trim() }))
		.filter((entry) => entry.text !== "");

	const numbered = lines.map((entry) => ({ entry, body: stripNumber(entry.text) }));
	const mode = numbered.some((item) => item.body !== null) ? "numbered" : "lines";

	const names: RollCallName[] = [];
	const indexByName = new Map<string, number>();
	const duplicates: RollCallDuplicate[] = [];
	const ignored: RollCallIgnoredLine[] = [];
	let emptySlots = 0;
	let companionsTotal = 0;

	for (const { entry, body } of numbered) {
		const candidate: Candidate | null =
			mode === "lines"
				? { line: entry.line, text: entry.text, body: entry.text }
				: body === null
					? null
					: { line: entry.line, text: entry.text, body };

		if (candidate === null) {
			ignored.push({ line: entry.line, text: entry.text, reason: REASON_UNNUMBERED });
			continue;
		}

		const { name, companions } = extractName(candidate.body);

		if (name === "") {
			// 編號模式的空號仍把 +N 算進合計；逐行模式的空行內容不是名單項目，整行不採用
			if (mode === "numbered") {
				emptySlots += 1;
				companionsTotal += companions;
			} else {
				ignored.push({ line: candidate.line, text: candidate.text, reason: REASON_NOT_NAME });
			}
			continue;
		}

		if (!looksLikeName(name)) {
			ignored.push({ line: candidate.line, text: candidate.text, reason: REASON_NOT_NAME });
			continue;
		}

		companionsTotal += companions;
		const existing = indexByName.get(name);
		if (existing === undefined) {
			indexByName.set(name, names.length);
			names.push({ name, line: candidate.line, companions });
		} else {
			// 同行者只是提示，寧可多算也不要漏掉「後來改成 +1」的情況
			duplicates.push({ name, line: candidate.line });
			const first = names[existing];
			names[existing] = { ...first, companions: first.companions + companions };
		}
	}

	if (names.length > MAX_PLAYERS_PER_IMPORT) {
		return {
			ok: false,
			reason: { key: "rollCall.tooManyNames", params: { max: MAX_PLAYERS_PER_IMPORT } },
		};
	}

	return { ok: true, mode, names, duplicates, emptySlots, ignored, companionsTotal };
}
