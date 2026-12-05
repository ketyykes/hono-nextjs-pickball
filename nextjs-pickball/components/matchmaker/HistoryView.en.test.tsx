import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { HISTORY_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import enMessages from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { HistoryView } from "./HistoryView";

const history = enMessages.matchmakerHistory;

function entryAt(playedAt: Date, matchId: string) {
	return {
		format: "singles",
		matchId,
		courtNumber: 1,
		playedAt: playedAt.toISOString(),
		teamA: { rating: 3, players: [{ id: "p1", name: "Amy", ratingBefore: 3, ratingAfter: 3.2 }] },
		teamB: { rating: 3, players: [{ id: "p2", name: "Ben", ratingBefore: 3, ratingAfter: 2.8 }] },
		scoreA: 11,
		scoreB: 4,
		winner: "teamA",
	};
}

function todayEntry() {
	const now = new Date();
	return entryAt(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 0, 0), "today-1");
}

// 遠古紀錄只會落在「更早」區間，其餘四個區間皆為空
function ancientEntry() {
	return entryAt(new Date(2020, 0, 15, 10, 0, 0), "ancient-1");
}

function seed(entries: unknown[]): void {
	localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify({ version: 1, entries }));
}

function emptyRangeText(): string {
	return screen.getByTestId("empty-history-range").textContent ?? "";
}

beforeEach(() => {
	localStorage.clear();
});

afterEach(() => {
	cleanup();
	localStorage.clear();
});

describe("HistoryView 英文語系", () => {
	it("英文語系的區間篩選、空狀態與損毀提示為英文", async () => {
		setTestLocale("en");
		const user = userEvent.setup();
		seed([{ broken: 1 }, ancientEntry()]);
		const { container } = render(<HistoryView />);

		expect(screen.getByRole("radiogroup", { name: "History period" })).not.toBeNull();
		expect(screen.getAllByRole("radio").map((radio) => radio.textContent)).toEqual([
			"Today",
			"This week",
			"This month",
			"Last month",
			"Earlier",
		]);

		// 損毀提示：1 筆為單數，且為 role="alert"
		expect(screen.getByRole("alert").textContent).toBe(
			"1 damaged history record was skipped. Other records are not affected.",
		);

		// 各區間的空狀態逐一對應，不得錯置
		expect(emptyRangeText()).toBe(history.empty.today);
		const rangeKeys = [
			["This week", history.empty.thisWeek],
			["This month", history.empty.thisMonth],
			["Last month", history.empty.lastMonth],
		] as const;
		for (const [name, text] of rangeKeys) {
			await user.click(screen.getByRole("radio", { name }));
			expect(emptyRangeText()).toBe(text);
		}
		expect(history.empty.today).toBe("No match records today.");
		expect(history.empty.thisWeek).toBe("No match records this week.");
		expect(history.empty.thisMonth).toBe("No match records this month.");
		expect(history.empty.lastMonth).toBe("No match records last month.");

		// 「更早」有遠古紀錄，顯示卡片而非空狀態
		await user.click(screen.getByRole("radio", { name: "Earlier" }));
		expect(screen.queryByTestId("empty-history-range")).toBeNull();
		expect(screen.getByTestId("history-record-ancient-1")).not.toBeNull();
		expect(container.textContent?.replace(/Amy|Ben/g, "")).not.toMatch(CJK_PATTERN);

		// 更早為空：今日有紀錄時
		cleanup();
		localStorage.clear();
		seed([todayEntry()]);
		render(<HistoryView />);
		await user.click(screen.getByRole("radio", { name: "Earlier" }));
		expect(emptyRangeText()).toBe(history.empty.earlier);
		expect(history.empty.earlier).toBe("No earlier match records.");

		// 完全沒有紀錄：引導型空狀態
		cleanup();
		localStorage.clear();
		const { container: noneContainer } = render(<HistoryView />);
		expect(screen.getByTestId("empty-history").textContent).toBe(`${history.empty.none}${history.empty.noneHint}`);
		expect(noneContainer.textContent).not.toMatch(CJK_PATTERN);

		// 損毀提示的複數分支
		cleanup();
		localStorage.clear();
		seed([{ broken: 1 }, { broken: 2 }, todayEntry()]);
		render(<HistoryView />);
		expect(screen.getByRole("alert").textContent).toBe(
			"2 damaged history records were skipped. Other records are not affected.",
		);
	});

	// regression guard：加入即綠。中文區間、空狀態與損毀提示逐字不變
	it("中文語系的區間篩選、各區間空狀態與損毀提示逐字不變", async () => {
		setTestLocale("zh-TW");
		const user = userEvent.setup();
		seed([{ broken: 1 }, ancientEntry()]);
		render(<HistoryView />);

		expect(screen.getByRole("radiogroup", { name: "歷史區間" })).not.toBeNull();
		expect(screen.getAllByRole("radio").map((radio) => radio.textContent)).toEqual([
			"今日",
			"本週",
			"本月",
			"上月",
			"更早",
		]);
		expect(screen.getByRole("alert").textContent).toBe("有 1 筆損毀的歷史紀錄已略過，其餘歷史紀錄不受影響。");

		expect(emptyRangeText()).toBe("今日目前沒有任何對戰紀錄。");
		await user.click(screen.getByRole("radio", { name: "本週" }));
		expect(emptyRangeText()).toBe("本週目前沒有任何對戰紀錄。");
		await user.click(screen.getByRole("radio", { name: "本月" }));
		expect(emptyRangeText()).toBe("本月目前沒有任何對戰紀錄。");
		await user.click(screen.getByRole("radio", { name: "上月" }));
		expect(emptyRangeText()).toBe("上月沒有任何對戰紀錄。");

		cleanup();
		localStorage.clear();
		seed([{ broken: 1 }, { broken: 2 }, todayEntry()]);
		render(<HistoryView />);
		expect(screen.getByRole("alert").textContent).toBe("有 2 筆損毀的歷史紀錄已略過，其餘歷史紀錄不受影響。");
		await user.click(screen.getByRole("radio", { name: "更早" }));
		expect(emptyRangeText()).toBe("沒有更早的對戰紀錄。");

		cleanup();
		localStorage.clear();
		render(<HistoryView />);
		expect(screen.getByTestId("empty-history").textContent).toBe(
			"還沒有任何對戰紀錄完成對戰後才會有紀錄，請先前往對戰頁安排比賽。",
		);
	});

	// regression guard：加入即綠。HistoryView 在 effect 才讀紀錄，日期格式化因此不會進入 SSR 路徑
	it("伺服器輸出不含依時區格式化的對戰時間", () => {
		setTestLocale("en");
		seed([todayEntry()]);

		const serverHtml = renderToString(<HistoryView />);

		expect(serverHtml).toContain('data-sync-status="pending"');
		expect(serverHtml).not.toContain("<time");
		expect(serverHtml).not.toContain("Amy");
	});
});
