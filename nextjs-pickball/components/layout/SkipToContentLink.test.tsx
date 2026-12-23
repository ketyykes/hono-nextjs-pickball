import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { SkipToContentLink } from "./SkipToContentLink";

describe("跳到主要內容", () => {
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
		resetTestLocale();
		window.location.hash = "";
	});

	it("按下後焦點移到 main，網址不變", () => {
		const scrollIntoView = vi.spyOn(HTMLElement.prototype, "scrollIntoView").mockImplementation(() => {});
		// 即時看板以錨點存放分享碼，被改掉會變成「連結無法使用」
		window.location.hash = "#share-token";
		render(
			<>
				<SkipToContentLink />
				<main>內容</main>
			</>,
		);

		fireEvent.click(screen.getByRole("link", { name: "跳到主要內容" }));

		expect(document.activeElement).toBe(screen.getByRole("main"));
		expect(window.location.hash).toBe("#share-token");
		expect(scrollIntoView.mock.calls).toEqual([[{ block: "start" }]]);
	});

	it("英文語系的連結文字為英文", () => {
		setTestLocale("en");
		render(<SkipToContentLink />);
		expect(screen.getByRole("link").textContent).toBe("Skip to main content");
	});
});
