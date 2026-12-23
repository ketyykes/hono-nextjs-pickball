import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import { Hero } from "./Hero";

// 直接檢查伺服器輸出，不 mock motion，才看得到 JavaScript 載入前的行內樣式
function renderServerHtml(): HTMLDivElement {
	const container = document.createElement("div");
	container.innerHTML = renderToString(<Hero />);
	return container;
}

// 首屏進場項目：行內樣式帶 translateY 的元素
function findEnteringItems(container: HTMLElement): Element[] {
	return Array.from(container.querySelectorAll('[style*="translateY"]'));
}

describe("Hero 伺服器輸出", () => {
	it("伺服器輸出的首屏內容不帶 opacity 0", () => {
		const container = renderServerHtml();

		const headings = container.querySelectorAll("h1");
		expect(headings).toHaveLength(1);
		expect(headings[0].textContent).toBe("匹克球新手完全入門");

		const transparent = Array.from(container.querySelectorAll("[style]"))
			.filter((element) => /opacity:\s*0(?![.\d])/.test(element.getAttribute("style") ?? ""))
			.map((element) => element.tagName.toLowerCase());
		expect(transparent, `帶 opacity:0 的元素：${transparent.join(", ")}`).toEqual([]);
	});

	it("首屏五個項目以短距位移為進場起點", () => {
		const items = findEnteringItems(renderServerHtml()).filter((element) =>
			element.getAttribute("style")?.includes("translateY(20px)"),
		);

		expect(items).toHaveLength(5);
	});

	it("首屏五個進場項目在減少動態時固定於終點位置", () => {
		const items = findEnteringItems(renderServerHtml());

		expect(items).toHaveLength(5);
		for (const item of items) {
			expect(item.classList).toContain("motion-reduce:transform-none!");
		}
	});

	it("裝飾用的向下箭頭不攔截點擊", () => {
		const arrows = renderServerHtml().querySelectorAll(".animate-bounce-down");

		expect(arrows).toHaveLength(1);
		expect(arrows[0].classList).toContain("pointer-events-none");
	});

	it("首屏內容下方保留向下箭頭的空間", () => {
		const layer = renderServerHtml().querySelector("h1")?.closest(".min-h-screen.flex");

		expect(layer).toBeTruthy();
		expect(layer?.classList).toContain("pb-20");
	});

	it("寬度小於 375px 時不顯示浮球", () => {
		const balls = renderServerHtml().querySelectorAll(".animate-float-ball");

		expect(balls).toHaveLength(1);
		expect(balls[0].classList).toContain("max-[375px]:hidden");
	});
});
