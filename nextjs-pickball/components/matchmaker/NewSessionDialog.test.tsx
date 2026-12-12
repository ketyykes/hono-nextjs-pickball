// components/matchmaker/NewSessionDialog.test.tsx
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import zhTW from "@/messages/zh-TW.json";
import { NewSessionDialog } from "./NewSessionDialog";

const text = zhTW.matchStage.newSession;

afterEach(() => {
	cleanup();
});

describe("NewSessionDialog", () => {
	it("無法開新球聚時按鈕停用並顯示說明", async () => {
		const user = userEvent.setup();
		const onConfirm = vi.fn();
		const { rerender } = render(<NewSessionDialog disabled={true} onConfirm={onConfirm} />);

		const button = screen.getByRole("button", { name: text.trigger }) as HTMLButtonElement;
		expect(button.disabled).toBe(true);
		expect(screen.getByText(text.disabledHint)).not.toBeNull();

		await user.click(button);
		expect(screen.queryByRole("alertdialog")).toBeNull();

		rerender(<NewSessionDialog disabled={false} onConfirm={onConfirm} />);
		expect((screen.getByRole("button", { name: text.trigger }) as HTMLButtonElement).disabled).toBe(false);
		expect(screen.queryByText(text.disabledHint)).toBeNull();
	});

	it("確認後才呼叫開新球聚，取消則不呼叫", async () => {
		const user = userEvent.setup();
		const onConfirm = vi.fn();
		render(<NewSessionDialog disabled={false} onConfirm={onConfirm} />);

		await user.click(screen.getByRole("button", { name: text.trigger }));
		const dialog = await screen.findByRole("alertdialog");
		expect(within(dialog).getByText(text.title)).not.toBeNull();
		expect(within(dialog).getByText(text.description)).not.toBeNull();

		await user.click(within(dialog).getByRole("button", { name: text.cancel }));
		await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
		expect(onConfirm).not.toHaveBeenCalled();

		await user.click(screen.getByRole("button", { name: text.trigger }));
		const reopened = await screen.findByRole("alertdialog");
		await user.click(within(reopened).getByRole("button", { name: text.confirm }));
		expect(onConfirm).toHaveBeenCalledTimes(1);
	});
});
