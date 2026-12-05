import { describe, it, expect } from "vitest";
import { TRANSFER_MESSAGES } from "@pickball/core/matchmaker/transfer-types";
import { parseRosterCsv } from "./roster-csv";

describe("parseRosterCsv 的雙語標題", () => {
	it("英文標題與中英混用的標題皆可解析且忽略大小寫與前後空白", () => {
		const english = parseRosterCsv("Name,Gender,Rating\nAmy,F,4.5");
		expect(english).toEqual({
			ok: true,
			rows: [{ name: "Amy", gender: "female", rating: 4.5 }],
			errors: [],
		});

		const mixed = parseRosterCsv(
			" name ,性別,RATING,Color start,顏色終點\nBob,男,3,#112233,#445566",
		);
		expect(mixed).toEqual({
			ok: true,
			rows: [
				{
					name: "Bob",
					gender: "male",
					rating: 3,
					colorFrom: "#112233",
					colorTo: "#445566",
				},
			],
			errors: [],
		});
	});

	it("逐列錯誤原因為翻譯 key，缺少必填欄時帶錯誤碼與語言中立的欄位清單", () => {
		const badGender = parseRosterCsv("Name,Gender,Rating\nAmy,cat,4");
		expect(badGender.ok).toBe(true);
		if (!badGender.ok) {
			throw new Error("unreachable");
		}
		expect(badGender.errors).toEqual([
			{ row: 2, column: "Gender", reason: { key: "rosterCsv.reasonGender" } },
		]);

		const badRating = parseRosterCsv("Name,Gender,Rating\nAmy,F,9");
		expect(badRating.ok).toBe(true);
		if (!badRating.ok) {
			throw new Error("unreachable");
		}
		expect(badRating.errors).toEqual([
			{
				row: 2,
				column: "Rating",
				reason: { key: "rosterCsv.reasonRatingRange", params: { min: "1.00", max: "8.00" } },
			},
		]);

		// 兩個顏色欄各自的原因 key 不可對調。
		const badColors = parseRosterCsv(
			"Name,Gender,Rating,Color start,Color end\nAmy,F,4,red,#112233\nBob,M,4,#112233,blue",
		);
		expect(badColors.ok).toBe(true);
		if (!badColors.ok) {
			throw new Error("unreachable");
		}
		expect(badColors.errors).toEqual([
			{ row: 2, column: "Color start", reason: { key: "rosterCsv.reasonColorFrom" } },
			{ row: 3, column: "Color end", reason: { key: "rosterCsv.reasonColorTo" } },
		]);

		const missing = parseRosterCsv("Name,Gender\nAmy,F");
		expect(missing).toEqual({
			ok: false,
			message: TRANSFER_MESSAGES.missingRosterCsvHeaders(["強度分數"]),
			errorCode: "transfer.missingRosterCsvHeaders",
			missingFields: ["rating"],
		});
	});

	it("英文標題且名稱空白的列，逐列錯誤的欄位為檔案中的英文標題並帶名稱原因 key", () => {
		const blankName = parseRosterCsv("Name,Gender,Rating\n  ,F,4");
		expect(blankName.ok).toBe(true);
		if (!blankName.ok) {
			throw new Error("unreachable");
		}
		expect(blankName.errors).toEqual([
			{ row: 2, column: "Name", reason: { key: "rosterCsv.reasonName" } },
		]);
	});
});
