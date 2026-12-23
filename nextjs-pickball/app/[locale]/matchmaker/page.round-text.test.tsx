import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import MatchmakerPage from "./page";
import { SITE_ORIGIN } from "@/lib/site-origin";
import { STORAGE_KEY as ROSTER_KEY } from "@/lib/matchmaker/storage";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";

// 回合由真實核心函式產生；工廠函式在 import 之前執行，所以核心模組以動態匯入取得
const scenario = await vi.hoisted(async () => {
	const core = await import("@pickball/core/matchmaker/round");
	const now = "2026-12-23T00:00:00.000Z";
	const players = ["Amy", "Ben", "Cara", "Dan", "Eve"].map((name, index) => ({
		id: `p${index + 1}`,
		name,
		gender: "other" as const,
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: now,
	}));
	const created = core.createRound({
		players,
		format: "doubles",
		courtCount: 1,
		previousRound: null,
		now,
		newMatchId: () => "m1",
		targetScore: 11,
		timerDurationMinutes: null,
	});
	if (!created.ok) {
		throw new Error("測試前置的回合必須建立成功");
	}
	return { players, round: created.round };
});

vi.mock("@/hooks/useSession", () => ({
	useSession: vi.fn(() => ({ status: "ready", authEnabled: false, user: null, refresh: vi.fn() })),
}));

vi.mock("next/navigation", () => ({
	useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/hooks/useRoundStore", () => ({
	useRoundStore: () => ({
		round: scenario.round,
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
		startNewSession: vi.fn(),
		syncStatus: "local",
		remoteMatchSlots: null,
	}),
}));

const nameOf = (id: string): string => scenario.players.find((player) => player.id === id)?.name ?? "";

/** 按下分享按鈕並回傳交給系統分享的各行文字 */
async function shareLines(buttonName: string): Promise<string[]> {
	const share = vi.fn<(data: ShareData) => Promise<void>>().mockResolvedValue(undefined);
	Object.defineProperty(navigator, "share", { configurable: true, value: share });
	render(<MatchmakerPage />);

	await act(async () => {
		fireEvent.click(screen.getByRole("button", { name: buttonName }));
	});

	expect(share).toHaveBeenCalledTimes(1);
	return (share.mock.calls[0][0].text ?? "").split("\n");
}

describe("對戰頁的分享對戰文字", () => {
	beforeEach(() => {
		localStorage.clear();
		localStorage.setItem(ROSTER_KEY, JSON.stringify({ version: 1, players: scenario.players }));
	});

	afterEach(() => {
		cleanup();
		Reflect.deleteProperty(navigator, "share");
		resetTestLocale();
	});

	it("對戰頁把目前回合與對戰分配網址交給系統分享", async () => {
		const lines = await shareLines(zhTW.matchmakerExport.shareText);

		const onCourt = scenario.round.matches[0].teams.flatMap((team) => team.playerIds);
		expect(onCourt).toHaveLength(4);
		for (const id of onCourt) {
			expect(lines[1]).toContain(nameOf(id));
		}
		expect(scenario.round.restingPlayerIds).toHaveLength(1);
		expect(lines[2]).toContain(nameOf(scenario.round.restingPlayerIds[0]));
		expect(lines.at(-1)).toMatch(new RegExp(`${SITE_ORIGIN}/matchmaker$`));
	});

	it("英文對戰頁分享的文字附英文頁網址", async () => {
		setTestLocale("en");

		const lines = await shareLines(en.matchmakerExport.shareText);

		expect(lines[0].startsWith(en.matchmakerExport.scene.appName)).toBe(true);
		expect(lines.at(-1)).toMatch(new RegExp(`${SITE_ORIGIN}/en/matchmaker$`));
	});
});
