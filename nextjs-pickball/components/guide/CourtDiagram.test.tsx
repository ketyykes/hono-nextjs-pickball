import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";

import zhMessages from "@/messages/zh-TW.json";
import { CourtDiagram } from "./CourtDiagram";

const NET_Y = 340;
const CENTER_LINE_X = 200;
const { diagramLeftServiceCourt: LEFT, diagramRightServiceCourt: RIGHT } = zhMessages.guide.court;

type Half = "upper" | "lower";

// 取某半場內文字等於標籤者的 x；必須恰好一個，避免標籤遺漏或重複時仍通過
function getLabelX(container: HTMLElement, label: string, half: Half): number {
	const matches = Array.from(container.querySelectorAll("svg text")).filter((element) => {
		const isLower = Number(element.getAttribute("y")) > NET_Y;
		return element.textContent === label && isLower === (half === "lower");
	});
	expect(matches, `${half} 的「${label}」`).toHaveLength(1);
	return Number(matches[0].getAttribute("x"));
}

// 左右以該半場球員面向球網的方向為準（規則書圖 3-1）
describe("CourtDiagram 發球區標籤", () => {
	it("下半場的右發球區在中線右側、左發球區在左側", () => {
		const { container } = render(<CourtDiagram />);
		expect(getLabelX(container, RIGHT, "lower")).toBeGreaterThan(CENTER_LINE_X);
		expect(getLabelX(container, LEFT, "lower")).toBeLessThan(CENTER_LINE_X);
	});

	it("上半場面向球網時左右相反，同名發球區互為對角", () => {
		const { container } = render(<CourtDiagram />);
		expect(getLabelX(container, RIGHT, "upper")).toBeLessThan(CENTER_LINE_X);
		expect(getLabelX(container, LEFT, "upper")).toBeGreaterThan(CENTER_LINE_X);
	});
});
