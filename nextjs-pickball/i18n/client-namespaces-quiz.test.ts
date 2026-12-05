import { describe, it, expect } from "vitest";
import { CLIENT_NAMESPACES } from "./client-namespaces";

describe("CLIENT_NAMESPACES（測驗頁）", () => {
	it("quiz 範圍恰為 quiz namespace", () => {
		// 先確認範圍存在，缺少時失敗訊息才會指向登記表而不是 undefined 的比較
		expect(Object.hasOwn(CLIENT_NAMESPACES, "quiz"), "CLIENT_NAMESPACES 應登記 quiz 範圍").toBe(true);
		const quizScope: readonly string[] = (CLIENT_NAMESPACES as Record<string, readonly string[]>).quiz;
		// 測驗頁不顯示核心錯誤也不需要同步提示，多列會把無關翻譯序列化進頁面
		expect(quizScope).toEqual(["quiz"]);
	});
});
