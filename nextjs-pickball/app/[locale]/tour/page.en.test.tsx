import { afterEach, describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import enMessages from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import TourPage from "./page";

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push: vi.fn() }),
	usePathname: () => "/tour",
}));

const tour = enMessages.tour;

/** 取出字串內所有連續的中日韓字元片段，失敗訊息才看得出是哪些字 */
function cjkFragments(text: string): string[] {
	const pattern = new RegExp(`${CJK_PATTERN.source}+`, "gu");
	return Array.from(new Set(text.match(pattern) ?? []));
}

async function renderEnglishTour() {
	setTestLocale("en");
	return render(await TourPage({ params: Promise.resolve({ locale: "en" }) }));
}

describe("互動體驗頁（英文語系）", () => {
	afterEach(() => {
		resetTestLocale();
	});

	it("英文語系的互動體驗頁文字與無障礙名稱不含中日韓字元", async () => {
		const { container } = await renderEnglishTour();

		const violations: string[] = [];
		// textContent 含 SVG 的 <text>，圖中文字也一併檢查
		for (const fragment of cjkFragments(container.textContent ?? "")) {
			violations.push(`textContent：${fragment}`);
		}
		for (const element of container.querySelectorAll("[aria-label], [title], [alt]")) {
			for (const attribute of ["aria-label", "title", "alt"]) {
				const value = element.getAttribute(attribute) ?? "";
				if (CJK_PATTERN.test(value)) {
					violations.push(`${attribute}：${value}`);
				}
			}
		}

		expect(violations).toEqual([]);
		// 面積單位：㎡（U+33A1）不在中日韓字元 pattern 內，另外檢查英文改用 m²（SVG 一處、計數列兩處）
		const courtSizeText = container.querySelector('[data-stage-id="court-size"]')?.textContent ?? "";
		expect(courtSizeText).not.toContain("\u33A1");
		expect(courtSizeText.split(tour.areaUnit).length - 1, "m² 出現次數").toBe(3);
		// 非空轉：整頁真的渲染出內容，也真的有無障礙名稱與 SVG 文字可檢查
		expect(container.textContent?.length ?? 0).toBeGreaterThan(300);
		expect(container.querySelectorAll("[aria-label]").length).toBeGreaterThan(0);
		expect(container.querySelectorAll("svg text").length).toBeGreaterThan(0);
	});

	it("英文語系的六個 stage 區域名稱為英文", async () => {
		const { container } = await renderEnglishTour();

		const stages = Array.from(container.querySelectorAll("[data-stage-id]"));
		// 以索引逐一比對，兩個 stage 的名稱互換也抓得到
		expect(stages.map((stage) => stage.getAttribute("data-stage-id"))).toEqual([
			"court-size",
			"player-growth",
			"two-bounce",
			"kitchen-violation",
			"materials-spectrum",
			"closing",
		]);
		expect(stages.map((stage) => stage.getAttribute("aria-label"))).toEqual([
			tour.courtSizeLabel,
			tour.playersLabel,
			tour.twoBounceLabel,
			tour.kitchenLabel,
			tour.materialsLabel,
			tour.closingLabel,
		]);
		expect(stages[1].getAttribute("aria-label")).toContain("Taiwan");

		// 材質三張卡依序為玻纖、碳纖、凱夫拉的名稱與說明（名稱與說明各自對應，不得對調）
		const cards = Array.from(stages[4].querySelectorAll(".grid > div")).map((card) =>
			Array.from(card.children).map((part) => part.textContent),
		);
		expect(cards).toEqual([
			[tour.fiberglassName, tour.fiberglassDesc],
			[tour.carbonName, tour.carbonDesc],
			[tour.kevlarName, tour.kevlarDesc],
		]);
	});
});
