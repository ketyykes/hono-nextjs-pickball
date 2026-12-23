import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import { MAX_ROLL_CALL_NAME_LENGTH, parseRollCall } from "./roll-call";
import type { RollCallIgnoredLine, RollCallName } from "./roll-call";

// 樣本皆為自擬，不放真實群組內容。

/** 解析成功的結果；失敗時丟錯，讓斷言直接以成功分支的欄位撰寫。 */
function parseOk(text: string) {
	const result = parseRollCall(text);
	if (!result.ok) {
		throw new Error(`預期解析成功，實際失敗：${JSON.stringify(result.reason)}`);
	}
	return result;
}

/** 產生 count 個互不相同、只含英文字母的姓名（AA、AB…），組成編號接龍。 */
function numberedList(count: number): string {
	return Array.from({ length: count }, (_, index) => {
		const name = String.fromCharCode(65 + Math.floor(index / 26), 65 + (index % 26));
		return `${index + 1}. ${name}`;
	}).join("\n");
}

describe("parseRollCall", () => {
	it("樣本 S1：LINE 接龍取出編號姓名，略過標題、說明、例句與空號", () => {
		const text = [
			"#接龍 週六匹克球",
			"12/14（六）19:00-21:00",
			"地點：大安運動中心",
			"例：王小明",
			"",
			"1. 王小明",
			"2. 李大華",
			"3. Amy",
			"4.",
			"5. ",
		].join("\n");

		const result = parseOk(text);

		expect(result.mode).toBe("numbered");
		expect(result.names).toEqual([
			{ name: "王小明", line: 6, companions: 0 },
			{ name: "李大華", line: 7, companions: 0 },
			{ name: "Amy", line: 8, companions: 0 },
		]);
		expect(result.emptySlots).toBe(2);
		expect(result.ignored.map((item: RollCallIgnoredLine) => [item.line, item.reason])).toEqual([
			[1, { key: "rollCall.reasonUnnumbered" }],
			[2, { key: "rollCall.reasonUnnumbered" }],
			[3, { key: "rollCall.reasonUnnumbered" }],
			[4, { key: "rollCall.reasonUnnumbered" }],
		]);
		expect(result.ignored[0].text).toBe("#接龍 週六匹克球");
		expect(result.companionsTotal).toBe(0);
		expect(result.duplicates).toEqual([]);
	});

	it("樣本 S2：辨識半形全形數字、頓號、括號、數字後空白、圈號與 keycap 編號", () => {
		const text = [
			"1、陳一",
			"2)林二",
			"(3) 張三",
			"（４）黃四",
			"５．吳五",
			"6 劉六",
			"7️⃣蔡七",
			"⑧ 楊八",
			"9.許九",
			"\u{1F51F} 鄭十",
			"11。孫大",
		].join("\n");

		const result = parseOk(text);

		expect(result.names.map((item: RollCallName) => item.name)).toEqual([
			"陳一",
			"林二",
			"張三",
			"黃四",
			"吳五",
			"劉六",
			"蔡七",
			"楊八",
			"許九",
			"鄭十",
			"孫大",
		]);
		expect(result.ignored).toEqual([]);
		expect(result.emptySlots).toBe(0);
	});

	it("樣本 S3：剝除括號附註、@ 提及與表情符號，+N 記為未具名的同行者", () => {
		const text = [
			"1. 王小明+1",
			"2. 李大華 ＋2",
			"3. Amy(晚到)",
			"4. 陳一（19:30到）",
			"5. 林二 @小林",
			"6. 張三🎾🔥",
			"7. @Bob",
			"8. 黃四 晚到",
			"9. +1",
		].join("\n");

		const result = parseOk(text);

		expect(result.names).toEqual([
			{ name: "王小明", line: 1, companions: 1 },
			{ name: "李大華", line: 2, companions: 2 },
			{ name: "Amy", line: 3, companions: 0 },
			{ name: "陳一", line: 4, companions: 0 },
			{ name: "林二", line: 5, companions: 0 },
			{ name: "張三", line: 6, companions: 0 },
			{ name: "Bob", line: 7, companions: 0 },
			{ name: "黃四", line: 8, companions: 0 },
		]);
		expect(result.emptySlots).toBe(1);
		expect(result.companionsTotal).toBe(4);
		expect(result.ignored).toEqual([]);
		for (const item of result.names) {
			expect(item.name).not.toMatch(/[+＋()（）@＠]|\p{Extended_Pictographic}/u);
		}
	});

	it("樣本 S4：英文姓名保留空白，含漢字的姓名依第一個空白截斷規則處理", () => {
		const text = ["1. Amy Chen", "2. bob", "3. Carol Lee (late)", "4. 王 小明", "5. 歐陽 娜娜"].join("\n");

		const result = parseOk(text);

		expect(result.names.map((item: RollCallName) => item.name)).toEqual(["Amy Chen", "bob", "Carol Lee", "王 小明", "歐陽"]);
	});

	it("樣本 S5：沒有編號行時逐行解析並略過不像姓名的行", () => {
		const text = ["週六打球名單", "王小明", "李大華", "", "- Amy", "費用：150", "@Bob"].join("\n");

		const result = parseOk(text);

		expect(result.mode).toBe("lines");
		expect(result.names.map((item: RollCallName) => item.name)).toEqual(["週六打球名單", "王小明", "李大華", "Amy", "Bob"]);
		expect(result.ignored.map((item: RollCallIgnoredLine) => [item.line, item.reason])).toEqual([
			[6, { key: "rollCall.reasonNotName", params: { max: MAX_ROLL_CALL_NAME_LENGTH } }],
		]);
	});

	it("樣本 S6：重複的名字只保留第一次，重複行的同行者仍計入", () => {
		const text = ["1. 王小明", "2. 李大華", "3. 王小明", "4. 王小明 +1"].join("\n");

		const result = parseOk(text);

		expect(result.names).toEqual([
			{ name: "王小明", line: 1, companions: 1 },
			{ name: "李大華", line: 2, companions: 0 },
		]);
		expect(result.duplicates).toEqual([
			{ name: "王小明", line: 3 },
			{ name: "王小明", line: 4 },
		]);
		expect(result.companionsTotal).toBe(1);
	});

	it("樣本 S7：不像姓名的編號行列為未採用，只有表情符號的編號行為空號", () => {
		const text = [
			"1. 王小明",
			"2. 19:00 前到場",
			"3. 請準時！",
			"4. 🎾🎾",
			"5. 這是一段很長很長很長很長很長很長的說明文字",
			"6. #補位",
			"7. ~~~",
		].join("\n");

		const result = parseOk(text);

		const notName = { key: "rollCall.reasonNotName", params: { max: 20 } };
		expect(MAX_ROLL_CALL_NAME_LENGTH).toBe(20);
		expect(result.names.map((item: RollCallName) => item.name)).toEqual(["王小明"]);
		expect(result.ignored.map((item: RollCallIgnoredLine) => [item.line, item.reason])).toEqual([
			[2, notName],
			[3, notName],
			[5, notName],
			[6, notName],
			[7, notName],
		]);
		expect(result.emptySlots).toBe(1);
	});

	it("名字最後緊接的一或兩位數字視為姓名，其他含數字的行仍略過", () => {
		const result = parseOk(
			[
				"1. Amy2",
				"2. 小明02",
				"3. 小華２",
				"4. Bob3 +1",
				"5. Amy Chen2",
				"6. 7號",
				"7. 小明2號",
				"8. 費用200",
				"9. 時間7-9",
				"10. Amy 3.5",
				"11. 0912345678",
				"12. Amy 2",
				"13. 小強2（晚到）",
				"14. 小美3 晚到",
				"15. @Bob2",
			].join("\n"),
		);

		expect(result.names.map(({ name, companions }) => [name, companions])).toEqual([
			["Amy2", 0],
			["小明02", 0],
			["小華２", 0],
			["Bob3", 1],
			["Amy Chen2", 0],
			["小強2", 0],
			["小美3", 0],
			["Bob2", 0],
		]);
		expect(result.ignored.map((item) => item.line)).toEqual([6, 7, 8, 9, 10, 11, 12]);
		expect(new Set(result.ignored.map((item) => item.reason.key))).toEqual(new Set(["rollCall.reasonNotName"]));

		// 分解形式的 é 以組合符號結尾
		expect(parseOk("1. Jose\u03012").names).toHaveLength(1);

		const lines = parseOk("Amy2\n費用200");
		expect(lines.mode).toBe("lines");
		expect(lines.names.map((item) => item.name)).toEqual(["Amy2"]);
	});

	it("樣本 S8：全形空白、行尾空白與 CRLF 不影響解析", () => {
		const text = "1.　王小明　\r\n2. 李大華  \r\n\r\n";

		const result = parseOk(text);

		expect(result.names).toEqual([
			{ name: "王小明", line: 1, companions: 0 },
			{ name: "李大華", line: 2, companions: 0 },
		]);
		expect(result.ignored).toEqual([]);
	});

	it("樣本 S9：英文接龍以同一套規則解析", () => {
		const text = ["Saturday pickleball sign-up", "Time: 7-9 pm", "1. Amy", "2. Bob +1", "3."].join("\n");

		const result = parseOk(text);

		expect(result.names).toEqual([
			{ name: "Amy", line: 3, companions: 0 },
			{ name: "Bob", line: 4, companions: 1 },
		]);
		expect(result.emptySlots).toBe(1);
		expect(result.ignored.map((item: RollCallIgnoredLine) => [item.line, item.reason])).toEqual([
			[1, { key: "rollCall.reasonUnnumbered" }],
			[2, { key: "rollCall.reasonUnnumbered" }],
		]);
	});

	it("樣本 S10：姓名恰為 500 個時照常解析，501 個時回傳超過上限", () => {
		const atLimit = parseOk(numberedList(500));
		expect(atLimit.names).toHaveLength(500);

		const overLimit = parseRollCall(numberedList(501));
		expect(overLimit).toEqual({
			ok: false,
			reason: { key: "rollCall.tooManyNames", params: { max: 500 } },
		});
	});

	it("樣本 S11：空白或只有標題的文字沒有任何姓名", () => {
		for (const text of ["", "   \n\n"]) {
			const result = parseOk(text);
			expect(result.names).toEqual([]);
			expect(result.ignored).toEqual([]);
		}

		const titleOnly = parseOk("#接龍\n地點：大安");
		expect(titleOnly.names).toEqual([]);
		expect(titleOnly.ignored.map((item: RollCallIgnoredLine) => [item.line, item.reason.key])).toEqual([
			[1, "rollCall.reasonNotName"],
			[2, "rollCall.reasonNotName"],
		]);
	});

	it("解析結果的翻譯 key 在兩個翻譯檔的 players namespace 皆存在", () => {
		const s1 = parseOk("標題\n1. 王小明");
		const s7 = parseOk("1. 王小明\n2. 19:00 前到場");
		const s10 = parseRollCall(numberedList(501));
		expect(s10.ok).toBe(false);

		const keys = new Set<string>();
		for (const item of [...s1.ignored, ...s7.ignored]) keys.add(item.reason.key);
		if (!s10.ok) keys.add(s10.reason.key);

		expect([...keys].sort()).toEqual(["rollCall.reasonNotName", "rollCall.reasonUnnumbered", "rollCall.tooManyNames"]);
		for (const key of keys) {
			for (const [locale, messages] of [
				["zh-TW", zhTW.players],
				["en", en.players],
			] as const) {
				const value = key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], messages);
				expect(typeof value, `${locale} 缺 players.${key}`).toBe("string");
			}
		}
	});
});
