import { afterEach, describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import enMessages from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import HomePage from "./page";

const guide = enMessages.guide;

/** 取出字串內所有連續的中日韓字元片段，失敗訊息才看得出是哪些字 */
function cjkFragments(text: string): string[] {
	const pattern = new RegExp(`${CJK_PATTERN.source}+`, "gu");
	return Array.from(new Set(text.match(pattern) ?? []));
}

async function renderEnglishHome() {
	setTestLocale("en");
	return render(await HomePage({ params: Promise.resolve({ locale: "en" }) }));
}

describe("首頁（英文語系）", () => {
	afterEach(() => {
		resetTestLocale();
	});

	it("英文語系的首頁文字與無障礙名稱不含中日韓字元", async () => {
		const { container } = await renderEnglishHome();

		const violations: string[] = [];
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
		// 非空轉：整頁真的渲染出內容，也真的有無障礙名稱可檢查
		expect(container.textContent?.length ?? 0).toBeGreaterThan(1000);
		expect(container.querySelectorAll("[aria-label]").length).toBeGreaterThan(0);
	});

	it("英文語系的首頁顯示英文的 Part 標題與頁尾", async () => {
		const { container } = await renderEnglishHome();

		// 三個 Part 標題與結論標題依序為 h2；Part 標題上方是兩位數編號
		const headings = Array.from(container.querySelectorAll("h2"));
		expect(headings.map((heading) => heading.textContent)).toEqual([
			guide.part01Title,
			guide.part02Title,
			guide.part03Title,
			guide.conclusion.title,
		]);
		expect(headings.slice(0, 3).map((heading) => heading.previousElementSibling?.textContent)).toEqual([
			"01",
			"02",
			"03",
		]);

		expect(container.querySelector("footer")?.textContent).toBe(guide.footer);

		// 結論三張卡的標題依序為英文翻譯
		const conclusionCardTitles = Array.from(
			container.querySelectorAll("h2")[3].parentElement?.querySelectorAll(".grid > div > div:nth-child(2)") ?? [],
		).map((title) => title.textContent);
		expect(conclusionCardTitles).toEqual([
			guide.conclusion.serveTitle,
			guide.conclusion.bounceTitle,
			guide.conclusion.kitchenTitle,
		]);

		// Part 01 五段的標題取自英文翻譯
		const sectionTitles = {
			court: guide.court.title,
			serve: guide.serve.title,
			scoring: guide.scoring.title,
			fouls: guide.fouls.title,
			kitchen: guide.kitchen.title,
		};
		for (const [id, title] of Object.entries(sectionTitles)) {
			expect(container.querySelector(`section#${id} h3`)?.textContent, `#${id} 的標題`).toBe(title);
		}

		// 球場示意圖的無障礙名稱與圖中文字
		const diagram = container.querySelector('#court svg[role="img"]');
		expect(diagram?.getAttribute("aria-label")).toBe(guide.court.diagramLabel);
		const diagramTexts = Array.from(container.querySelectorAll("#court svg text")).map(
			(text) => text.textContent,
		);
		for (const expected of [
			guide.court.diagramNet,
			guide.court.diagramKitchen,
			guide.court.diagramLeftServiceCourt,
			guide.court.diagramRightServiceCourt,
			guide.court.diagramBaseline,
		]) {
			expect(diagramTexts).toContain(expected);
		}
	});
});
