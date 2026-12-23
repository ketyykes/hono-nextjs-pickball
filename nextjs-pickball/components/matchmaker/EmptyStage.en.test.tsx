// components/matchmaker/EmptyStage.en.test.tsx
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { EmptyStage } from "./EmptyStage";

describe("英文語系的空白球場", () => {
	beforeEach(() => setTestLocale("en"));

	afterEach(() => {
		cleanup();
		resetTestLocale();
	});

	it("英文語系的空白球場以英文提供貼上接龍與加入參賽者", () => {
		render(<EmptyStage players={[]} hasActivePlayers={false} onRollCallApply={vi.fn()} onGenerate={vi.fn()} />);

		expect(screen.getByRole("button", { name: en.players.rollCall.trigger })).not.toBeNull();
		expect(screen.getByRole("link", { name: en.matchStage.emptyStage.addPlayers })).not.toBeNull();
		expect(screen.getByText(en.matchStage.emptyStage.noPlayersDescription)).not.toBeNull();
		expect(screen.getByTestId("empty-stage").textContent).not.toMatch(CJK_PATTERN);
	});
});
