// LINE 接龍文字的解析，以及解析結果與名單的比對、點名要寫入的變更。解析只靠結構規則（編號、附註、標點）判斷，不比對任何中文關鍵字：
// 關鍵字放在字串常值會被寫死漢字守門擋下，放進正規表示式則是繞過守門，翻譯檔又不能隨介面語系改變解析規則。
// 結構規則對英文接龍同樣有效。本模組只回傳翻譯 key（MessageDescriptor），由元件翻譯。

import type zhTW from "@/messages/zh-TW.json";
import type { MessageDescriptor } from "@/i18n/message-descriptor";
import { MAX_PLAYERS_PER_IMPORT } from "@pickball/core/api/players";
import { restCountOnJoin } from "@pickball/core/matchmaker/rest-baseline";
import type { Gender, Player } from "@pickball/core/matchmaker/types";
import type { AddPlayerInput, UpdatePlayerPatch } from "./roster";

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
// 數字一律接受半形與全形。「數字後接 / : - 或漢字」不算編號，避免把 12/14、19:00、2026年 當成名單項目；
// 所以 `1:`、`1-` 也不支援（與時間、日期無法區分）。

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
const EMOJI = /[\p{Extended_Pictographic}\uFE0F\u200D\u20E3\u{1F3FB}-\u{1F3FF}]/gu;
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
// 以數字區分同名者（小明2、Amy2）：只認緊接在字後、位於最後的一或兩位，多數時間、費用與電話才不會變成名字
const TRAILING_NAME_NUMBER = new RegExp(`([\\p{L}\\p{M}])${DIGIT}{1,2}$`, "u");

function looksLikeName(name: string): boolean {
	const withoutNumber = name.replace(TRAILING_NAME_NUMBER, "$1");
	if (NOT_NAME_PATTERNS.some((pattern) => pattern.test(withoutNumber))) return false;
	if (!HAS_LETTER.test(name)) return false;
	return [...name].length <= MAX_ROLL_CALL_NAME_LENGTH;
}

const REASON_UNNUMBERED: MessageDescriptor<RollCallMessageKey> = { key: "rollCall.reasonUnnumbered" };
const REASON_NOT_NAME: MessageDescriptor<RollCallMessageKey> = {
	key: "rollCall.reasonNotName",
	params: { max: MAX_ROLL_CALL_NAME_LENGTH },
};

// ---- 解析 ----

/**
 * 解析接龍文字。任一行有編號時只取編號行（其餘列為未採用的標題與說明），否則每個非空行都是候選。
 * 姓名依第一次出現的順序回傳，完全相同的名字只留第一次；去重後超過上限時回傳失敗。
 */
export function parseRollCall(text: string): ParseRollCallResult {
	const lines = text
		.split(/\r\n|\r|\n/u)
		.map((raw, index) => ({ line: index + 1, text: raw.trim() }))
		.filter((entry) => entry.text !== "");

	const numbered = lines.map((entry) => ({ entry, numberedBody: stripNumber(entry.text) }));
	const mode = numbered.some((item) => item.numberedBody !== null) ? "numbered" : "lines";

	const names: RollCallName[] = [];
	const indexByName = new Map<string, number>();
	const duplicates: RollCallDuplicate[] = [];
	const ignored: RollCallIgnoredLine[] = [];
	let emptySlots = 0;
	let companionsTotal = 0;

	for (const { entry, numberedBody } of numbered) {
		// 逐行模式整行都是候選；編號模式只有帶編號的行才是
		const body = mode === "lines" ? entry.text : numberedBody;
		if (body === null) {
			ignored.push({ line: entry.line, text: entry.text, reason: REASON_UNNUMBERED });
			continue;
		}

		const { name, companions } = extractName(body);

		if (name === "") {
			// 編號後沒有名字是空號，+N 仍計入合計；逐行模式的空白結果沒有名單項目的意義，照未採用處理
			if (mode === "numbered") {
				emptySlots += 1;
				companionsTotal += companions;
			} else {
				ignored.push({ line: entry.line, text: entry.text, reason: REASON_NOT_NAME });
			}
			continue;
		}

		if (!looksLikeName(name)) {
			ignored.push({ line: entry.line, text: entry.text, reason: REASON_NOT_NAME });
			continue;
		}

		companionsTotal += companions;
		const existing = indexByName.get(name);
		if (existing === undefined) {
			indexByName.set(name, names.length);
			names.push({ name, line: entry.line, companions });
		} else {
			// 同行者只是提示，寧可多算也不要漏掉「後來改成 +1」的情況
			duplicates.push({ name, line: entry.line });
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

// ---- 與名單比對 ----

/** 新名字新增時的預設性別與強度：不替不認識的人選性別；3 是三個快速帶入級距的中位數。 */
export const ROLL_CALL_DEFAULT_GENDER: Gender = "other";
export const ROLL_CALL_DEFAULT_RATING = 3;

export interface RollCallPresent {
	readonly id: string;
	readonly name: string;
	/** 原為暫停出場，點名後要恢復出場。 */
	readonly restoring: boolean;
	readonly companions: number;
}

export interface RollCallAbsent {
	readonly id: string;
	readonly name: string;
}

export interface RollCallNewName {
	readonly name: string;
	readonly companions: number;
	/** 名單上寫法相近者的名字；沒有時為 null。 */
	readonly similarTo: string | null;
	/** 預設是否新增：有寫法相近者時不勾，避免產生重複的人。 */
	readonly selected: boolean;
}

export type RollCallUncertain =
	| { readonly kind: "sameName"; readonly name: string; readonly count: number }
	| { readonly kind: "similar"; readonly name: string; readonly pasted: string };

export interface RollCallPreview {
	readonly present: readonly RollCallPresent[];
	readonly absent: readonly RollCallAbsent[];
	readonly newNames: readonly RollCallNewName[];
	readonly uncertain: readonly RollCallUncertain[];
	readonly companionsTotal: number;
	readonly emptySlots: number;
	readonly duplicates: readonly RollCallDuplicate[];
	readonly ignored: readonly RollCallIgnoredLine[];
}

/**
 * 寬鬆比對鍵：NFKC、不分大小寫、去掉所有空白。
 * 只用來「避免自動動作」（不勾選新名字、不把那位設為暫停），不拿來判定同一人，
 * 所以仍與既有的姓名比對規則（trim 後完全相同）一致。
 */
function looseKey(name: string): string {
	return name.normalize("NFKC").toLowerCase().replace(WHITESPACE_RUN, "");
}

/**
 * 把解析出的姓名與名單比對，分成到場、未到、新名字、需要確認。
 * 寧可少判也不要錯判：同名多人或寫法相近時，判誰到場都可能錯，錯的那位還會被當成「未到」設為暫停，
 * 所以這些人的狀態一律不動，交給使用者確認。
 */
export function previewRollCall(roster: readonly Player[], parsed: ParsedRollCall): RollCallPreview {
	const membersByName = new Map<string, Player[]>();
	for (const player of roster) {
		membersByName.set(player.name, [...(membersByName.get(player.name) ?? []), player]);
	}

	// 先看完所有姓名：「相近」只對沒被任何姓名完全相符的成員成立，所以不能邊走邊判斷
	const matchedIds = new Set<string>();
	for (const { name } of parsed.names) {
		for (const member of membersByName.get(name) ?? []) matchedIds.add(member.id);
	}

	const present: RollCallPresent[] = [];
	const newNames: RollCallNewName[] = [];
	const uncertain: RollCallUncertain[] = [];
	const similarIds = new Set<string>();

	for (const { name, companions } of parsed.names) {
		const exact = membersByName.get(name) ?? [];
		if (exact.length === 1) {
			const [member] = exact;
			present.push({ id: member.id, name: member.name, restoring: !member.isActive, companions });
		} else if (exact.length > 1) {
			uncertain.push({ kind: "sameName", name, count: exact.length });
		} else {
			const key = looseKey(name);
			// 新名字是否相近看整份名單：已被別的姓名完全相符的成員也算，否則同一個人會被重複新增
			const similar = roster.filter((player) => looseKey(player.name) === key);
			// 需要確認與未到只涉及尚未被完全相符的成員；同名多人只列一筆，否則清單會出現相同的項目
			const unsettled = similar.filter((player) => !matchedIds.has(player.id));
			for (const member of unsettled) {
				similarIds.add(member.id);
				const alreadyListed = uncertain.some(
					(item) => item.kind === "similar" && item.name === member.name && item.pasted === name,
				);
				if (!alreadyListed) uncertain.push({ kind: "similar", name: member.name, pasted: name });
			}
			newNames.push({
				name,
				companions,
				similarTo: similar[0]?.name ?? null,
				selected: similar.length === 0,
			});
		}
	}

	// 已暫停且沒列在接龍上的人本來就不出場，點名不改他，所以不列入未到
	const absent: RollCallAbsent[] = roster
		.filter((player) => player.isActive && !matchedIds.has(player.id) && !similarIds.has(player.id))
		.map((player) => ({ id: player.id, name: player.name }));

	return {
		present,
		absent,
		newNames,
		uncertain,
		companionsTotal: parsed.companionsTotal,
		emptySlots: parsed.emptySlots,
		duplicates: parsed.duplicates,
		ignored: parsed.ignored,
	};
}

// ---- 點名要寫入的變更 ----

export interface RollCallOptions {
	/** 是否把未到的出場中參賽者設為暫停。 */
	readonly pauseAbsent: boolean;
	/** 要新增的新名字（預覽中勾選者）。 */
	readonly addNames: readonly string[];
}

export interface RollCallUpdate {
	readonly id: string;
	readonly patch: UpdatePlayerPatch;
}

export interface RollCallChanges {
	/** 依名單順序；呼叫端以 updatePlayer 逐筆套用。 */
	readonly updates: readonly RollCallUpdate[];
	/** 依接龍順序；呼叫端在套用完 updates 之後以 addPlayer 逐筆新增。 */
	readonly additions: readonly AddPlayerInput[];
}

/**
 * 依預覽與使用者的選擇算出要寫入的變更，不改動傳入的名單。
 * 一次點名視為「同時發生」：恢復出場者的休息次數以點名前後都出場的人為基準，
 * 而不是照接龍順序一個個恢復——否則結果會隨名字順序而不同，
 * 而且剛被設為暫停的人還會拉低恢復者的起點。狀態不變的人（含需要確認者）只要原本出場，同樣算在內。
 */
export function rollCallChanges(
	roster: readonly Player[],
	preview: RollCallPreview,
	options: RollCallOptions,
): RollCallChanges {
	const restoringIds = new Set(preview.present.filter((item) => item.restoring).map((item) => item.id));
	const pausedIds = new Set(options.pauseAbsent ? preview.absent.map((item) => item.id) : []);
	const stable = roster.filter((player) => player.isActive && !pausedIds.has(player.id));

	const updates: RollCallUpdate[] = [];
	for (const player of roster) {
		if (restoringIds.has(player.id)) {
			updates.push({
				id: player.id,
				patch: { isActive: true, restCount: restCountOnJoin(stable, player.id, player.restCount) },
			});
		} else if (pausedIds.has(player.id)) {
			updates.push({ id: player.id, patch: { isActive: false } });
		}
	}

	const selected = new Set(options.addNames);
	const additions = preview.newNames
		.filter((item) => selected.has(item.name))
		.map((item) => ({ name: item.name, gender: ROLL_CALL_DEFAULT_GENDER, rating: ROLL_CALL_DEFAULT_RATING }));

	return { updates, additions };
}

/** 名單 store 中點名會用到的兩個操作。 */
export interface RollCallTarget {
	readonly updatePlayer: (id: string, patch: UpdatePlayerPatch) => void;
	readonly addPlayer: (input: AddPlayerInput) => void;
}

/**
 * 把點名的變更套用到名單。先套用全部狀態變更再新增：新名字的休息次數取新增當下出場中者的最小值，
 * 要等恢復出場與暫停都落定後算，才與預覽時的基準一致。
 * 呼叫端須在同一個事件處理內呼叫：本機只寫入一次，雲端每筆各走一個佇列。
 */
export function applyRollCallChanges({ updates, additions }: RollCallChanges, target: RollCallTarget): void {
	for (const { id, patch } of updates) target.updatePlayer(id, patch);
	for (const input of additions) target.addPlayer(input);
}
