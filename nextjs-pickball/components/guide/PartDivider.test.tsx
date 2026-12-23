import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToString } from "react-dom/server";
import type { HTMLMotionProps } from "motion/react";

// 只在真正的 motion.div 外包一層記錄 props，輸出仍由 motion 產生，才看得到 JavaScript 載入前的行內樣式
const capturedProps: HTMLMotionProps<"div">[] = [];

vi.mock("motion/react", async (importOriginal) => {
	const actual = await importOriginal<typeof import("motion/react")>();
	const RecordingDiv = (props: HTMLMotionProps<"div">) => {
		capturedProps.push(props);
		return <actual.motion.div {...props} />;
	};
	return { ...actual, motion: { div: RecordingDiv } };
});

import { PartDivider } from "./PartDivider";

function renderServerRoot(): Element {
	const container = document.createElement("div");
	container.innerHTML = renderToString(<PartDivider num="01" title="規則" />);
	const root = container.firstElementChild;
	if (!root) throw new Error("PartDivider 沒有輸出任何元素");
	return root;
}

describe("PartDivider 伺服器輸出", () => {
	beforeEach(() => {
		capturedProps.length = 0;
	});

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

	it("一般情況下章節分隔以 whileInView 淡入到終點且 viewport.once 為 true", () => {
		renderServerRoot();

		expect(capturedProps).toHaveLength(1);
		expect(capturedProps[0].whileInView).toEqual({ opacity: 1, y: 0 });
		expect(capturedProps[0].viewport?.once).toBe(true);
	});
});
