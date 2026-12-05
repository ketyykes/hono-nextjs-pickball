import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import MatchmakerHistoryPage from "./page";

// 本檔只驗證頁面層的標題與說明，不驗證內容元件
vi.mock("@/components/matchmaker/HistoryModeSwitch", () => ({
	HistoryModeSwitch: () => <div data-testid="history-mode-switch-stub" />,
}));

beforeEach(() => {
	setTestLocale("en");
});

afterEach(() => {
	cleanup();
});

describe("歷史頁 英文語系", () => {
	it("英文語系的歷史頁標題與說明為英文", async () => {
		render(await MatchmakerHistoryPage({ params: Promise.resolve({ locale: "en" }) }));

		const heading = screen.getByRole("heading", { level: 1 });
		expect(heading.textContent).toBe("Match history");
		expect(heading.textContent).toBe(enMessages.matchmakerHistory.page.title);
		const description = screen.getByText(enMessages.matchmakerHistory.page.description);
		expect(description.textContent).toBe("Review completed matches and rating changes.");
		expect(description.textContent).not.toMatch(CJK_PATTERN);
		expect(screen.getByTestId("history-mode-switch-stub")).not.toBeNull();
	});

	// regression guard：加入即綠。字面量取自搬移前的 page.tsx（main 分支），
	// 這個 key 沒有其他測試斷言其中文
	it("中文語系的歷史頁標題與說明逐字維持原句", async () => {
		setTestLocale("zh-TW");
		render(await MatchmakerHistoryPage({ params: Promise.resolve({ locale: "zh-TW" }) }));

		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("對戰歷史");
		expect(screen.getByText("檢視已完成的對戰紀錄與分數變化。")).not.toBeNull();
		expect(zhMessages.matchmakerHistory.page.title).toBe("對戰歷史");
		expect(zhMessages.matchmakerHistory.page.description).toBe("檢視已完成的對戰紀錄與分數變化。");
	});
});
