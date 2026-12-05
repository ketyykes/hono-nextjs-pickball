// components/matchmaker/RoundTimerBanner.en.test.tsx
import { act, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RoundTimerBanner } from "./RoundTimerBanner";
import type { RoundTimer } from "@pickball/core/matchmaker/round-types";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";

describe("RoundTimerBanner 英文語系", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it("英文語系下時間到大字與提示為英文", () => {
		setTestLocale("en");
		vi.setSystemTime(new Date("2026-09-07T00:00:00.000Z"));
		const timer: RoundTimer = {
			durationMinutes: 20,
			startedAt: "2026-09-07T00:00:00.000Z",
		};

		render(<RoundTimerBanner timer={timer} playChime={vi.fn()} />);
		act(() => {
			vi.advanceTimersByTime(20 * 60 * 1000);
		});

		const alert = screen.getByRole("alert");
		expect(within(alert).getByText(en.matchStage.timer.expiredTitle)).toBeTruthy();
		expect(within(alert).getByText(en.matchStage.timer.expiredMessage)).toBeTruthy();
		expect(alert.textContent ?? "").not.toMatch(CJK_PATTERN);
	});
});
