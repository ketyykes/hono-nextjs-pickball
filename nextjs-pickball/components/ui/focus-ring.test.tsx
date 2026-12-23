import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { buttonVariants } from "./button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./dialog";
import { Input } from "./input";
import { Select, SelectTrigger } from "./select";
import { Textarea } from "./textarea";

const BUTTON_VARIANTS = ["default", "destructive", "outline", "secondary", "ghost", "link"] as const;

// ring-<顏色>/<透明度>，前面可帶 focus-visible: 等變體；dark: 樣式已由 globals.css 停用，不檢查
const TRANSLUCENT_RING = /^(?!dark:)(?:[^:]+:)*ring-[a-z\d-]+\/\d+$/;

function slotClasses(container: HTMLElement, slot: string): string[] {
	const element = container.querySelector(`[data-slot="${slot}"]`);
	if (!element) throw new Error(`找不到 ${slot}`);
	return Array.from(element.classList);
}

describe("共用控制項的焦點框", () => {
	it("共用控制項的焦點框都是不透明的同一個顏色", () => {
		const { container } = render(
			<>
				<Input />
				<Textarea />
				<Select>
					<SelectTrigger />
				</Select>
			</>,
		);
		const controls: [string, string[]][] = [
			...BUTTON_VARIANTS.map((variant): [string, string[]] => [
				`button ${variant}`,
				buttonVariants({ variant }).split(/\s+/),
			]),
			...["input", "textarea", "select-trigger"].map((slot): [string, string[]] => [
				slot,
				slotClasses(container, slot),
			]),
		];

		for (const [name, classes] of controls) {
			expect(classes, name).toContain("focus-visible:ring-ring");
			expect(classes, name).toContain("focus-visible:ring-[3px]");
			expect(classes.filter((className) => TRANSLUCENT_RING.test(className)), name).toEqual([]);
			// 同一個狀態不可再有其他顏色，否則由樣式表的順序決定結果
			const focusColors = classes.filter((className) => /^focus-visible:ring-[a-z]/.test(className));
			expect(focusColors, name).toEqual(["focus-visible:ring-ring"]);
		}
	});

	it("對話框關閉鈕取得焦點時不淡化焦點框", () => {
		render(
			<Dialog open>
				<DialogContent>
					<DialogTitle>標題</DialogTitle>
					<DialogDescription>說明</DialogDescription>
				</DialogContent>
			</Dialog>,
		);
		const classes = slotClasses(document.body, "dialog-close");

		// 按鈕平時為 opacity-70，焦點框會跟著變淡
		expect(classes).toContain("focus:opacity-100");
		expect(classes).toContain("focus:ring-ring");
		expect(classes).toContain("focus:ring-[3px]");
	});
});
