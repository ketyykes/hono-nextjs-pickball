// components/matchmaker/NewSessionDialog.en.test.tsx
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { NewSessionDialog } from "./NewSessionDialog";

const text = en.matchStage.newSession;

beforeEach(() => {
	setTestLocale("en");
});

afterEach(() => {
	cleanup();
});

describe("NewSessionDialog 英文語系", () => {
	it("英文介面的開新球聚按鈕與確認框顯示英文文案", async () => {
		const user = userEvent.setup();
		const { container, rerender } = render(<NewSessionDialog disabled={true} onConfirm={() => {}} />);

		expect(screen.getByRole("button", { name: text.trigger })).not.toBeNull();
		expect(screen.getByText(text.disabledHint)).not.toBeNull();
		expect(container.textContent).not.toMatch(CJK_PATTERN);

		rerender(<NewSessionDialog disabled={false} onConfirm={() => {}} />);
		await user.click(screen.getByRole("button", { name: text.trigger }));

		const dialog = await screen.findByRole("alertdialog");
		expect(within(dialog).getByText(text.title)).not.toBeNull();
		expect(within(dialog).getByText(text.description)).not.toBeNull();
		expect(within(dialog).getByRole("button", { name: text.cancel })).not.toBeNull();
		expect(within(dialog).getByRole("button", { name: text.confirm })).not.toBeNull();
		expect(dialog.textContent).not.toMatch(CJK_PATTERN);
	});
});
