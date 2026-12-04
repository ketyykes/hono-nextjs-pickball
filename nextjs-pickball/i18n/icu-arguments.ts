// 自寫的 ICU 參數名稱抽取：next-intl 底層的 ICU 解析器是遞移相依，不能直接匯入，
// 為了翻譯檔一致性測試而新增相依又不划算，所以以遞迴下降處理需要的子集。

const SELECTING_TYPES = new Set(["plural", "select", "selectordinal"]);

interface ParseState {
	source: string;
	index: number;
	names: Set<string>;
}

function skipWhitespace(state: ParseState): void {
	while (state.index < state.source.length && /\s/.test(state.source[state.index])) {
		state.index += 1;
	}
}

/** 單引號規則：'' 是字面單引號；' 後接大括號（plural 內含 #）才開始跳脫區段，否則就是一般字元。 */
function skipApostrophe(state: ParseState, inPlural: boolean): void {
	const next = state.source[state.index + 1];
	if (next === "'") {
		state.index += 2;
		return;
	}
	const startsQuote = next === "{" || next === "}" || (inPlural && next === "#");
	if (!startsQuote) {
		state.index += 1;
		return;
	}
	state.index += 2;
	while (state.index < state.source.length) {
		if (state.source[state.index] === "'") {
			if (state.source[state.index + 1] === "'") {
				state.index += 2;
				continue;
			}
			state.index += 1;
			return;
		}
		state.index += 1;
	}
}

/** 讀取到遇到任一 stop 字元為止（不含），回傳去除前後空白的文字。 */
function readUntil(state: ParseState, stops: string): string {
	const start = state.index;
	while (state.index < state.source.length && !stops.includes(state.source[state.index])) {
		state.index += 1;
	}
	return state.source.slice(start, state.index).trim();
}

/** 略過 number／date／time 的樣式區段，直到對應的右大括號（不消耗它）。 */
function skipStyle(state: ParseState): void {
	let depth = 0;
	while (state.index < state.source.length) {
		const char = state.source[state.index];
		if (char === "'") {
			skipApostrophe(state, false);
			continue;
		}
		if (char === "{") {
			depth += 1;
		} else if (char === "}") {
			if (depth === 0) {
				return;
			}
			depth -= 1;
		}
		state.index += 1;
	}
}

/** 解析 plural／select 的各個分支，結束時停在最外層右大括號（不消耗它）。 */
function parseOptions(state: ParseState, inPlural: boolean): void {
	while (state.index < state.source.length) {
		skipWhitespace(state);
		if (state.source[state.index] === "}") {
			return;
		}
		const selector = readUntil(state, " \t\r\n{}");
		skipWhitespace(state);
		// plural 的 offset:N 後面還會接真正的 selector
		if (selector.startsWith("offset:")) {
			continue;
		}
		if (state.source[state.index] !== "{") {
			return;
		}
		state.index += 1;
		parseMessage(state, inPlural);
		if (state.source[state.index] === "}") {
			state.index += 1;
		}
	}
}

/** 解析 { 之後的參數本體，結束時已消耗對應的右大括號。 */
function parseArgument(state: ParseState): void {
	const name = readUntil(state, ",}");
	if (name !== "") {
		state.names.add(name);
	}
	if (state.source[state.index] === ",") {
		state.index += 1;
		const type = readUntil(state, ",}");
		if (state.source[state.index] === ",") {
			state.index += 1;
			if (SELECTING_TYPES.has(type)) {
				parseOptions(state, type !== "select");
			} else {
				skipStyle(state);
			}
		}
	}
	if (state.source[state.index] === "}") {
		state.index += 1;
	}
}

/** 解析訊息本文，遇到未配對的右大括號（子訊息結尾）時停下且不消耗它。 */
function parseMessage(state: ParseState, inPlural: boolean): void {
	while (state.index < state.source.length) {
		const char = state.source[state.index];
		if (char === "'") {
			skipApostrophe(state, inPlural);
		} else if (char === "{") {
			state.index += 1;
			parseArgument(state);
		} else if (char === "}") {
			return;
		} else {
			state.index += 1;
		}
	}
}

/** 取出 ICU 訊息使用的參數名稱；plural／select 子訊息內的參數也會取出，# 與跳脫的大括號不算。 */
export function icuArgumentNames(message: string): Set<string> {
	const state: ParseState = { source: message, index: 0, names: new Set() };
	while (state.index < state.source.length) {
		parseMessage(state, false);
		// 頂層出現多餘的右大括號時當一般字元略過
		if (state.source[state.index] === "}") {
			state.index += 1;
		}
	}
	return state.names;
}
