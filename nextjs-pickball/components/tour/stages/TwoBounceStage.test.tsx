import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { TwoBounceStage } from "./TwoBounceStage";

vi.mock("@/hooks/useReducedMotion", () => ({ useReducedMotion: vi.fn(() => false) }));

const zh = zhMessages.tour;
const en = enMessages.tour;

/** 圖外的四拍文字，去掉前面的編號 */
function stepTexts(): string[] {
	return screen.getAllByRole("listitem").map((item) => (item.textContent ?? "").replace(/^\d\s*/, ""));
}

// happy-dom 不計算 Tailwind 樣式，所以看 class
function isHidden(text: string): boolean {
	return screen.getByText(text).classList.contains("invisible");
}

// motion 對 SVG 元素以 opacity 屬性輸出，不是 style
function opacities(kind: "shot" | "bounce"): (string | null)[] {
	return Array.from(document.querySelectorAll(`[data-mark="${kind}"]`)).map((mark) =>
		mark.getAttribute("opacity"),
	);
}

describe("兩跳規則 stage", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
		vi.mocked(useReducedMotion).mockReturnValue(false);
	});

	it("圖外依序列出四拍並顯示一行說明", () => {
		render(<TwoBounceStage />);

		expect(stepTexts()).toEqual([zh.stepServe, zh.stepReturn, zh.stepThirdShot, zh.stepFourthShot]);
		expect(isHidden("發球和回發球都要先落地才能打，從第四拍起可以直接截擊。")).toBe(false);
		expect(isHidden("回發球還沒落地，發球方就直接截擊：發球方犯規。")).toBe(true);
		expect(screen.queryByText(zh.fault)).toBeNull();
	});

	it("減少動態時直接顯示四拍編號與兩次落地", () => {
		vi.mocked(useReducedMotion).mockReturnValue(true);
		render(<TwoBounceStage />);

		expect(opacities("shot")).toEqual(["1", "1", "1", "1"]);
		expect(opacities("bounce")).toEqual(["1", "1"]);
	});

	it("英文語系的兩跳規則與犯規對照為英文", () => {
		setTestLocale("en");
		const { container } = render(<TwoBounceStage />);

		expect(stepTexts()).toEqual([en.stepServe, en.stepReturn, en.stepThirdShot, en.stepFourthShot]);
		expect(container.textContent).not.toMatch(CJK_PATTERN);

		fireEvent.click(screen.getByRole("button", { name: en.showEarlyVolley }));
		expect(screen.getByText(en.fault)).not.toBeNull();
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});

	it("按下後顯示犯規與原因，再按一次恢復", () => {
		render(<TwoBounceStage />);

		fireEvent.click(screen.getByRole("button", { name: zh.showEarlyVolley }));
		expect(screen.getByText(zh.fault)).not.toBeNull();
		expect(isHidden(zh.twoBounceCaption)).toBe(true);
		expect(isHidden(zh.twoBounceFaultCaption)).toBe(false);

		fireEvent.click(screen.getByRole("button", { name: zh.showLegalRally }));
		expect(screen.queryByText(zh.fault)).toBeNull();
		expect(isHidden(zh.twoBounceCaption)).toBe(false);
		expect(isHidden(zh.twoBounceFaultCaption)).toBe(true);
		expect(screen.getByRole("button", { name: zh.showEarlyVolley })).not.toBeNull();
	});
});
