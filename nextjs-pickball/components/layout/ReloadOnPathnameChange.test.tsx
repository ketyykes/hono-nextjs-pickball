import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { ReloadOnPathnameChange } from "./ReloadOnPathnameChange";

const pathnameRef = { current: "/this-page-does-not-exist" };

// tests/setup.ts 把 @/i18n/navigation 轉接到 next/navigation，這裡只控制 pathname
vi.mock("next/navigation", () => ({
	usePathname: () => pathnameRef.current,
}));

describe("ReloadOnPathnameChange", () => {
	const reload = vi.fn();
	const originalLocation = window.location;

	beforeEach(() => {
		pathnameRef.current = "/this-page-does-not-exist";
		reload.mockClear();
		Object.defineProperty(window, "location", {
			configurable: true,
			value: { ...originalLocation, reload },
		});
	});

	afterEach(() => {
		Object.defineProperty(window, "location", {
			configurable: true,
			value: originalLocation,
		});
	});

	it("初次渲染不重新載入頁面", () => {
		render(<ReloadOnPathnameChange />);

		expect(reload).not.toHaveBeenCalled();
	});

	it("pathname 未改變的重新渲染不重新載入頁面", () => {
		const { rerender } = render(<ReloadOnPathnameChange />);
		rerender(<ReloadOnPathnameChange />);

		expect(reload).not.toHaveBeenCalled();
	});

	it("pathname 改變後以整頁重新載入取得新網址的文件", () => {
		const { rerender } = render(<ReloadOnPathnameChange />);
		pathnameRef.current = "/";
		rerender(<ReloadOnPathnameChange />);

		expect(reload).toHaveBeenCalledTimes(1);
	});

	it("不輸出任何 DOM", () => {
		const { container } = render(<ReloadOnPathnameChange />);

		expect(container.innerHTML).toBe("");
	});
});
