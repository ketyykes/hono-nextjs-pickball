import { afterEach, describe, expect, it, vi } from "vitest";
import { returnFocusOnClose } from "./dialogFocus";

function appendButton(): HTMLButtonElement {
	const button = document.createElement("button");
	document.body.appendChild(button);
	return button;
}

function closeEvent(): Event {
	return new Event("closeAutoFocus", { cancelable: true });
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("returnFocusOnClose", () => {
	it("開啟的按鈕還在時焦點回到它且不捲動頁面", () => {
		const opener = appendButton();
		const fallback = appendButton();
		const focus = vi.spyOn(opener, "focus");
		const event = closeEvent();

		returnFocusOnClose(event, opener, fallback);

		expect(event.defaultPrevented).toBe(true);
		expect(document.activeElement).toBe(opener);
		expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
	});

	it("開啟的按鈕已移除時焦點移到替代元素", () => {
		const opener = appendButton();
		const fallback = appendButton();
		opener.remove();
		const focus = vi.spyOn(fallback, "focus");
		const event = closeEvent();

		returnFocusOnClose(event, opener, fallback);

		expect(event.defaultPrevented).toBe(true);
		expect(document.activeElement).toBe(fallback);
		expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
	});

	it("沒有可還原的元素時只取消預設行為", () => {
		const event = closeEvent();

		expect(() => returnFocusOnClose(event, null, null)).not.toThrow();

		expect(event.defaultPrevented).toBe(true);
	});
});
