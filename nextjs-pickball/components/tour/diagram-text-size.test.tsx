import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import TourPage from "@/app/[locale]/tour/page";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push: vi.fn() }),
	usePathname: () => "/tour",
}));

const MIN_TEXT_PX = 10;
const NARROWEST_WIDTH_PATTERN = /(?:^|\s)compact:w-\[(\d+)px\]!/;

/** 圖在最窄版面的寬度：寫在 svg 或包住它的外框上 */
function narrowestWidth(svg: SVGSVGElement): number {
	for (const element of [svg, svg.parentElement]) {
		const match = NARROWEST_WIDTH_PATTERN.exec(element?.getAttribute("class") ?? "");
		if (match) return Number(match[1]);
	}
	throw new Error("svg has no compact width");
}

async function measureTexts(locale: "zh-TW" | "en") {
	setTestLocale(locale);
	const { container } = render(await TourPage({ params: Promise.resolve({ locale }) }));
	return Array.from(container.querySelectorAll<SVGTextElement>("svg text"), (text) => {
		const svg = text.ownerSVGElement!;
		const viewBoxWidth = Number(svg.getAttribute("viewBox")!.split(" ")[2]);
		const px = (Number(text.getAttribute("font-size")) * narrowestWidth(svg)) / viewBoxWidth;
		return { text: text.textContent, px: Math.round(px * 10) / 10 };
	});
}

afterEach(resetTestLocale);

describe("互動體驗的圖中文字", () => {
	it.each([
		["中文", "zh-TW"],
		["英文", "en"],
	] as const)("%s的圖中文字在最窄版面至少 10px", async (_name, locale) => {
		const texts = await measureTexts(locale);

		expect(texts.length).toBeGreaterThan(10);
		// 以 not >= 判斷，讀不到字級（NaN）也算不合格
		expect(texts.filter(({ px }) => !(px >= MIN_TEXT_PX))).toEqual([]);
	});
});
