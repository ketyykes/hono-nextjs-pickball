import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { DrillTopic } from "@/lib/quiz/score-call/question";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { ScoreCallResult } from "./ScoreCallResult";

const zh = zhMessages.quiz;
const en = enMessages.quiz;

// 寫死完整內容，翻譯或參數接錯時才抓得到
const ZH_TEXT = "匹克球報分練習，我這一輪答對 4 題。同一組題目，換你報報看：";
const ZH_URL = `${window.location.origin}/quiz/score-call#c=20-4`;
const EN_TEXT = "Pickleball score-calling practice: I got 4 right this round. Same questions, your turn:";
const EN_URL = `${window.location.origin}/en/quiz/score-call#c=20-4`;

type ShareFn = (data: ShareData) => Promise<void>;

// happy-dom 的 navigator 沒有 share，設定後即代表瀏覽器支援系統分享
function stubShare() {
	const share = vi.fn<ShareFn>().mockResolvedValue(undefined);
	Object.defineProperty(navigator, "share", { configurable: true, value: share });
	return share;
}

// userEvent.setup() 會換掉 clipboard，所以監看一律在它之後建立
function setupUser() {
	const user = userEvent.setup();
	const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
	return { user, writeText };
}

function renderResult(
	missedTopics: readonly DrillTopic[] = ["point", "secondServer", "sideOut"],
	{ correctCount = 4, previousBest = 6 } = {},
) {
	return render(
		<ScoreCallResult
			seed={72}
			correctCount={correctCount}
			missedTopics={missedTopics}
			previousBest={previousBest}
			challengeScore={null}
			onRetry={() => {}}
		/>,
	);
}

function shareButton(name: string = zh.daily.share): HTMLButtonElement {
	return screen.getByRole<HTMLButtonElement>("button", { name });
}

describe("報分練習的成績", () => {
	afterEach(() => {
		cleanup();
		Reflect.deleteProperty(navigator, "share");
		vi.restoreAllMocks();
		resetTestLocale();
	});

	it("超過最佳紀錄才顯示刷新，沒有紀錄又答對 0 題時不顯示紀錄", () => {
		const cases = [
			{ correctCount: 5, previousBest: 4, expected: zh.scoreCall.newBest },
			{ correctCount: 4, previousBest: 4, expected: "這台裝置的最佳紀錄是 4 題" },
			{ correctCount: 0, previousBest: 4, expected: "這台裝置的最佳紀錄是 4 題" },
			{ correctCount: 0, previousBest: 0, expected: null },
		];
		for (const { expected, ...counts } of cases) {
			renderResult([], counts);
			const record = screen.queryByText((content) => content.includes("最佳紀錄"));
			expect(record?.textContent ?? null, JSON.stringify(counts)).toBe(expected);
			cleanup();
		}
	});

	it("系統分享送出題數與練習頁網址", async () => {
		const share = stubShare();
		const { writeText } = setupUser();
		renderResult();
		expect(screen.getByText((content) => content.startsWith(ZH_TEXT)).textContent).toBe(`${ZH_TEXT}\n${ZH_URL}`);

		// 刻意用同步的 fireEvent 且不 await：iPhone 只允許在使用者點擊的同一個呼叫堆疊內叫出分享選單
		fireEvent.click(shareButton());
		expect(share.mock.calls).toEqual([[{ text: ZH_TEXT, url: ZH_URL }]]);
		expect([shareButton().disabled, shareButton().getAttribute("aria-disabled")]).toEqual([false, "true"]);
		// 進行中再按不會重複叫出分享選單
		fireEvent.click(shareButton());
		expect(share).toHaveBeenCalledOnce();

		await waitFor(() => expect(shareButton().getAttribute("aria-disabled")).toBe("false"));
		expect(writeText).not.toHaveBeenCalled();
		expect(screen.getByRole("status").textContent).toBe("");
	});

	it("不支援時複製並提示，無法複製時提示手動複製", async () => {
		const { user, writeText } = setupUser();
		renderResult();

		await user.click(shareButton());
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(zh.daily.shareCopied));
		expect(writeText.mock.calls).toEqual([[`${ZH_TEXT}\n${ZH_URL}`]]);

		writeText.mockRejectedValue(new DOMException("", "NotAllowedError"));
		await user.click(shareButton());
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(zh.daily.shareFailed));
	});

	it("依最常錯的類別連到發球或計分段落，沒有錯題時不顯示", () => {
		const { reviewScoring, reviewServe, ...text } = zh.scoreCall;
		const cases: [DrillTopic, string, string, string][] = [
			["singles", text.topicSingles, reviewScoring, "/#scoring"],
			["point", text.topicPoint, reviewScoring, "/#scoring"],
			["secondServer", text.topicSecondServer, reviewServe, "/#serve"],
			["sideOut", text.topicSideOut, reviewServe, "/#serve"],
			["side", text.topicSide, reviewServe, "/#serve"],
		];
		for (const [topic, label, linkName, href] of cases) {
			const { container } = renderResult([topic]);
			expect(container.textContent, topic).toContain(`最常錯的是「${label}」。`);
			const links = screen.getAllByRole("link");
			expect(
				links.map((link) => [link.textContent, link.getAttribute("href")]),
				topic,
			).toEqual([[linkName, href]]);
			cleanup();
		}

		renderResult([]);
		expect(screen.queryByRole("link")).toBeNull();
	});

	it("英文語系的分享內容為英文且網址帶語系前綴", async () => {
		setTestLocale("en");
		const share = stubShare();
		const { container } = renderResult();

		fireEvent.click(shareButton(en.daily.share));
		expect(share.mock.calls).toEqual([[{ text: EN_TEXT, url: EN_URL }]]);
		await waitFor(() => expect(shareButton(en.daily.share).getAttribute("aria-disabled")).toBe("false"));
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});
});
