import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { LocalFallbackBanner } from "./LocalFallbackBanner";
import { useSession } from "@/hooks/useSession";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";

vi.mock("@/hooks/useSession", () => ({
	useSession: vi.fn(),
}));

describe("LocalFallbackBanner 英文語系", () => {
	beforeEach(() => {
		setTestLocale("en");
	});

	afterEach(() => {
		vi.mocked(useSession).mockReset();
	});

	it("英文語系的本機備援提示為英文", () => {
		vi.mocked(useSession).mockReturnValue({
			status: "loading",
			localFallback: true,
			hydrated: true,
			refresh: vi.fn(),
		});
		const { container } = render(<LocalFallbackBanner />);
		const notice = screen.getByRole("status").textContent ?? "";
		expect(notice).toBe(en.localFallback.notice);
		expect(notice).not.toMatch(CJK_PATTERN);
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});
});
