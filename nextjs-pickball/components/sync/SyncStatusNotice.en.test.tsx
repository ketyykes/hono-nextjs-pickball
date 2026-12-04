import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { SyncStatusNotice } from "./SyncStatusNotice";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";

// 只替換 chooseLocalFallback，其餘匯出沿用真實實作
vi.mock("@/lib/auth/session-store", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/auth/session-store")>()),
	chooseLocalFallback: vi.fn(),
}));

describe("SyncStatusNotice 英文語系", () => {
	beforeEach(() => {
		setTestLocale("en");
	});

	it("英文語系的同步提示與先用這台裝置的資料按鈕為英文", () => {
		const loading = render(<SyncStatusNotice status="loading" />);
		expect(screen.getByRole("status").textContent).toBe("Loading cloud data…");
		loading.unmount();

		const pending = render(<SyncStatusNotice status="pending" />);
		expect(screen.getByRole("status").textContent).toBe("Loading data…");
		pending.unmount();

		const unavailable = render(<SyncStatusNotice status="unavailable" />);
		expect(screen.getByRole("status").textContent).toBe(
			"Couldn't load cloud data. Please refresh the page.",
		);
		expect(screen.getByRole("button", { name: "Use data on this device for now" })).toBeTruthy();
		expect(unavailable.container.textContent).not.toMatch(CJK_PATTERN);
	});
});
