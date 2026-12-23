import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { RollCallDialog } from "./RollCallDialog";

describe("貼上接龍點名的開團文入口", () => {
	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("貼上文字的步驟提供開團文連結，預覽時不顯示", () => {
		for (const [locale, { rollCall }] of [["zh-TW", zh.players], ["en", en.players]] as const) {
			setTestLocale(locale);
			render(<RollCallDialog players={[]} onApply={vi.fn()} />);
			fireEvent.click(screen.getByRole("button", { name: rollCall.trigger }));
			expect(screen.getByRole("link", { name: rollCall.signupPostLink }).getAttribute("href"), locale).toBe("/signup-post");

			fireEvent.change(screen.getByLabelText(rollCall.textLabel), { target: { value: "1. Amy" } });
			fireEvent.click(screen.getByRole("button", { name: rollCall.preview }));
			expect(screen.queryByRole("link", { name: rollCall.signupPostLink }), locale).toBeNull();
			cleanup();
		}
	});
});
