import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import { PartDivider } from "./PartDivider";

// 直接檢查伺服器輸出，不 mock motion，才看得到 JavaScript 載入前的行內樣式
function renderServerRoot(): Element {
	const container = document.createElement("div");
	container.innerHTML = renderToString(<PartDivider num="01" title="規則" />);
	const root = container.firstElementChild;
	if (!root) throw new Error("PartDivider 沒有輸出任何元素");
	return root;
}

describe("PartDivider 伺服器輸出", () => {
	it("減少動態時章節分隔固定於終點狀態", () => {
		const root = renderServerRoot();

		expect(root.classList).toContain("motion-reduce:transform-none!");
		expect(root.classList).toContain("motion-reduce:opacity-100!");
	});

	it("一般情況下章節分隔以透明與位移為淡入起點", () => {
		const root = renderServerRoot();
		const style = root.getAttribute("style") ?? "";

		expect(style).toMatch(/opacity:\s*0(?![.\d])/);
		expect(style).toContain("translateY(24px)");
		expect(root.querySelector("h2")?.textContent).toBe("規則");
	});
});
