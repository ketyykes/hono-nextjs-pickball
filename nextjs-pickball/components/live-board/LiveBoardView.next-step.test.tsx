import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import type { LiveBoard } from "@pickball/core/api/live-board";
import enMessages from "@/messages/en.json";
import zhMessages from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { LiveBoardView, type LiveBoardViewState } from "./LiveBoardView";

// 把過場類型寫進 data 屬性，才驗得到 transitionTypes
vi.mock("next/link", () => ({
	default: ({
		transitionTypes,
		...props
	}: AnchorHTMLAttributes<HTMLAnchorElement> & { transitionTypes?: string[] }) => (
		<a {...props} data-transition={transitionTypes?.join(" ")} />
	),
}));

const zh = zhMessages.liveBoard;
const en = enMessages.liveBoard;

const BOARD: LiveBoard = {
	expiresAt: "2026-12-12T20:00:00.000Z",
	players: [],
	round: null,
	nextUp: [],
};

const UPDATED_AT = new Date("2026-12-12T08:30:45.000Z");

describe("看板頁的開場入口", () => {
	afterEach(() => {
		resetTestLocale();
	});

	it("看板有內容與連結失效時底部提供開場入口，載入中不顯示", () => {
		const states: LiveBoardViewState[] = [
			{ status: "ready", board: BOARD, updatedAt: UPDATED_AT },
			{ status: "retrying", board: BOARD, updatedAt: UPDATED_AT },
			{ status: "unavailable" },
		];
		for (const state of states) {
			const { container, unmount } = render(<LiveBoardView state={state} />);

			const links = screen.getAllByRole("link");
			expect(links).toHaveLength(1);
			expect([
				links[0].textContent,
				links[0].getAttribute("href"),
				links[0].getAttribute("data-transition"),
			]).toEqual([zh.hostOwn, "/matchmaker", "nav-forward"]);
			expect(container.firstElementChild?.lastElementChild).toBe(links[0]);
			unmount();
		}

		render(<LiveBoardView state={{ status: "loading" }} />);
		expect(screen.queryByRole("link")).toBeNull();
	});

	it("英文語系的開場入口為英文", () => {
		setTestLocale("en");
		render(<LiveBoardView state={{ status: "unavailable" }} />);

		const [link] = screen.getAllByRole("link");
		expect(link.textContent).toBe(en.hostOwn);
		expect(link.textContent).not.toMatch(CJK_PATTERN);
	});
});
