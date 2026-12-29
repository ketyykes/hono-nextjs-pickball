import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CARD_CELLS, drawCard } from "@/lib/bingo/card";
import { saveBingo } from "@/lib/bingo/storage";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { BingoCard } from "./BingoCard";

const text = zh.bingo;
const cells = () => within(screen.getByRole("group", { name: text.cardLabel })).getAllByRole("button");
const pressed = () => cells().flatMap((cell, index) => (cell.getAttribute("aria-pressed") === "true" ? [index] : []));
const button = (name: string) => screen.getByRole("button", { name });
/** 依序傳回固定的亂數，第一張與第二張卡因此不同 */
const sequence = (...values: number[]) => {
	const queue = [...values];
	return () => queue.shift() ?? 0;
};

describe("賓果卡元件", () => {
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
		localStorage.clear();
		resetTestLocale();
	});

	it("點格子做記號，再點一次取消，連成一線時告知", () => {
		render(<BingoCard random={() => 0} />);
		expect(cells().map((cell) => cell.textContent)).toEqual(drawCard(0).map((item) => text.items[item]));
		const status = screen.getByRole("status");
		expect(status.textContent).toBe(text.noLines);

		for (const index of [0, 1, 2]) fireEvent.click(cells()[index]);
		expect(status.textContent).toBe(text.noLines);
		fireEvent.click(cells()[3]);
		expect(pressed()).toEqual([0, 1, 2, 3]);
		expect(status.textContent).toBe("連成 1 條線！");
		expect(cells().flatMap((cell, index) => (cell.dataset.line === "true" ? [index] : []))).toEqual([0, 1, 2, 3]);
		// 不能只靠顏色：有記號的格子有打勾圖示，連成一線的格子讀屏也聽得到
		expect(cells().flatMap((cell, index) => (cell.querySelector("svg") ? [index] : []))).toEqual([0, 1, 2, 3]);
		expect(cells()[0].textContent).toContain(text.onLine);
		expect(cells()[4].textContent).not.toContain(text.onLine);

		fireEvent.click(cells()[2]);
		expect(pressed()).toEqual([0, 1, 3]);
		expect(status.textContent).toBe(text.noLines);
	});

	it("重新開啟後仍是同一張卡與記號", () => {
		const { unmount } = render(<BingoCard random={() => 0.5} />);
		const before = cells().map((cell) => cell.textContent);
		fireEvent.click(cells()[7]);
		unmount();

		render(<BingoCard random={() => 0} />);
		expect(cells().map((cell) => cell.textContent)).toEqual(before);
		expect(pressed()).toEqual([7]);
	});

	it("清除記號保留同一張卡，換一張卡會換內容並清空記號", () => {
		render(<BingoCard random={sequence(0, 0.5)} />);
		const first = cells().map((cell) => cell.textContent);
		fireEvent.click(cells()[0]);
		fireEvent.click(button(text.clear));
		expect(pressed()).toEqual([]);
		expect(cells().map((cell) => cell.textContent)).toEqual(first);

		fireEvent.click(cells()[0]);
		fireEvent.click(button(text.newCard));
		expect(pressed()).toEqual([]);
		expect(cells().map((cell) => cell.textContent)).toEqual(drawCard(2 ** 31).map((item) => text.items[item]));
	});

	it("清除記號或換卡後會告知，並可以復原", () => {
		render(<BingoCard random={sequence(0, 0.5)} />);
		const status = screen.getByRole("status");
		const first = cells().map((cell) => cell.textContent);
		const undo = button(text.undo);
		expect(undo.getAttribute("aria-disabled")).toBe("true");
		fireEvent.click(undo);
		expect(cells().map((cell) => cell.textContent)).toEqual(first);

		fireEvent.click(cells()[2]);
		fireEvent.click(button(text.clear));
		expect(status.textContent).toBe(text.cleared);
		fireEvent.click(undo);
		expect(pressed()).toEqual([2]);
		expect(status.textContent).toBe(text.noLines);

		fireEvent.click(button(text.newCard));
		expect(status.textContent).toBe(text.newCardReady);
		expect(pressed()).toEqual([]);
		fireEvent.click(undo);
		expect(pressed()).toEqual([2]);
		expect(undo.getAttribute("aria-disabled")).toBe("true");

		// 連續清除、換卡，復原的仍是開始更動之前的卡
		fireEvent.click(button(text.clear));
		fireEvent.click(button(text.clear));
		fireEvent.click(button(text.newCard));
		fireEvent.click(undo);
		expect(cells().map((cell) => cell.textContent)).toEqual(first);
		expect(pressed()).toEqual([2]);

		// 換卡後已經開始玩新的，就不能再復原
		fireEvent.click(button(text.newCard));
		fireEvent.click(cells()[0]);
		expect(undo.getAttribute("aria-disabled")).toBe("true");
	});

	it("儲存空間不可用時仍可玩", () => {
		vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
			throw new Error("blocked");
		});
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new Error("blocked");
		});
		render(<BingoCard random={() => 0} />);
		fireEvent.click(cells()[6]);
		expect(pressed()).toEqual([6]);
	});

	it("英文語系沒有中文", () => {
		setTestLocale("en");
		saveBingo({ seed: 3, marked: [...Array(CARD_CELLS).keys()] });
		const { container } = render(<BingoCard />);
		expect(screen.getByRole("status").textContent).toBe("10 lines!");
		expect(screen.getByRole("group", { name: en.bingo.cardLabel })).not.toBeNull();
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});
});
