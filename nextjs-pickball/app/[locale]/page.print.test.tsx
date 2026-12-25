import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { tocItems } from "@/data/guide/tocItems";
import zhTW from "@/messages/zh-TW.json";
import HomePage from "./page";

const guide = zhTW.guide;

async function renderHome(): Promise<HTMLElement> {
	const { container } = render(await HomePage({ params: Promise.resolve({ locale: "zh-TW" }) }));
	return container;
}

function printValue(element: Element | null | undefined): string | null {
	return element?.getAttribute("data-print") ?? null;
}

/** 首屏：主標題所在的 section */
function heroOf(container: HTMLElement): HTMLElement {
	const hero = container.querySelector("h1")?.closest("section");
	if (!hero) throw new Error("找不到首屏");
	return hero;
}

function h2WithText(container: HTMLElement, text: string): HTMLHeadingElement {
	const heading = Array.from(container.querySelectorAll("h2")).find((item) => item.textContent === text);
	if (!heading) throw new Error(`找不到標題「${text}」`);
	return heading;
}

function isHiddenInPrint(element: Element): boolean {
	return element.closest('[data-print="hide"]') !== null;
}

describe("首頁的列印標記", () => {
	it("首頁根元素、13 段指南與三個章節分隔都帶列印標記", async () => {
		const container = await renderHome();

		expect(printValue(container.firstElementChild)).toBe("guide");

		expect(tocItems).toHaveLength(13);
		for (const { id } of tocItems) {
			const section = container.querySelector(`#${id}`);
			expect(printValue(section), `#${id}`).toBe("guide-section");
			expect(printValue(section?.firstElementChild), `#${id} 的標題區`).toBe("guide-heading");
			expect(section?.firstElementChild?.querySelector("h3"), `#${id} 的標題`).not.toBeNull();
		}

		for (const title of [guide.part01Title, guide.part02Title, guide.part03Title]) {
			expect(printValue(h2WithText(container, title).parentElement), title).toBe("guide-divider");
		}
	});

	it("目錄列、首屏裝飾與操作入口標為列印時隱藏", async () => {
		const container = await renderHome();
		const hero = heroOf(container);

		const tocNav = container.querySelector('a[href="#court"]')?.closest("nav");
		expect(tocNav && isHiddenInPrint(tocNav), "目錄列").toBe(true);

		const decorations = Array.from(hero.querySelectorAll("[aria-hidden]"));
		expect(decorations.length).toBeGreaterThanOrEqual(4);
		for (const decoration of decorations) {
			expect(isHiddenInPrint(decoration), decoration.outerHTML.slice(0, 120)).toBe(true);
		}

		const tourLink = hero.querySelector('a[href="/tour"]');
		expect(tourLink && isHiddenInPrint(tourLink), "/tour").toBe(true);

		const conclusionHeading = h2WithText(container, guide.conclusion.title);
		const conclusion = conclusionHeading.closest("section");
		for (const href of ["/quiz", "/scoreboard", "/matchmaker", "/tools"]) {
			const link = conclusion?.querySelector(`a[href="${href}"]`);
			expect(link && isHiddenInPrint(link), href).toBe(true);
		}

		// 反向確認：沒有把整塊內容一起藏掉
		expect(isHiddenInPrint(hero.querySelector("h1")!)).toBe(false);
		expect(isHiddenInPrint(conclusionHeading)).toBe(false);
	});

	it("深底區塊、卡片與球場圖都帶列印標記", async () => {
		const container = await renderHome();

		expect(printValue(heroOf(container))).toBe("guide-ink");
		expect(printValue(h2WithText(container, guide.conclusion.title).closest("section"))).toBe("guide-ink");

		const headerRows = Array.from(container.querySelectorAll("thead tr"));
		expect(headerRows.map(printValue)).toEqual(Array(4).fill("guide-ink"));

		// 檢查首頁每一張卡片，新增卡片卻漏標時才會轉紅
		const cards = Array.from(container.querySelectorAll('[data-slot="card"]'));
		expect(cards).toHaveLength(17);
		expect(cards.filter((card) => printValue(card) === "guide-ink")).toHaveLength(2);
		expect(cards.filter((card) => printValue(card) === "guide-block")).toHaveLength(15);

		const brandCards = Array.from(container.querySelectorAll('#brands [data-slot="card"]'));
		expect(brandCards).toHaveLength(6);
		const brandGrids = new Set(brandCards.map((card) => card.parentElement));
		expect(brandGrids.size).toBe(1);
		expect(printValue([...brandGrids][0])).toBe("guide-cards");

		const diagram = container.querySelector(`svg[aria-label="${guide.court.diagramLabel}"]`);
		expect(diagram?.closest('[data-print="guide-figure"]') ?? null).not.toBeNull();
	});
});
