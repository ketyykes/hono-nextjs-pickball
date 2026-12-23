import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useEnterAnimationProgress } from "@/hooks/useEnterAnimationProgress";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { TwoBounceStage } from "./TwoBounceStage";
import { EARLY_VOLLEY_AT, EARLY_VOLLEY_SERVER_X, ballPosition } from "./twoBounceScene";

vi.mock("@/hooks/useReducedMotion", () => ({ useReducedMotion: vi.fn(() => false) }));
// 保留原本的行為，只多記錄收到的設定
vi.mock("@/hooks/useEnterAnimationProgress", async (importOriginal) => {
	const original = await importOriginal<typeof import("@/hooks/useEnterAnimationProgress")>();
	return { useEnterAnimationProgress: vi.fn(original.useEnterAnimationProgress) };
});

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

	it("演出等速且在 5 秒內結束", () => {
		render(<TwoBounceStage />);

		// 不提供暫停的前提（WCAG 2.2.2）
		const options = vi.mocked(useEnterAnimationProgress).mock.lastCall?.[1];
		expect(options?.duration).toBeGreaterThan(1.5);
		expect(options?.duration).toBeLessThanOrEqual(5);
		expect(options?.ease).toBe("linear");
	});

	it("犯規對照停在回發球落地之前，發球員移到球旁", async () => {
		vi.mocked(useReducedMotion).mockReturnValue(true);
		render(<TwoBounceStage />);

		fireEvent.click(screen.getByRole("button", { name: zh.showEarlyVolley }));
		// motion 在下一個影格才更新 SVG 屬性
		await waitFor(() => expect(opacities("shot")).toEqual(["1", "1", "0", "0"]));
		expect(opacities("bounce")).toEqual(["1", "0"]);
		// 只驗圖上的位置；座標本身由 twoBounceScene.test.ts 驗證
		const [ballX, ballY] = ballPosition(EARLY_VOLLEY_AT);
		const transforms = Array.from(document.querySelectorAll<SVGElement>("svg [style*='transform']")).map(
			(element) => element.style.transform,
		);
		expect(transforms).toContain(`translateX(${EARLY_VOLLEY_SERVER_X}px)`);
		expect(transforms).toContain(`translateX(${ballX}px) translateY(${ballY}px)`);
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
