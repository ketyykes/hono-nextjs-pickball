import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MatchmakerPage from "./page";
import zhTW from "@/messages/zh-TW.json";
import { createRoundSettings } from "@/lib/matchmaker/round-settings";
import type { RoundSettings } from "@/lib/matchmaker/round-settings";
import { STORAGE_KEY as ROSTER_KEY } from "@/lib/matchmaker/storage";

const text = zhTW.matchStage.newSession;

// 回合由真實核心函式產生，設定值才會與核心的欄位一起演進；
// 工廠函式在 import 之前執行，所以核心模組以動態匯入取得
const scenario = await vi.hoisted(async () => {
	const core = await import("@pickball/core/matchmaker/round");
	const now = "2026-12-05T00:00:00.000Z";
	const players = Array.from({ length: 12 }, (_, index) => ({
		id: `p${index + 1}`,
		name: `球員${index + 1}`,
		gender: "male" as const,
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: now,
	}));
	let matchSeq = 0;
	const created = core.createRound({
		players,
		format: "doubles",
		courtCount: 3,
		previousRound: null,
		now,
		newMatchId: () => `m${++matchSeq}`,
		targetScore: 15,
		timerDurationMinutes: 20,
	});
	if (!created.ok) {
		throw new Error("測試前置的回合必須建立成功");
	}
	return {
		players,
		round: created.round,
		startNewSession: vi.fn(),
		// RoundControls 替身每次 render 都會寫入收到的設定
		latestSettings: null as unknown,
	};
});

vi.mock("@/hooks/useSession", () => ({
	useSession: vi.fn(() => ({
		status: "ready",
		authEnabled: false,
		user: null,
		refresh: vi.fn(),
	})),
}));

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push: vi.fn() }),
}));

// startNewSession 被呼叫時把回合改為 null 並重新渲染，與真實 store 清除回合的行為一致
vi.mock("@/hooks/useRoundStore", async () => {
	const { useState } = await import("react");
	return {
		useRoundStore: () => {
			const [round, setRound] = useState<typeof scenario.round | null>(scenario.round);
			return {
				round,
				history: [],
				droppedCount: 0,
				generateRound: vi.fn(),
				resetIncompleteMatches: vi.fn(),
				submitScore: vi.fn(),
				setTargetScore: vi.fn(),
				setScoringMode: vi.fn(),
				setTimerDuration: vi.fn(),
				startTimer: vi.fn(),
				swapMatchPlayer: vi.fn(),
				startNewSession: () => {
					scenario.startNewSession();
					setRound(null);
				},
				syncStatus: "local",
				remoteMatchSlots: null,
			};
		},
	};
});

vi.mock("@/components/matchmaker/RoundControls", () => ({
	RoundControls: (props: { settings: unknown }) => {
		scenario.latestSettings = props.settings;
		return <div data-testid="round-controls" />;
	},
}));

describe("對戰頁開新球聚", () => {
	beforeEach(() => {
		localStorage.clear();
		localStorage.setItem(ROSTER_KEY, JSON.stringify({ version: 1, players: scenario.players }));
		scenario.startNewSession.mockClear();
		scenario.latestSettings = null;
	});

	afterEach(() => {
		cleanup();
	});

	it("開新球聚後設定區沿用原本回合的設定", async () => {
		const user = userEvent.setup();
		render(<MatchmakerPage />);

		await user.click(screen.getByRole("button", { name: text.trigger }));
		const dialog = await screen.findByRole("alertdialog");
		await user.click(within(dialog).getByRole("button", { name: text.confirm }));

		expect(scenario.startNewSession).toHaveBeenCalledTimes(1);
		await waitFor(() => expect(screen.getByTestId("match-stage-region").textContent).toContain(zhTW.matchStage.emptyStage.readyTitle));
		expect(scenario.latestSettings).toMatchObject({
			format: "doubles",
			courtCount: 3,
			targetScore: 15,
			timerDurationMinutes: 20,
		});
		expect(scenario.latestSettings).not.toEqual(createRoundSettings() satisfies RoundSettings);
	});
});
