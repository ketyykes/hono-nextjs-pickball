import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TeamNamePicker } from "./TeamNamePicker";

const LABELS = {
	region: "隨機隊名",
	empty: "還沒抽",
	draw: "抽一個",
	again: "再抽一個",
	copy: "複製",
	copied: "已複製",
	copyFailed: "無法複製",
};
const NAMES = ["甲隊", "乙隊", "丙隊"];
const button = (name: string) => screen.getByRole("button", { name });
const drawn = () => screen.getByTestId("drawn-name").textContent;
const setClipboard = (writeText?: (text: string) => Promise<void>) =>
	Object.defineProperty(navigator, "clipboard", { configurable: true, value: writeText ? { writeText } : undefined });

describe("隨機隊名", () => {
	afterEach(() => {
		cleanup();
		Reflect.deleteProperty(navigator, "clipboard");
	});

	it("抽出清單中的隊名，再抽時不會連續兩次相同", () => {
		// 固定回傳 0：每次都取剩下名字的第一個
		render(<TeamNamePicker names={NAMES} labels={LABELS} random={() => 0} />);
		expect(drawn()).toBe(LABELS.empty);
		expect(screen.queryByRole("button", { name: LABELS.copy })).toBeNull();

		fireEvent.click(button(LABELS.draw));
		expect(drawn()).toBe("甲隊");
		fireEvent.click(button(LABELS.again));
		expect(drawn()).toBe("乙隊");
		fireEvent.click(button(LABELS.again));
		expect(drawn()).toBe("甲隊");
		expect(screen.getByTestId("drawn-name").getAttribute("role")).toBe("status");
	});

	it("亂數接近 1 時取最後一個", () => {
		render(<TeamNamePicker names={NAMES} labels={LABELS} random={() => 0.999999} />);
		fireEvent.click(button(LABELS.draw));
		expect(drawn()).toBe("丙隊");
	});

	it("複製抽到的隊名並告知結果，再抽時清掉訊息", async () => {
		const copy = () =>
			act(async () => {
				fireEvent.click(button(LABELS.copy));
			});
		const writeText = vi.fn(async () => {});
		setClipboard(writeText);
		render(<TeamNamePicker names={NAMES} labels={LABELS} random={() => 0} />);
		fireEvent.click(button(LABELS.draw));
		await copy();
		expect(writeText.mock.calls).toEqual([["甲隊"]]);
		expect(screen.getByText(LABELS.copied).getAttribute("role")).toBe("status");
		fireEvent.click(button(LABELS.again));
		expect(screen.queryByText(LABELS.copied)).toBeNull();

		setClipboard();
		await copy();
		expect(screen.getByText(LABELS.copyFailed)).not.toBeNull();
	});

	it("複製還沒完成就再抽一個，不會把舊結果顯示在新隊名下", async () => {
		let finish = () => {};
		setClipboard(() => new Promise<void>((resolve) => (finish = resolve)));
		render(<TeamNamePicker names={NAMES} labels={LABELS} random={() => 0} />);
		fireEvent.click(button(LABELS.draw));
		fireEvent.click(button(LABELS.copy));
		fireEvent.click(button(LABELS.again));
		await act(async () => finish());
		expect(drawn()).toBe("乙隊");
		expect(screen.queryByText(LABELS.copied)).toBeNull();
	});
});
