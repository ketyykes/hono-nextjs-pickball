import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ActionBar } from "./ActionBar";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import en from "@/messages/en.json";

function renderBar() {
	return render(
		<ActionBar canUndo onUndo={vi.fn()} onReset={vi.fn()} onOpenRecording={vi.fn()} />,
	);
}

describe("ActionBar 英文語系", () => {
	it("英文語系的動作列與重置確認對話框為英文", async () => {
		setTestLocale("en");
		const user = userEvent.setup();
		const view = renderBar();

		const undo = screen.getByRole("button", { name: en.scoreboard.actions.undoLabel });
		const reset = screen.getByRole("button", { name: en.scoreboard.actions.resetLabel });
		const record = screen.getByRole("button", { name: en.recording.entry.label });
		expect(undo.getAttribute("aria-label")).toBe("Undo last point");
		expect(reset.getAttribute("aria-label")).toBe("Reset match");
		expect(record.getAttribute("aria-label")).toBe("Open recording");
		expect(reset.textContent).toBe(en.scoreboard.actions.reset);
		expect(record.textContent).toBe(en.recording.entry.text);
		expect(reset.textContent).toBe("Reset");
		expect(record.textContent).toBe("Record");
		expect(view.container.textContent).not.toMatch(CJK_PATTERN);

		await user.click(reset);
		const dialog = screen.getByRole("alertdialog", { name: "Reset the match?" });
		expect(within(dialog).getByText(en.scoreboard.resetDialog.description)).toBeTruthy();
		expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeTruthy();
		expect(within(dialog).getByRole("button", { name: "Reset" })).toBeTruthy();
		expect(dialog.textContent).not.toMatch(CJK_PATTERN);
	});

	it("中文語系的動作列與重置確認對話框與變更前逐字相同", async () => {
		const user = userEvent.setup();
		renderBar();

		const undo = screen.getByRole("button", { name: "撤銷上一分" });
		const reset = screen.getByRole("button", { name: "重置比賽" });
		const record = screen.getByRole("button", { name: "開啟錄影" });
		expect(undo.textContent).toBe("撤銷");
		expect(reset.textContent).toBe("重置");
		expect(record.textContent).toBe("錄影");

		await user.click(reset);
		const dialog = screen.getByRole("alertdialog", { name: "確定要重置比賽？" });
		expect(
			within(dialog).getByText("目前的分數與發球紀錄將會清空，比賽回到 0-0 起手。"),
		).toBeTruthy();
		expect(within(dialog).getByRole("button", { name: "取消" })).toBeTruthy();
		expect(within(dialog).getByRole("button", { name: "確定重置" })).toBeTruthy();
	});

	it("撤銷與重置按鈕的名稱以可見文字開頭", () => {
		// 語音控制說出畫面上的字就要能操作（WCAG 2.5.3）
		for (const [locale, undoText] of [["zh-TW", "撤銷"], ["en", "Undo"]] as const) {
			setTestLocale(locale);
			const view = renderBar();
			const [undo, reset] = within(view.container).getAllByRole("button");

			expect(undo.textContent, locale).toBe(undoText);
			for (const button of [undo, reset]) {
				const visibleText = button.textContent ?? "";
				expect(visibleText, locale).not.toBe("");
				expect(button.getAttribute("aria-label")?.startsWith(visibleText), `${locale} ${visibleText}`).toBe(true);
			}
			view.unmount();
		}
	});
});
