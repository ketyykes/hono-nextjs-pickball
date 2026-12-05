import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { useRemoteHistory } from "@/hooks/useRemoteHistory";
import { useRosterStore } from "@/hooks/useRosterStore";
import type { UseRosterStoreResult } from "@/hooks/useRosterStore";
import { useSession } from "@/hooks/useSession";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { RemoteStatsContent } from "./RemoteStatsContent";

vi.mock("@/hooks/useRemoteHistory", () => ({ useRemoteHistory: vi.fn() }));
vi.mock("@/hooks/useRosterStore", () => ({ useRosterStore: vi.fn() }));
vi.mock("@/hooks/useSession", () => ({ useSession: vi.fn() }));

function mockAll(): void {
	vi.mocked(useSession).mockReturnValue({
		status: "ready",
		authEnabled: true,
		user: { id: "user-a", email: "a@example.com", name: "A" },
		refresh: vi.fn(),
	});
	vi.mocked(useRosterStore).mockReturnValue({
		players: [],
		syncStatus: "synced",
	} as unknown as UseRosterStoreResult);
	vi.mocked(useRemoteHistory).mockReturnValue({ items: [], total: 5, droppedCount: 0, syncStatus: "synced" });
}

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

describe("RemoteStatsContent 語系", () => {
	it("英文語系的雲端統計頁標題、說明與區間篩選為英文", () => {
		setTestLocale("en");
		mockAll();
		const { container } = render(<RemoteStatsContent />);

		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Player stats");
		expect(screen.getByRole("radiogroup", { name: "History period" })).not.toBeNull();
		expect(container.textContent).not.toMatch(CJK_PATTERN);
	});

	// regression guard：加入即綠
	it("中文語系的雲端統計頁標題與說明逐字不變", () => {
		setTestLocale("zh-TW");
		mockAll();
		render(<RemoteStatsContent />);

		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("球員統計");
		expect(screen.getByText("依區間排名每位球員的表現與強度消長。")).not.toBeNull();
	});
});
