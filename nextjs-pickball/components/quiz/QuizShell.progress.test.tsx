import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QuizShell } from "./QuizShell";
import type { Question } from "@/data/quiz/questions";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { setTestLocale } from "@/tests/i18n-mock";

// 測試題庫在檔內產生，不依賴任一語系的題庫內容；12 題多於一輪的 10 題，才能驗到「本輪題數」而非題庫大小。
const BANK: readonly Question[] = Array.from({ length: 12 }, (_, i): Question => ({
	id: `fixture-${i + 1}`,
	type: "multiple-choice",
	guideAnchor: "court",
	text: `fixture question ${i + 1}`,
	options: [`q${i + 1} option a`, `q${i + 1} option b`, `q${i + 1} option c`, `q${i + 1} option d`],
	correctIndex: i % 4,
	explanation: `fixture explanation ${i + 1}`,
}));

/** 讀出進度條的數值與內層長條寬度，兩者必須一起比對才能確認來自同一個計算。 */
function readProgress(name: string): { now: string | null; width: string } {
	const progressBar = screen.getByRole("progressbar", { name });
	const fill = progressBar.firstElementChild;
	if (!(fill instanceof HTMLElement)) throw new Error("進度條內找不到長條元素");
	return { now: progressBar.getAttribute("aria-valuenow"), width: fill.style.width };
}

describe("QuizShell 進度條語意", () => {
	it("進度條提供名稱與已作答題數", () => {
		render(<QuizShell questionBank={BANK} />);
		const name = zh.quiz.progressBarLabel;

		const progressBar = screen.getByRole("progressbar", { name });
		expect(progressBar.getAttribute("aria-valuemin")).toBe("0");
		expect(progressBar.getAttribute("aria-valuemax")).toBe("10");
		expect(readProgress(name)).toEqual({ now: "0", width: "0%" });

		fireEvent.click(screen.getAllByRole("button")[0]);
		expect(readProgress(name)).toEqual({ now: "1", width: "10%" });

		fireEvent.click(screen.getByRole("button", { name: zh.quiz.nextQuestion }));
		expect(readProgress(name)).toEqual({ now: "1", width: "10%" });
	});

	it("英文語系下進度條名稱為英文", () => {
		setTestLocale("en");
		render(<QuizShell questionBank={BANK} />);

		// 先取得元素再比名稱：翻譯 key 不存在時 name 為 undefined，getByRole 會略過名稱比對。
		expect(screen.getByRole("progressbar").getAttribute("aria-label")).toBe(en.quiz.progressBarLabel);
		expect(en.quiz.progressBarLabel).toBe("Quiz progress");
	});
});
