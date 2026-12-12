// components/live-board/LiveBoardView.timezone.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { LiveBoard } from "@pickball/core/api/live-board";
import { type ActualNextIntl, createNextIntlMock, getTestLocale } from "@/tests/i18n-mock";
import { LiveBoardView } from "./LiveBoardView";

// 模擬 provider 帶了與瀏覽器不同的 timeZone（例如靜態產出時取到的伺服器時區）：
// useFormatter 一律以該時區格式化，直接以 Intl 格式化的元件則不受影響。
const PROVIDER_TIME_ZONE = "Pacific/Kiritimati";

vi.mock("next-intl", async (importOriginal) => {
	const actual = await importOriginal<ActualNextIntl>();
	return {
		...createNextIntlMock(actual),
		// ActualNextIntl 只宣告 locale 選項；真實的 createFormatter 另接受 timeZone
		useFormatter: () =>
			(actual.createFormatter as (options: { locale: string; timeZone: string }) => unknown)({
				locale: getTestLocale(),
				timeZone: PROVIDER_TIME_ZONE,
			}),
	};
});

const BOARD: LiveBoard = {
	expiresAt: "2026-12-12T20:00:00.000Z",
	players: [{ name: "王小明", colorFrom: "#0E6B63", colorTo: "#134E4A" }],
	round: null,
	nextUp: [{ players: [0], outlook: "unknown" }],
};

const UPDATED_AT = new Date("2026-12-12T08:30:45.000Z");

describe("LiveBoardView 更新時間", () => {
	it("更新於的時間以瀏覽器本地時區顯示，不受 provider 的 timeZone 影響", () => {
		render(<LiveBoardView state={{ status: "ready", board: BOARD, updatedAt: UPDATED_AT }} />);

		const expected = new Intl.DateTimeFormat(getTestLocale(), {
			hour: "2-digit",
			minute: "2-digit",
			second: "2-digit",
			hourCycle: "h23",
		}).format(UPDATED_AT);
		const inProviderZone = new Intl.DateTimeFormat(getTestLocale(), {
			hour: "2-digit",
			minute: "2-digit",
			second: "2-digit",
			hourCycle: "h23",
			timeZone: PROVIDER_TIME_ZONE,
		}).format(UPDATED_AT);
		// 前提：兩個時區的顯示不同，否則本測試無法區分
		expect(inProviderZone).not.toBe(expected);

		const line = screen.getByText((content) => content.includes(expected) || content.includes(inProviderZone));
		expect(line.textContent).toContain(expected);
		expect(line.textContent).not.toContain(inProviderZone);
	});
});
