// i18n/hardcoded-han-quiz.test.ts
//
// 測驗範圍在允許清單中的最終收窄結果：頁面、元件與 hook 的漢字都已搬進翻譯檔，
// 只剩中文題庫資料模組（每種語系各有自己的資料模組）以逐檔永久項目保留。
import { describe, it, expect } from "vitest";
import { HARDCODED_HAN_ALLOWLIST } from "./hardcoded-han-allowlist";

const QUIZ_DATA_PREFIX = "nextjs-pickball/data/quiz/";

// 與 hardcodedHan.test.ts 的涵蓋判定同一語意：以 / 結尾為目錄前綴，否則整個路徑相等
function covers(allowedPath: string, filePath: string): boolean {
	return allowedPath.endsWith("/") ? filePath.startsWith(allowedPath) : filePath === allowedPath;
}

describe("hardcodedHan 允許清單的測驗項目", () => {
	it("測驗範圍只剩中文題庫一個永久允許項目", () => {
		const mustNotBeCovered = [
			"nextjs-pickball/app/[locale]/quiz/page.tsx",
			"nextjs-pickball/app/[locale]/quiz/QuizClient.tsx",
			"nextjs-pickball/components/quiz/QuestionCard.tsx",
			"nextjs-pickball/hooks/useQuiz.ts",
			"nextjs-pickball/data/quiz/questions.en.ts",
			"nextjs-pickball/data/quiz/question-bank.ts",
		];
		// 失敗時直接列出被誤涵蓋的檔案與涵蓋它的項目路徑
		const wronglyCovered = mustNotBeCovered.flatMap((filePath) =>
			HARDCODED_HAN_ALLOWLIST.filter((item) => covers(item.path, filePath)).map(
				(item) => `${filePath} <- ${item.path}`,
			),
		);
		expect(wronglyCovered).toEqual([]);

		const quizDataItems = HARDCODED_HAN_ALLOWLIST.filter((item) =>
			item.path.startsWith(QUIZ_DATA_PREFIX),
		);
		expect(quizDataItems.map((item) => ({ path: item.path, removeIn: item.removeIn }))).toEqual([
			{ path: "nextjs-pickball/data/quiz/questions.ts", removeIn: null },
		]);

		const pending = HARDCODED_HAN_ALLOWLIST.filter((item) => item.removeIn === "i18n-quiz");
		expect(pending.map((item) => item.path)).toEqual([]);
	});
});
