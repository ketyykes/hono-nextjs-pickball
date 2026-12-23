import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ShareRulingButton } from "./ShareRulingButton";

const PROPS = {
	text: "球打到握拍的手？\n繼續打。",
	url: "https://example.com/rulings#paddle-hand",
	label: "分享",
	accessibleLabel: "分享：球打到握拍的手？",
	copiedMessage: "已複製",
	failedMessage: "無法分享",
};

function stubNavigator(features: { share?: (data: ShareData) => Promise<void>; writeText?: (text: string) => Promise<void> }) {
	const { share, writeText } = features;
	Object.defineProperty(navigator, "share", { configurable: true, value: share });
	Object.defineProperty(navigator, "clipboard", { configurable: true, value: writeText ? { writeText } : undefined });
}

const button = () => screen.getByRole("button", { name: PROPS.accessibleLabel });

async function press() {
	await act(async () => {
		fireEvent.click(button());
	});
}

describe("ShareRulingButton", () => {
	afterEach(() => {
		cleanup();
		// 刪掉實例上的替身，露出原型上的原本屬性
		Reflect.deleteProperty(navigator, "share");
		Reflect.deleteProperty(navigator, "clipboard");
	});

	it("優先開啟系統分享，不支援時複製文字與網址並告知結果", async () => {
		const cancelled = Object.assign(new Error("cancel"), { name: "AbortError" });
		for (const outcome of [() => Promise.resolve(), () => Promise.reject(cancelled)]) {
			const share = vi.fn(outcome);
			const writeText = vi.fn(async () => {});
			stubNavigator({ share, writeText });
			render(<ShareRulingButton {...PROPS} />);
			expect(button().textContent).toBe(PROPS.label);
			await press();
			expect(share.mock.calls).toEqual([[{ text: PROPS.text, url: PROPS.url }]]);
			expect(writeText).not.toHaveBeenCalled();
			expect(screen.getByRole("status").textContent).toBe("");
			cleanup();
		}

		const writeText = vi.fn(async () => {});
		stubNavigator({ writeText });
		render(<ShareRulingButton {...PROPS} />);
		await press();
		expect(writeText.mock.calls).toEqual([[`${PROPS.text}\n${PROPS.url}`]]);
		expect(screen.getByRole("status").textContent).toBe(PROPS.copiedMessage);
		cleanup();

		stubNavigator({});
		render(<ShareRulingButton {...PROPS} />);
		await press();
		expect(screen.getByRole("status").textContent).toBe(PROPS.failedMessage);
	});

	it("分享進行中再按不會重複開啟，按鈕保留焦點", async () => {
		let finish = () => {};
		const share = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
		stubNavigator({ share });
		render(<ShareRulingButton {...PROPS} />);
		button().focus();

		await press();
		await press();
		expect(share).toHaveBeenCalledTimes(1);
		expect(button().getAttribute("aria-disabled")).toBe("true");
		expect(document.activeElement).toBe(button());

		await act(async () => finish());
		expect(button().getAttribute("aria-disabled")).toBe("false");
		await press();
		expect(share).toHaveBeenCalledTimes(2);
	});
});
