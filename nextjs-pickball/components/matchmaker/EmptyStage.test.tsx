// components/matchmaker/EmptyStage.test.tsx
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Player } from "@pickball/core/matchmaker/types";
import type { RollCallChanges } from "@/lib/matchmaker/roll-call";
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

async function confirmRollCall(user: ReturnType<typeof userEvent.setup>, value: string): Promise<void> {
	await previewRollCall(user, value);
	await user.click(screen.getByRole("button", { name: rollCallText.confirm }));
	// Radix 以 setTimeout(0) 還原焦點，等它跑完才驗得到焦點沒有被搶走
	await act(async () => {
		await new Promise((resolve) => setTimeout(resolve, 0));
	});
}

/** 名單由 state 保存，點名後與頁面一樣改為有可出場者 */
function Harness() {
	const [players, setPlayers] = useState<Player[]>([]);

	function handleRollCallApply({ additions }: RollCallChanges) {
		setPlayers(additions.map((input) => makePlayer(input.name)));
	}

	return (
		<EmptyStage
			players={players}
			hasActivePlayers={players.length > 0}
			onRollCallApply={handleRollCallApply}
			onGenerate={vi.fn()}
		/>
	);
}

/** 空白球場旁邊有另一個輸入框，名單由父層以 rerender 改變 */
function stageBesideInput(players: Player[], onRollCallApply: (changes: RollCallChanges) => void) {
	return (
		<>
			<input aria-label="其他控制項" />
			<EmptyStage
				players={players}
				hasActivePlayers={players.length > 0}
				onRollCallApply={onRollCallApply}
				onGenerate={vi.fn()}
			/>
		</>
	);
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

describe("空白球場點名後的焦點", () => {
	afterEach(cleanup);

	it("確認點名後焦點移到建立第一輪", async () => {
		const user = userEvent.setup();
		render(<Harness />);

		await confirmRollCall(user, "1. 甲\n2. 乙");

		expect(screen.queryByRole("dialog")).toBeNull();
		expect(document.activeElement).toBe(screen.getByRole("button", { name: stageText.createFirstRound }));
	});

	it("不是點名造成的名單變動不移動焦點", () => {
		const { rerender } = render(stageBesideInput([], vi.fn()));
		const input = screen.getByLabelText("其他控制項");
		input.focus();

		rerender(stageBesideInput([makePlayer("甲")], vi.fn()));

		expect(screen.getByRole("button", { name: stageText.createFirstRound })).not.toBeNull();
		expect(document.activeElement).toBe(input);
	});

	// 焦點在別處時本來就不搶，所以要在焦點位於 body 時驗證，才測得到「沒有點名過」這個條件
	it("焦點在文件本身時，不是點名造成的名單變動也不移動焦點", () => {
		const withPlayer = [makePlayer("甲")];
		const { rerender, unmount } = render(stageBesideInput([], vi.fn()));
		rerender(stageBesideInput(withPlayer, vi.fn()));
		expect(screen.getByRole("button", { name: stageText.createFirstRound })).not.toBeNull();
		expect(document.activeElement).toBe(document.body);
		unmount();

		// 已有名單、還沒有回合的人每次開啟對戰頁都是這個情況
		render(stageBesideInput(withPlayer, vi.fn()));
		expect(document.activeElement).toBe(document.body);
	});

	it("點名未套用且焦點已移到其他控制項時不移動焦點", async () => {
		const user = userEvent.setup();
		// 雲端名單正在重新載入時，點名不會改變名單
		const onRollCallApply = vi.fn();
		const { rerender } = render(stageBesideInput([], onRollCallApply));
		await confirmRollCall(user, "1. 甲");
		expect(onRollCallApply).toHaveBeenCalledTimes(1);
		expect(document.activeElement).toBe(screen.getByRole("button", { name: rollCallText.trigger }));
		const input = screen.getByLabelText("其他控制項");
		input.focus();

		rerender(stageBesideInput([makePlayer("甲")], onRollCallApply));

		expect(screen.getByRole("button", { name: stageText.createFirstRound })).not.toBeNull();
		expect(document.activeElement).toBe(input);
	});
});
