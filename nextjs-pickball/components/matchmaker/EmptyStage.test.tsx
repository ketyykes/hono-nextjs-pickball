// components/matchmaker/EmptyStage.test.tsx
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Player } from "@pickball/core/matchmaker/types";
import zhTW from "@/messages/zh-TW.json";
import { EmptyStage } from "./EmptyStage";

const stageText = zhTW.matchStage.emptyStage;
const rollCallText = zhTW.players.rollCall;

function makePlayer(name: string, overrides: Partial<Player> = {}): Player {
	return {
		id: name,
		name,
		gender: "other",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-12-23T00:00:00.000Z",
		...overrides,
	};
}

async function previewRollCall(user: ReturnType<typeof userEvent.setup>, value: string): Promise<void> {
	await user.click(screen.getByRole("button", { name: rollCallText.trigger }));
	fireEvent.change(screen.getByLabelText(rollCallText.textLabel), { target: { value } });
	await user.click(screen.getByRole("button", { name: rollCallText.preview }));
}

describe("空白球場的入口", () => {
	afterEach(cleanup);

	it("名單為空時以貼上接龍點名為主要動作並保留加入參賽者連結", () => {
		render(<EmptyStage players={[]} hasActivePlayers={false} onRollCallApply={vi.fn()} onGenerate={vi.fn()} />);

		const rollCallButton = screen.getByRole("button", { name: rollCallText.trigger });
		const playersLink = screen.getByRole("link", { name: stageText.addPlayers });
		expect(rollCallButton.className.split(" ")).toContain("bg-primary");
		expect(playersLink.className.split(" ")).not.toContain("bg-primary");
		expect(playersLink.getAttribute("href")).toBe("/matchmaker/players");
		expect(
			rollCallButton.compareDocumentPosition(playersLink) & Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
		expect(screen.getByText(stageText.noPlayersDescription)).not.toBeNull();
		expect(screen.queryByRole("button", { name: stageText.createFirstRound })).toBeNull();
	});

	it("全員暫停出場時同樣提供貼上接龍點名並可恢復出場", async () => {
		const user = userEvent.setup();
		const players = [makePlayer("甲", { isActive: false }), makePlayer("乙", { isActive: false })];
		render(<EmptyStage players={players} hasActivePlayers={false} onRollCallApply={vi.fn()} onGenerate={vi.fn()} />);
		expect(screen.getByRole("link", { name: stageText.addPlayers })).not.toBeNull();

		await previewRollCall(user, "1. 甲");

		expect(within(screen.getByRole("dialog")).getByText(rollCallText.restoreTag)).not.toBeNull();
	});

	it("有可出場參賽者時只提供建立第一輪", () => {
		const onGenerate = vi.fn();
		render(
			<EmptyStage players={[makePlayer("甲")]} hasActivePlayers onRollCallApply={vi.fn()} onGenerate={onGenerate} />,
		);

		fireEvent.click(screen.getByRole("button", { name: stageText.createFirstRound }));

		expect(onGenerate).toHaveBeenCalledTimes(1);
		expect(screen.queryByRole("button", { name: rollCallText.trigger })).toBeNull();
		expect(screen.queryByRole("link", { name: stageText.addPlayers })).toBeNull();
	});
});
