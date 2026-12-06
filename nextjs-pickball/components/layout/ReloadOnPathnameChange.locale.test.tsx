import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReloadOnPathnameChange } from "./ReloadOnPathnameChange";

// 需要真實 next-intl 的去前綴行為，所以解除全域替身
vi.unmock("next-intl");
vi.unmock("@/i18n/navigation");

const pathnameRef = vi.hoisted(() => ({ current: "/en/no-such-page" }));

// 保留原模組其餘匯出，createNavigation 建立時會讀取 redirect 等項目
vi.mock("next/navigation", async (importOriginal) => ({
	...(await importOriginal<typeof import("next/navigation")>()),
	usePathname: () => pathnameRef.current,
}));

const originalLocation = window.location;
const reload = vi.fn();

function ui() {
	return (
		<NextIntlClientProvider locale="en" messages={{}}>
			<ReloadOnPathnameChange />
		</NextIntlClientProvider>
	);
}

describe("ReloadOnPathnameChange（真實 next-intl）", () => {
	beforeEach(() => {
		reload.mockClear();
		pathnameRef.current = "/en/no-such-page";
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

	it("去掉語系前綴後相同但實際網址不同的 pathname 改變也會整頁重新載入", () => {
		const { rerender } = render(ui());
		expect(reload).not.toHaveBeenCalled();

		pathnameRef.current = "/no-such-page";
		rerender(ui());

		expect(reload).toHaveBeenCalledTimes(1);
	});

	// regression guard：改前即綠
	it("實際網址未改變時不重新載入", () => {
		const { rerender } = render(ui());

		rerender(ui());

		expect(reload).not.toHaveBeenCalled();
	});
});
