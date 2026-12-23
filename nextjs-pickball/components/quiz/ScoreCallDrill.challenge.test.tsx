import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { createSeededRandom } from "@/tests/helpers/seeded-random";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { ScoreCallDrill } from "./ScoreCallDrill";

const zh = zhMessages.quiz;
const PAGE = "/quiz/score-call";
const BEST_KEY = "quiz:score-call:best:v1";
// 種子 72 前三題計分題的正解，寫死才守得住「連結上線後題目不變」
const ANSWERS = ["3-1", "3-3", "5-2-1"];

function openPage(hash: string) {
	window.history.replaceState(null, "", PAGE + hash);
	return render(<ScoreCallDrill random={createSeededRandom(2)} />);
}

/** 停留在頁面時改開另一個連結 */
function changeHash(hash: string) {
	window.history.replaceState(null, "", PAGE + hash);
	act(() => void window.dispatchEvent(new HashChangeEvent("hashchange")));
}

function click(name: string) {
	fireEvent.click(screen.getByRole("button", { name }));
}

function heading() {
	return screen.getByRole("heading", { level: 2 });
}

/** 標題以 aria-describedby 連到的文字 */
function description() {
	const ids = heading().getAttribute("aria-describedby")?.split(" ") ?? [];
	return ids.map((id) => document.getElementById(id)?.textContent).join("");
}

/** 答對前幾題後結束這一輪；beforeEach 已存最佳紀錄，所以沒有練習題 */
function finishWith(correct: number, messages: typeof zh = zh) {
	for (const answer of ANSWERS.slice(0, correct)) {
		click(answer);
		click(messages.nextQuestion);
	}
	click(messages.scoreCall.finish);
}

describe("報分練習的同題挑戰", () => {
	beforeEach(() => {
		localStorage.clear();
		localStorage.setItem(BEST_KEY, "5");
	});
	afterEach(() => {
		cleanup();
		resetTestLocale();
		window.history.replaceState(null, "", "/");
	});

	it("依挑戰的題數顯示贏、平手或落後", () => {
		const cases = [
			["zh-TW", 3, "你贏了，比對方多答對 1 題。"],
			["zh-TW", 2, "平手，你們都答對 2 題。"],
			["zh-TW", 1, "對方答對 2 題，比你多 1 題。"],
			["en", 3, "You win by 1."],
			["en", 2, "It's a tie: 2 each."],
			["en", 1, "They got 2 right, 1 more than you."],
		] as const;
		for (const [locale, correct, outcome] of cases) {
			setTestLocale(locale);
			const { container } = openPage("#c=20-2");
			const notice =
				locale === "en"
					? "Same-question challenge: they got 2 right. Your counted questions are the same as theirs."
					: "收到同題挑戰：對方答對 2 題，你這一輪的計分題和對方一樣。";
			expect(screen.getByText(notice)).not.toBeNull();

			finishWith(correct, locale === "en" ? enMessages.quiz : zh);
			const result = screen.getByText(outcome);
			// 結束後焦點在標題，連起來讀屏才會一併讀到勝負
			expect(heading().getAttribute("aria-describedby")).toBe(result.id);
			expect(screen.queryByText(notice)).toBeNull();
			if (locale === "en") expect(container.textContent).not.toMatch(CJK_PATTERN);
			cleanup();
		}
	});

	it("分享連結帶上這一輪的種子與自己的題數", () => {
		openPage("#c=20-2");
		finishWith(1);
		expect(document.body.textContent).toContain(`${window.location.origin}${PAGE}#c=20-1`);
		cleanup();

		// 一般練習的連結，別人打開後做到同一組題目
		openPage("");
		const firstQuestion = heading().textContent;
		click(zh.scoreCall.finish);
		expect(document.body.textContent).not.toContain("對方");
		const hash = /#c=[0-9a-z]+-0/.exec(document.body.textContent ?? "")?.[0] ?? "";
		cleanup();
		openPage(hash);
		expect(heading().textContent).toBe(firstQuestion);
	});

	it("再試一次離開挑戰，改開其他挑戰連結時換成新題目", () => {
		openPage("?from=line#c=20-2");
		const challengeQuestion = heading().textContent;
		finishWith(1);
		click(zh.result.retry);
		expect(window.location.hash).toBe("");
		expect(window.location.search).toBe("?from=line");
		expect(heading().textContent).not.toBe(challengeQuestion);
		expect(document.body.textContent).not.toContain("收到同題挑戰");

		changeHash("#c=20-7");
		expect(heading().textContent).toBe(challengeQuestion);
		expect(document.body.textContent).toContain("對方答對 7 題");
		expect(document.activeElement).toBe(heading());
		// 焦點直接到題目，要靠標題的說明才聽得到提示；只有第一題需要
		expect(description()).toContain("收到同題挑戰");

		click(ANSWERS[0]);
		expect(description()).toBe("");
		changeHash("#c=broken");
		expect(screen.getByRole("status").textContent).toContain(zh.correctFeedback);
	});

	it("第一次使用的人先做練習題，再做與對方相同的計分題", () => {
		localStorage.clear();
		openPage("#c=20-2");
		expect(document.body.textContent).toContain("收到同題挑戰");
		// 種子 2 的練習題正解
		for (const [index, answer] of ["1-2", "3-4-2", "0-2-1"].entries()) {
			expect(screen.getByText(`練習題 ${index + 1}／3，不計分`)).not.toBeNull();
			click(answer);
			click(zh.nextQuestion);
		}
		expect(heading().textContent).toContain("現在報 1-3 ");
		// 答對 0 題也算玩過，再試一次不再出練習題
		click(zh.scoreCall.finish);
		click(zh.result.retry);
		expect(document.body.textContent).not.toContain("練習題");
		cleanup();

		// 練習題做到一半改開挑戰，欄位說明還沒看完
		openPage("");
		changeHash("#c=20-2");
		expect(screen.getByText("練習題 1／3，不計分")).not.toBeNull();
	});
});
