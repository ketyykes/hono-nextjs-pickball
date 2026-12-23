import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";

import { contrastRatio } from "@/lib/matchmaker/colors";
import zhMessages from "@/messages/zh-TW.json";
import { classColor, effectiveBackground } from "@/tests/helpers/theme-colors";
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

/** `rgba(r,g,b,a)` 疊在不透明底色上的結果 */
function overlay(rgba: string, background: string): string {
	const [red, green, blue, alpha] = rgba.match(/[\d.]+/g)?.map(Number) ?? [];
	return `#${[red, green, blue]
		.map((channel, index) => {
			const below = Number.parseInt(background.slice(1 + index * 2, 3 + index * 2), 16);
			return Math.round(channel * alpha + below * (1 - alpha))
				.toString(16)
				.padStart(2, "0");
		})
		.join("")}`;
}

describe("CourtDiagram 的文字", () => {
	it("圖中文字為白色且對各底色至少 4.5:1", () => {
		const { container, getByText } = render(<CourtDiagram />);
		const texts = Array.from(container.querySelectorAll("svg text"));
		expect(texts).toHaveLength(12);
		for (const text of texts) {
			expect(text.getAttribute("fill"), text.textContent ?? "").toBe("white");
			expect(Number(text.getAttribute("font-size")), text.textContent ?? "").toBeGreaterThanOrEqual(17);
		}

		const [court, kitchen] = Array.from(container.querySelectorAll("svg rect"), (rect) => rect.getAttribute("fill") ?? "");
		const caption = getByText(zhMessages.guide.court.diagramCaption);
		for (const background of [court, overlay(kitchen, court), effectiveBackground(caption)]) {
			expect(contrastRatio("#ffffff", background), background).toBeGreaterThanOrEqual(4.5);
		}
		expect(classColor(caption, "text")).toBe("#ffffff");
	});
});
