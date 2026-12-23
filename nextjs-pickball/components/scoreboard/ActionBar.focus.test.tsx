import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import zhTW from "@/messages/zh-TW.json";
import { ActionBar } from "./ActionBar";

const text = zhTW.scoreboard;

// 確認框開啟時頁面其他內容被設為 aria-hidden，所以關閉後才查得到重置按鈕
function resetButton(): HTMLElement {
	return screen.getByRole("button", { name: text.actions.resetLabel });
}

/** 焦點在確認框卸載後的下一個計時器才還原 */
async function expectFocusOnReset() {
	await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
	await waitFor(() => expect(document.activeElement).toBe(resetButton()));
}

describe("ActionBar 重置確認關閉後的焦點", () => {
	it("取消或確認重置後焦點回到重置按鈕", async () => {
		const user = userEvent.setup();
		const onReset = vi.fn();
		render(<ActionBar canUndo onUndo={vi.fn()} onReset={onReset} />);

		await user.click(resetButton());
		await user.click(
			within(screen.getByRole("alertdialog")).getByRole("button", { name: text.resetDialog.cancel }),
		);
		await expectFocusOnReset();
		expect(onReset).not.toHaveBeenCalled();

		await user.click(resetButton());
		await user.click(
			within(screen.getByRole("alertdialog")).getByRole("button", { name: text.resetDialog.confirm }),
		);
		await expectFocusOnReset();
		expect(onReset).toHaveBeenCalledTimes(1);
	});
});
