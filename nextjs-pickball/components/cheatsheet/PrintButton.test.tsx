import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PrintButton } from "./PrintButton";

const BLOCKED_MESSAGE = "無法列印的提示";

function button(printer: unknown) {
	return <PrintButton label="列印" blockedMessage={BLOCKED_MESSAGE} printer={printer} />;
}

function press(): string {
	fireEvent.click(screen.getByRole("button", { name: "列印" }));
	return screen.getByRole("status").textContent ?? "";
}

describe("速查表的列印按鈕", () => {
	afterEach(() => {
		cleanup();
		vi.unstubAllGlobals();
	});

	it("按下後呼叫列印，成功時沒有提示", () => {
		const printer = vi.fn();
		render(button(printer));

		expect(press()).toBe("");
		expect(printer).toHaveBeenCalledOnce();
	});

	it("沒有指定列印函式時使用瀏覽器的列印", () => {
		const browserPrint = vi.fn();
		vi.stubGlobal("print", browserPrint);
		render(<PrintButton label="列印" blockedMessage={BLOCKED_MESSAGE} />);

		expect(press()).toBe("");
		expect(browserPrint).toHaveBeenCalledOnce();
	});

	it("無法列印時提示改用瀏覽器選單，之後成功則清除", () => {
		const failing = () => {
			throw new Error("被阻擋");
		};
		const { rerender } = render(button(null));
		expect(press()).toBe(BLOCKED_MESSAGE);
		rerender(button(vi.fn()));
		expect(press()).toBe("");
		rerender(button(failing));
		expect(press()).toBe(BLOCKED_MESSAGE);
	});
});
