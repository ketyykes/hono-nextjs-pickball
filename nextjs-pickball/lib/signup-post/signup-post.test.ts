import { describe, expect, it } from "vitest";
import { parseRollCall } from "@/lib/matchmaker/roll-call";
import { buildSignupPost, EMPTY_SIGNUP_POST, type SignupPostWording } from "./signup-post";

const WORDING: SignupPostWording = {
	defaultTitle: "匹克球開團",
	title: (title) => `【${title}】`,
	line: (name, value) => `${name}：${value}`,
	date: (date) => `<${date}>`,
	time: (start, end) => `<${start}|${end}>`,
	capacity: (count) => `上限 ${count} 人`,
	howTo: "請接龍：",
	cheatsheet: "規則：https://example.com/cheatsheet",
};
const FILLED = {
	...EMPTY_SIGNUP_POST,
	title: "3 號場週六團",
	date: "2026-12-26",
	startTime: "19:00",
	endTime: "22:00",
	place: "3 號場\n2 樓",
	fee: "150 元",
	level: "4 級以上",
	note: "1. 自備球拍\r\n2. 準時",
	host: "王小明",
	capacity: 4,
};

describe("開團接龍文", () => {
	it("依序輸出有填的項目，名單固定在最後", () => {
		expect(buildSignupPost(FILLED, WORDING).split("\n")).toEqual([
			"【3 號場週六團】",
			"date：<2026-12-26>",
			"time：<19:00|22:00>",
			"place：3 號場 2 樓",
			"fee：150 元",
			"level：4 級以上",
			"note：1. 自備球拍 2. 準時",
			"上限 4 人",
			"規則：https://example.com/cheatsheet",
			"",
			"請接龍：",
			"1. 王小明",
			"2.",
			"3.",
			"4.",
		]);
	});

	it("沒填的項目不輸出，標題用預設值", () => {
		const post = buildSignupPost(
			{ ...EMPTY_SIGNUP_POST, title: "  ", place: " \n ", capacity: 4, includeCheatsheet: false },
			WORDING,
		);
		expect(post).toBe("【匹克球開團】\n上限 4 人\n\n請接龍：\n1.\n2.\n3.\n4.");
		// 只填其中一個時間也要輸出，不可默默丟掉
		expect(buildSignupPost({ ...EMPTY_SIGNUP_POST, endTime: "22:00" }, WORDING)).toContain("time：<|22:00>");
	});

	it("接龍後貼回點名只會取出名單上的人", () => {
		const post = buildSignupPost(FILLED, WORDING);
		const empty = parseRollCall(post);
		expect(empty).toMatchObject({ ok: true, mode: "numbered", emptySlots: 3 });
		expect(empty.ok && empty.names.map(({ name }) => name)).toEqual(["王小明"]);

		const filled = parseRollCall(post.replace("\n2.", "\n2. Amy（晚到）").replace("\n3.", "\n3.阿華 +1"));
		expect(filled.ok && filled.names.map(({ name, companions }) => [name, companions])).toEqual([
			["王小明", 0],
			["Amy", 0],
			["阿華", 1],
		]);
	});
});
