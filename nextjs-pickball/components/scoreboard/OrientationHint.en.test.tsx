import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { OrientationHint } from "./OrientationHint";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import en from "@/messages/en.json";

describe("OrientationHint 英文語系", () => {
	it("英文語系的轉向提示與關閉按鈕為英文", () => {
		setTestLocale("en");
		render(<OrientationHint visible />);

		const status = screen.getByRole("status");
		expect(status.textContent).toBe(en.scoreboard.orientationHint.message);
		const dismiss = screen.getByRole("button", { name: "Dismiss hint" });
		expect(dismiss.getAttribute("aria-label")).toBe(en.scoreboard.orientationHint.dismiss);
		expect(status.textContent).not.toMatch(CJK_PATTERN);
		expect(dismiss.getAttribute("aria-label")).not.toMatch(CJK_PATTERN);
	});

	it("中文語系的轉向提示關閉按鈕與變更前逐字相同", () => {
		render(<OrientationHint visible />);

		expect(screen.getByRole("button", { name: "關閉提示" })).toBeTruthy();
	});
});
