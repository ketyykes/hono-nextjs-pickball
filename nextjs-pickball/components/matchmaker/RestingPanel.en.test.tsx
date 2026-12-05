// components/matchmaker/RestingPanel.en.test.tsx
import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { createTranslator } from "next-intl";
import { RestingPanel } from "./RestingPanel";
import type { Player } from "@pickball/core/matchmaker/types";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";

const tResting = createTranslator({ locale: "en", messages: en, namespace: "matchStage.resting" });

function buildPlayer(overrides: Partial<Player> = {}): Player {
	return {
		id: "p1",
		name: "Alex",
		gender: "male",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-08-23T00:00:00.000Z",
		...overrides,
	};
}

describe("RestingPanel 英文語系", () => {
	it("英文語系下休息次數以英文單複數呈現", () => {
		setTestLocale("en");
		const { container } = render(
			<RestingPanel
				resting={[
					buildPlayer({ id: "p1", name: "Alex", restCount: 1 }),
					buildPlayer({ id: "p2", name: "Blair", restCount: 3 }),
					buildPlayer({ id: "p3", name: "Casey", restCount: 0 }),
				]}
				hasActivePlayers={true}
			/>,
		);

		const one = tResting("restCount", { count: 1 });
		const many = tResting("restCount", { count: 3 });
		const zero = tResting("restCount", { count: 0 });
		expect(within(screen.getByTestId("resting-player-p1")).getByText(one)).toBeTruthy();
		expect(within(screen.getByTestId("resting-player-p2")).getByText(many)).toBeTruthy();
		expect(within(screen.getByTestId("resting-player-p3")).getByText(zero)).toBeTruthy();
		// one 與 other 兩個分支的名詞形式不同。
		expect(one).not.toBe(many);
		expect(one).toContain("time");
		expect(one).not.toContain("times");
		expect(many).toContain("times");
		expect(zero).toContain("times");
		expect(container.textContent ?? "").not.toMatch(CJK_PATTERN);
	});

	it("英文語系下休息名單為空時區分全員出場與全員暫停出場的英文文案", () => {
		setTestLocale("en");
		const allPlaying = render(<RestingPanel resting={[]} hasActivePlayers={true} />);
		expect(allPlaying.getByText(en.matchStage.resting.allPlaying)).toBeTruthy();
		expect(allPlaying.queryByText(en.matchStage.resting.allPaused)).toBeNull();
		expect(allPlaying.container.textContent ?? "").not.toMatch(CJK_PATTERN);
		allPlaying.unmount();

		const allPaused = render(<RestingPanel resting={[]} hasActivePlayers={false} />);
		expect(allPaused.getByText(en.matchStage.resting.allPaused)).toBeTruthy();
		expect(allPaused.queryByText(en.matchStage.resting.allPlaying)).toBeNull();
		expect(allPaused.container.textContent ?? "").not.toMatch(CJK_PATTERN);
	});
});
