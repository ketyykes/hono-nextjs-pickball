import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "./dialog";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";

function renderOpenDialog() {
	render(
		<Dialog open>
			<DialogContent>
				<DialogTitle>Title</DialogTitle>
				<DialogDescription>Description</DialogDescription>
				<DialogFooter showCloseButton />
			</DialogContent>
		</Dialog>,
	);
	return screen.getByRole("dialog");
}

// 右上角叉叉鈕與頁尾關閉鈕都要有名稱，且各自落在預期的位置
function expectTwoCloseButtons(dialog: HTMLElement, name: string) {
	const buttons = within(dialog).getAllByRole("button", { name });
	expect(buttons).toHaveLength(2);
	const corner = buttons.filter((button) => button.getAttribute("data-slot") === "dialog-close");
	expect(corner).toHaveLength(1);
	const footer = dialog.querySelector<HTMLElement>('[data-slot="dialog-footer"]');
	expect(footer).not.toBeNull();
	expect(within(footer as HTMLElement).getAllByRole("button", { name })).toHaveLength(1);
}

describe("Dialog 關閉鈕", () => {
	it("中文語系的對話框關閉鈕名稱為關閉", () => {
		const dialog = renderOpenDialog();

		expectTwoCloseButtons(dialog, "關閉");
		expect(within(dialog).queryAllByRole("button", { name: "Close" })).toHaveLength(0);
	});

	it("英文語系的對話框關閉鈕名稱為 Close", () => {
		setTestLocale("en");
		const dialog = renderOpenDialog();

		expectTwoCloseButtons(dialog, "Close");
		expect(dialog.textContent).not.toMatch(CJK_PATTERN);
	});
});
