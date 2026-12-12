// components/matchmaker/RollCallDialog.en.test.tsx
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createTranslator } from "next-intl";
import type { Player } from "@pickball/core/matchmaker/types";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { RollCallDialog } from "./RollCallDialog";

const text = en.players.rollCall;
const t = createTranslator({ locale: "en", messages: en, namespace: "players" });

const NOW = "2026-12-12T00:00:00.000Z";

function makePlayer(id: string, name: string, overrides: Partial<Player> = {}): Player {
	return {
		id,
		name,
		gender: "male",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: NOW,
		...overrides,
	};
}

// Alex、Sam 到場（Sam 原為暫停）、Casey 未到、Riley 是新名字、Pat 同名兩位需要確認
const ROSTER: Player[] = [
	makePlayer("p1", "Alex", { restCount: 4 }),
	makePlayer("p2", "Sam", { isActive: false, restCount: 1 }),
	makePlayer("p3", "Casey", { restCount: 2 }),
	makePlayer("p4", "Pat"),
	makePlayer("p5", "Pat"),
];

const ROLL_CALL = ["Saturday sign-up", "1. Alex", "2. Sam +1", "3. Riley", "4. Pat"].join("\n");

describe("RollCallDialog 英文語系", () => {
	it("英文語系下點名對話框與預覽為英文", async () => {
		setTestLocale("en");
		const user = userEvent.setup();
		render(<RollCallDialog players={ROSTER} onApply={vi.fn()} />);

		await user.click(screen.getByRole("button", { name: text.trigger }));
		const dialog = await screen.findByRole("dialog");
		expect(within(dialog).getByText(text.title)).not.toBeNull();
		expect(within(dialog).getByText(text.description)).not.toBeNull();
		expect(within(dialog).getByLabelText(text.textLabel)).not.toBeNull();
		expect(within(dialog).getByRole("button", { name: text.preview })).not.toBeNull();
		expect(dialog.textContent).not.toMatch(CJK_PATTERN);

		fireEvent.change(within(dialog).getByLabelText(text.textLabel), { target: { value: ROLL_CALL } });
		await user.click(within(dialog).getByRole("button", { name: text.preview }));

		const present = within(dialog).getByRole("region", { name: t("rollCall.presentHeading", { count: 2 }) });
		expect(within(present).getByText(t("rollCall.nameWithCompanions", { name: "Sam", count: 1 }))).not.toBeNull();
		expect(within(present).getByText(text.restoreTag)).not.toBeNull();

		const absent = within(dialog).getByRole("region", { name: t("rollCall.absentHeading", { count: 1 }) });
		expect(within(absent).getByRole("checkbox", { name: text.pauseAbsent })).not.toBeNull();

		const newNames = within(dialog).getByRole("region", { name: t("rollCall.newHeading", { count: 1 }) });
		expect(within(newNames).getByRole("checkbox", { name: "Riley" })).not.toBeNull();
		const defaults = t("rollCall.newDefaults", { gender: "other", rating: "3.00" });
		expect(defaults).toContain("Other");
		expect(within(newNames).getByText(defaults)).not.toBeNull();

		const uncertain = within(dialog).getByRole("region", { name: t("rollCall.uncertainHeading", { count: 1 }) });
		expect(within(uncertain).getByText(t("rollCall.uncertainSameName", { name: "Pat", count: 2 }))).not.toBeNull();

		expect(within(dialog).getByText(t("rollCall.companions", { count: 1 }))).not.toBeNull();
		expect(within(dialog).getByText(t("rollCall.ignoredHeading", { count: 1 }))).not.toBeNull();
		expect(
			within(dialog).getByText(
				t("rollCall.ignoredLine", { line: 1, text: "Saturday sign-up", reason: text.reasonUnnumbered }),
			),
		).not.toBeNull();

		expect(within(dialog).getByRole("button", { name: text.confirm })).not.toBeNull();
		expect(within(dialog).getByRole("button", { name: text.back })).not.toBeNull();
		expect(within(dialog).getByRole("button", { name: text.cancel })).not.toBeNull();
		// 使用者貼上的名字都是英文，除此之外不應出現中日韓字元
		expect(dialog.textContent).not.toMatch(CJK_PATTERN);
	});
});
