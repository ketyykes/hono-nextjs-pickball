// components/live-board/LiveBoardView.en.test.tsx
import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { LiveBoard } from "@pickball/core/api/live-board";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { LiveBoardView } from "./LiveBoardView";

const t = en.liveBoard;
const UPDATED_AT = new Date("2026-12-12T08:30:45.000Z");

const BOARD: LiveBoard = {
	expiresAt: "2026-12-12T20:00:00.000Z",
	players: [
		{ name: "Alex", colorFrom: "#0E6B63", colorTo: "#134E4A" },
		{ name: "Blair", colorFrom: "#7C3AED", colorTo: "#4C1D95" },
		{ name: "Casey", colorFrom: "#DB2777", colorTo: "#831843" },
		{ name: null, colorFrom: null, colorTo: null },
		{ name: "Drew", colorFrom: "#0891B2", colorTo: "#155E75" },
		{ name: "Emery", colorFrom: "#BE123C", colorTo: "#881337" },
	],
	round: {
		roundNumber: 2,
		matches: [
			{
				courtNumber: 1,
				status: "completed",
				teams: [[0, 1], [2, 3]],
				score: { teamA: 11, teamB: 7 },
				winner: "teamA",
			},
			{
				courtNumber: 2,
				status: "completed",
				teams: [[4], [5]],
				score: { teamA: 8, teamB: 8 },
				winner: "draw",
			},
		],
		resting: [],
	},
	nextUp: [
		{ players: [4], outlook: "play" },
		{ players: [0, 1], outlook: "partial" },
		{ players: [2], outlook: "rest" },
	],
};

describe("LiveBoardView 英文語系", () => {
	it("英文看板顯示英文文案且不含中日韓字元", () => {
		setTestLocale("en");

		const ready = render(
			<LiveBoardView state={{ status: "retrying", board: BOARD, updatedAt: UPDATED_AT }} />,
		);
		expect(screen.getByRole("heading", { level: 1, name: t.heading })).toBeTruthy();
		expect(screen.getByText(t.intro)).toBeTruthy();
		expect(screen.getByRole("heading", { name: "Round 2" })).toBeTruthy();
		expect(screen.getByRole("region", { name: "Court 1" })).toBeTruthy();
		expect(screen.getByRole("region", { name: t.nextUp.title })).toBeTruthy();
		expect(screen.getByText(t.leftRoster)).toBeTruthy();
		expect(screen.getByText(t.win)).toBeTruthy();
		expect(screen.getByText(t.draw)).toBeTruthy();
		expect(screen.getByText(t.retrying)).toBeTruthy();
		expect(screen.getByText(t.restingNone)).toBeTruthy();
		const nextUp = screen.getByRole("region", { name: t.nextUp.title });
		for (const label of [t.nextUp.play, t.nextUp.partial, t.nextUp.rest]) {
			expect(within(nextUp).getByText(label)).toBeTruthy();
		}
		expect(ready.container.textContent ?? "").not.toMatch(CJK_PATTERN);
		ready.unmount();

		const noRound = render(
			<LiveBoardView
				state={{
					status: "ready",
					board: { ...BOARD, round: null, nextUp: [{ players: [0], outlook: "unknown" }] },
					updatedAt: UPDATED_AT,
				}}
			/>,
		);
		expect(screen.getByText(t.noRound)).toBeTruthy();
		expect(screen.getByText(t.nextUp.unknown)).toBeTruthy();
		expect(noRound.container.textContent ?? "").not.toMatch(CJK_PATTERN);
		noRound.unmount();

		const unavailable = render(<LiveBoardView state={{ status: "unavailable" }} />);
		expect(screen.getByText(t.unavailableTitle)).toBeTruthy();
		expect(screen.getByText(t.unavailableBody)).toBeTruthy();
		expect(unavailable.container.textContent ?? "").not.toMatch(CJK_PATTERN);
	});
});
