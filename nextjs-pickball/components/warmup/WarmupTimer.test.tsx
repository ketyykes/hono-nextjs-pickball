import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MOVE_SECONDS, WARMUP_MOVES } from "@/data/warmup";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { WarmupTimer } from "./WarmupTimer";

const { release, holdScreenWakeLock } = vi.hoisted(() => {
	const release = vi.fn();
	return { release, holdScreenWakeLock: vi.fn(() => release) };
});
vi.mock("@/lib/scoreboard/screen-wake-lock", () => ({ holdScreenWakeLock }));

const text = zh.warmup;
const nameOf = (index: number) => text[WARMUP_MOVES[index]].name;
const button = (name: string) => screen.getByRole("button", { name });
const advance = (seconds: number) => act(() => vi.advanceTimersByTime(seconds * 1000));

describe("暖身計時元件", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		cleanup();
		vi.useRealTimers();
		vi.clearAllMocks();
		resetTestLocale();
	});

	it("開始後倒數，時間到換下一個動作並念出名稱與做法", () => {
		render(<WarmupTimer />);
		const status = screen.getByRole("status");
		expect(status.textContent).toBe("");

		fireEvent.click(button(text.start));
		expect(screen.getByRole("heading", { name: nameOf(0) })).not.toBeNull();
		expect(screen.getByRole("timer").textContent).toBe(`${MOVE_SECONDS} 秒`);
		expect(screen.getByText(`第 1／${WARMUP_MOVES.length} 個`)).not.toBeNull();
		expect(screen.getByText(`下一個：${nameOf(1)}`)).not.toBeNull();

		advance(10);
		expect(screen.getByRole("timer").textContent).toBe(`${MOVE_SECONDS - 10} 秒`);
		// 秒數改變時不念，狀態訊息只在換動作時改
		expect(status.textContent).toBe(`${nameOf(0)} ${text[WARMUP_MOVES[0]].text}`);
		advance(MOVE_SECONDS - 10);
		expect(screen.getByRole("heading", { name: nameOf(1) })).not.toBeNull();
		expect(status.textContent).toBe(`${nameOf(1)} ${text[WARMUP_MOVES[1]].text}`);
	});

	it("暫停時停住，繼續後接著倒數", () => {
		render(<WarmupTimer />);
		fireEvent.click(button(text.start));
		advance(5);
		fireEvent.click(button(text.pause));
		advance(60);
		expect(screen.getByRole("timer").textContent).toBe(`${MOVE_SECONDS - 5} 秒`);
		fireEvent.click(button(text.resume));
		advance(1);
		expect(screen.getByRole("timer").textContent).toBe(`${MOVE_SECONDS - 6} 秒`);
	});

	it("跳過最後一個動作就完成，焦點移到再做一次，按了從頭開始", () => {
		render(<WarmupTimer />);
		fireEvent.click(button(text.start));
		for (let index = 0; index < WARMUP_MOVES.length - 1; index++) fireEvent.click(button(text.skip));
		expect(screen.getByRole("heading", { name: nameOf(WARMUP_MOVES.length - 1) })).not.toBeNull();
		expect(screen.getByText(text.last)).not.toBeNull();

		const skip = button(text.skip);
		skip.focus();
		fireEvent.click(skip);
		expect(screen.getByRole("heading", { name: text.doneTitle })).not.toBeNull();
		expect(screen.getByRole("status").textContent).toBe(text.doneTitle);
		expect(screen.queryByRole("timer")).toBeNull();
		expect(document.activeElement).toBe(button(text.again));

		fireEvent.click(button(text.again));
		expect(screen.getByRole("heading", { name: nameOf(0) })).not.toBeNull();
		expect(screen.getByRole("timer").textContent).toBe(`${MOVE_SECONDS} 秒`);
	});

	it("焦點在跳過鈕時自然做完，焦點移到再做一次", () => {
		render(<WarmupTimer />);
		fireEvent.click(button(text.start));
		button(text.skip).focus();
		advance(WARMUP_MOVES.length * MOVE_SECONDS);
		expect(document.activeElement).toBe(button(text.again));
	});

	it("跳過的是畫面上的動作，畫面還沒更新時不會多跳一個", () => {
		render(<WarmupTimer />);
		fireEvent.click(button(text.start));
		// 時間已到第二個動作，但計時器還沒觸發，畫面仍是第一個
		vi.setSystemTime(Date.now() + MOVE_SECONDS * 1000 + 50);
		fireEvent.click(button(text.skip));
		expect(screen.getByRole("heading", { name: nameOf(1) })).not.toBeNull();
		expect(screen.getByRole("timer").textContent).toBe(`${MOVE_SECONDS} 秒`);
	});

	it("由頭開始時把計時區捲到畫面內，暫停與繼續不捲動", () => {
		const scrollIntoView = vi.spyOn(HTMLElement.prototype, "scrollIntoView").mockImplementation(() => {});
		render(<WarmupTimer />);
		fireEvent.click(button(text.start));
		expect(scrollIntoView.mock.contexts).toEqual([screen.getByRole("region", { name: text.timerLabel })]);
		advance(1);
		fireEvent.click(button(text.pause));
		fireEvent.click(button(text.resume));
		expect(scrollIntoView).toHaveBeenCalledTimes(1);

		advance(WARMUP_MOVES.length * MOVE_SECONDS);
		fireEvent.click(button(text.again));
		expect(scrollIntoView).toHaveBeenCalledTimes(2);
		scrollIntoView.mockRestore();
	});

	it("只有計時中保持螢幕常亮", () => {
		const { unmount } = render(<WarmupTimer />);
		expect(holdScreenWakeLock).not.toHaveBeenCalled();
		fireEvent.click(button(text.start));
		expect(holdScreenWakeLock).toHaveBeenCalledTimes(1);
		fireEvent.click(button(text.pause));
		expect(release).toHaveBeenCalledTimes(1);

		fireEvent.click(button(text.resume));
		advance(WARMUP_MOVES.length * MOVE_SECONDS);
		expect(screen.getByRole("heading", { name: text.doneTitle })).not.toBeNull();
		expect(release).toHaveBeenCalledTimes(2);

		fireEvent.click(button(text.again));
		unmount();
		expect(release).toHaveBeenCalledTimes(3);
	});

	it("英文語系沒有中文", () => {
		setTestLocale("en");
		const { container } = render(<WarmupTimer />);
		fireEvent.click(button(en.warmup.start));
		expect(screen.getByRole("timer").textContent).toBe(`${MOVE_SECONDS} seconds`);
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});
});
