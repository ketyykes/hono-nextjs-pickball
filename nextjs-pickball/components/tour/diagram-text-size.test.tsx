import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import TourPage from "@/app/[locale]/tour/page";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push: vi.fn() }),
	usePathname: () => "/tour",
}));

const MIN_TEXT_PX = 10;
/** 橫放支援的最矮視窗（tests/e2e/helpers/tour-narrow-layout.ts 的 LANDSCAPE_VIEWPORTS） */
const SHORTEST_LANDSCAPE_PX = 290;
const REM_PX = 16;

/** 取出指定版面的寬或高；尺寸寫在 svg 或包住它的外框上 */
function layoutSize(svg: SVGSVGElement, variant: "compact" | "short", axis: "w" | "h"): number {
	const classNames = [svg, svg.parentElement].flatMap((element) => element?.getAttribute("class")?.split(/\s+/) ?? []);
	const value = classNames.find((name) => name.startsWith(`${variant}:${axis}-[`)) ?? "";
	const fixed = /\[(\d+)px\]/.exec(value);
	if (fixed) return Number(fixed[1]);
	const limited = /\[min\((\d+)px,calc\(100dvh-([\d.]+)rem\)\)\]/.exec(value);
	if (limited) return Math.min(Number(limited[1]), SHORTEST_LANDSCAPE_PX - Number(limited[2]) * REM_PX);
	throw new Error(`unreadable ${variant} ${axis}: ${value}`);
}

async function measureTexts(locale: "zh-TW" | "en") {
	setTestLocale(locale);
	const { container } = render(await TourPage({ params: Promise.resolve({ locale }) }));
	// 切到犯規對照，把只在那時出現的文字也量進來
	fireEvent.click(screen.getByRole("button", { name: (locale === "en" ? en : zhTW).tour.showEarlyVolley }));
	return Array.from(container.querySelectorAll<SVGTextElement>("svg text")).flatMap((text) => {
		const svg = text.ownerSVGElement!;
		const [, , viewBoxWidth, viewBoxHeight] = svg.getAttribute("viewBox")!.split(" ").map(Number);
		return (["compact", "short"] as const).map((variant) => {
			// 寬與高各有限制，圖以較小的倍率縮放
			const scale = Math.min(layoutSize(svg, variant, "w") / viewBoxWidth, layoutSize(svg, variant, "h") / viewBoxHeight);
			return { text: text.textContent, variant, px: Number((Number(text.getAttribute("font-size")) * scale).toFixed(2)) };
		});
	});
}

afterEach(resetTestLocale);

describe("互動體驗的圖中文字", () => {
	it.each([
		["中文", "zh-TW"],
		["英文", "en"],
	] as const)("%s的圖中文字在最窄版面至少 10px", async (_name, locale) => {
		const texts = await measureTexts(locale);

		expect(texts.length).toBeGreaterThan(20);
		// 以 not >= 判斷，讀不到字級（NaN）也算不合格
		expect(texts.filter(({ px }) => !(px >= MIN_TEXT_PX))).toEqual([]);
	});
});
