import { describe, it, expect } from "vitest";
import { createTranslator } from "next-intl";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { describeError } from "./describe-error";

// 不經全域替身的 useTranslations，直接以真實翻譯檔建立翻譯函式
const tEn = createTranslator({ locale: "en", messages: en, namespace: "errors" });

describe("describeError", () => {
	it("有錯誤碼時回傳目前語系的文案", () => {
		const result = describeError(tEn, {
			errorCode: "round.emptyRoster",
			message: "目前名單尚無任何參賽者，請先新增參賽者後再產生本輪對戰。",
		});

		expect(result).toBe(en.errors.round.emptyRoster);
		expect(result).not.toMatch(CJK_PATTERN);
	});

	it("帶參數的錯誤碼以參數渲染且英文單複數正確", () => {
		const singles = describeError(tEn, {
			errorCode: "round.insufficientPlayers",
			errorParams: { format: "singles", required: 2 },
			message: "X",
		});
		const doubles = describeError(tEn, {
			errorCode: "round.insufficientPlayers",
			errorParams: { format: "doubles", required: 4 },
			message: "X",
		});

		expect(singles).toContain("a singles match");
		expect(singles).toContain("at least 2 players");
		expect(doubles).toContain("a doubles match");
		expect(doubles).toContain("at least 4 players");
	});

	it("沒有錯誤碼時回傳 message", () => {
		const message = "雲端資料尚未載入完成，請稍後再試。";

		expect(describeError(tEn, { message })).toBe(message);
	});

	it("翻譯檔查不到錯誤碼時回傳 message", () => {
		const tEmpty = createTranslator({
			locale: "en",
			messages: { errors: {} },
			namespace: "errors",
			onError: () => {},
		});

		expect(describeError(tEmpty, { errorCode: "score.tie", message: "X" })).toBe("X");
	});
});
