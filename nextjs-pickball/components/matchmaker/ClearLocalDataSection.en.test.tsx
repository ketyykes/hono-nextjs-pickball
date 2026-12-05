// components/matchmaker/ClearLocalDataSection.en.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import enMessages from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { ClearLocalDataSection } from "./ClearLocalDataSection";

const clear = enMessages.matchmakerData.clear;

beforeEach(() => {
	setTestLocale("en");
});

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

describe("ClearLocalDataSection 英文語系", () => {
	it("英文語系的清除本機資料區塊與確認對話框為英文", async () => {
		const user = userEvent.setup();
		const { container } = render(<ClearLocalDataSection />);

		expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(clear.title);
		expect(container.textContent).toContain(clear.description);
		expect(container.textContent).not.toMatch(CJK_PATTERN);

		await user.click(screen.getByRole("button", { name: clear.trigger }));

		const dialog = await screen.findByRole("alertdialog");
		expect(within(dialog).getByText(clear.dialogTitle)).not.toBeNull();
		expect(within(dialog).getByText(clear.dialogDescription)).not.toBeNull();
		expect(within(dialog).getByRole("button", { name: "Cancel" })).not.toBeNull();
		expect(within(dialog).getByRole("button", { name: "Clear" })).not.toBeNull();
		expect(dialog.textContent).not.toMatch(CJK_PATTERN);
	});
});
