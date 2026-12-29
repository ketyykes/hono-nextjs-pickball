import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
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

	it("英文語系沒有中文", () => {
		setTestLocale("en");
		saveBingo({ seed: 3, marked: [...Array(CARD_CELLS).keys()] });
		const { container } = render(<BingoCard />);
		expect(screen.getByRole("status").textContent).toBe("10 lines!");
		expect(screen.getByRole("group", { name: en.bingo.cardLabel })).not.toBeNull();
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});
});
