import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { SignupPostForm } from "./SignupPostForm";

const text = zh.signupPost;

function stubNavigator(value: { share?: unknown; clipboard?: unknown }) {
	Object.defineProperty(navigator, "share", { configurable: true, value: value.share });
	Object.defineProperty(navigator, "clipboard", { configurable: true, value: value.clipboard });
}
function fill(label: string, value: string) {
	fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
function preview(label: string = text.preview): string {
	return screen.getByLabelText<HTMLTextAreaElement>(label).value;
}

describe("開團文表單", () => {
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 23, 12) });
	});
	afterEach(() => {
		cleanup();
		stubNavigator({});
		localStorage.clear();
		resetTestLocale();
		vi.useRealTimers();
	});

	it("填寫後即時更新預覽，重新開啟時還原", () => {
		stubNavigator({});
		const { unmount } = render(<SignupPostForm />);
		fill(text.date, "2026-12-26");
		fill(text.startTime, "19:00");
		fill(text.endTime, "22:00");
		fill(text.place, "運動中心 3 號場");
		fill(text.fee, "150 元");
		fill(text.capacity, "4");
		fill(text.host, "王小明");
		const expected = [
			"【匹克球開團】",
			"日期：12/26（週六）",
			"時間：19:00～22:00",
			"地點：運動中心 3 號場",
			"費用：150 元",
			"人數：上限 4 人",
			"第一次打？先看規則：https://nextjs-pickball.wedsatcoming.workers.dev/cheatsheet",
			"",
			"請複製整則訊息，在空號填上名字再送出：",
			"1. 王小明",
			"2.",
			"3.",
			"4.",
		];
		expect(preview().split("\n")).toEqual(expected);
		fireEvent.click(screen.getByRole("checkbox", { name: text.includeCheatsheet }));
		expect(preview()).not.toContain("https://");

		unmount();
		render(<SignupPostForm />);
		expect(preview().split("\n")).toEqual(expected.filter((line) => !line.includes("https://")));
	});

	it("複製預覽的文字並告知結果，修改內容後清除訊息", async () => {
		const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("blocked"));
		stubNavigator({ clipboard: { writeText } });
		render(<SignupPostForm />);
		// 瀏覽器沒有系統分享時不顯示分享鈕
		expect(screen.queryByRole("button", { name: text.share })).toBeNull();

		fireEvent.click(screen.getByRole("button", { name: text.copy }));
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(text.copied));
		expect(writeText).toHaveBeenLastCalledWith(preview());

		fill(text.note, "可借球拍");
		expect(screen.getByRole("status").textContent).toBe("");
		fireEvent.click(screen.getByRole("button", { name: text.copy }));
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(text.failed));
	});

	it("支援系統分享時分享同一份文字，取消不改剪貼簿", async () => {
		const share = vi.fn().mockRejectedValue(Object.assign(new Error("cancel"), { name: "AbortError" }));
		const writeText = vi.fn();
		stubNavigator({ share, clipboard: { writeText } });
		render(<SignupPostForm />);
		const button = screen.getByRole("button", { name: text.share });

		fireEvent.click(button);
		// 分享進行中不可再送出一次
		fireEvent.click(button);
		await waitFor(() => expect(button.getAttribute("aria-disabled")).toBe("false"));
		expect(share.mock.calls).toEqual([[{ text: preview() }]]);
		expect(writeText).not.toHaveBeenCalled();
		expect(screen.getByRole("status").textContent).toBe("");
	});

	it("英文表單與產生的文字不含中日韓字元", () => {
		stubNavigator({ share: vi.fn() });
		setTestLocale("en");
		const { container } = render(<SignupPostForm />);
		fill(en.signupPost.date, "2026-12-26");
		fill(en.signupPost.endTime, "22:00");
		fill(en.signupPost.capacity, "4");
		expect(preview(en.signupPost.preview)).toBe(
			[
				"[Pickleball session]",
				"Date: Sat, 12/26",
				"Time: until 22:00",
				"Spots: 4",
				"First time? Read the rules: https://nextjs-pickball.wedsatcoming.workers.dev/en/cheatsheet",
				"",
				"Copy this whole message, add your name to an empty number, and send it:",
				"1.",
				"2.",
				"3.",
				"4.",
			].join("\n"),
		);
		const placeholders = Array.from(container.querySelectorAll("[placeholder]"), (element) => element.getAttribute("placeholder"));
		expect([container.textContent, ...placeholders].join(" ")).not.toMatch(CJK_PATTERN);
	});
});
