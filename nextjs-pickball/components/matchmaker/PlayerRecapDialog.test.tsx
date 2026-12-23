import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { MatchHistoryEntry } from "@pickball/core/matchmaker/history";
import type { Player } from "@pickball/core/matchmaker/types";
import { downloadBlob } from "@/components/scoreboard/recording/downloadBlob";
import { computePlayerStats } from "@/lib/matchmaker/player-stats";
import { renderPlayerRecapPng } from "@/lib/matchmaker/recap-canvas";
import zhTW from "@/messages/zh-TW.json";
import { PlayerRecapDialog } from "./PlayerRecapDialog";

vi.mock("@/lib/matchmaker/recap-canvas", () => ({ renderPlayerRecapPng: vi.fn() }));
vi.mock("@/components/scoreboard/recording/downloadBlob", () => ({ downloadBlob: vi.fn() }));

const messages = zhTW.matchmakerStats.playerRecap;
const shared = zhTW.matchmakerHistory.recap;

const entries: MatchHistoryEntry[] = [
	{
		matchId: "m1",
		courtNumber: 1,
		playedAt: new Date(2026, 11, 23, 10).toISOString(),
		format: "singles",
		teamA: { players: [{ id: "p1", name: "甲", ratingBefore: 3, ratingAfter: 3.1 }], rating: 3 },
		teamB: { players: [{ id: "p2", name: "乙", ratingBefore: 3, ratingAfter: 2.9 }], rating: 3 },
		scoreA: 11,
		scoreB: 7,
		winner: "teamA",
	},
];

function buildPlayer(id: string, name: string, rating: number): Player {
	return {
		id,
		name,
		gender: "male",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-08-23T00:00:00.000Z",
	};
}

/** 丙在名單上但沒有上場；強度最高，排在統計的第一位 */
const roster = [buildPlayer("p1", "甲", 4), buildPlayer("p2", "乙", 3), buildPlayer("p3", "丙", 5)];

function renderDialog(history: readonly MatchHistoryEntry[], players: readonly Player[] = roster): void {
	render(<PlayerRecapDialog entries={history} stats={computePlayerStats(history, players)} />);
}

function openDialog(players?: readonly Player[]): HTMLSelectElement {
	renderDialog(entries, players);
	fireEvent.click(screen.getByRole("button", { name: messages.trigger }));
	return screen.getByRole<HTMLSelectElement>("combobox", { name: messages.playerLabel });
}

function drawnPlayers(): string[] {
	return vi.mocked(renderPlayerRecapPng).mock.calls.map(([recap, , hideNames]) => `${recap.player.name}:${hideNames}`);
}

beforeEach(() => {
	vi.mocked(renderPlayerRecapPng).mockImplementation(async () => new Blob(["png"], { type: "image/png" }));
	let urlCount = 0;
	vi.spyOn(URL, "createObjectURL").mockImplementation(() => `blob:recap-${++urlCount}`);
	vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
});

afterEach(() => {
	cleanup();
	Reflect.deleteProperty(navigator, "share");
	Reflect.deleteProperty(navigator, "canShare");
	vi.resetAllMocks();
	vi.restoreAllMocks();
});

describe("PlayerRecapDialog", () => {
	it("只列出上過場的球員，選擇後才產生該球員的圖片", async () => {
		const select = openDialog();

		expect([...select.options].map((option) => option.text)).toEqual([messages.playerPlaceholder, "甲", "乙"]);
		expect(select.value).toBe("");
		expect(screen.queryByRole("button", { name: shared.save })).toBeNull();
		expect(renderPlayerRecapPng).not.toHaveBeenCalled();

		fireEvent.change(select, { target: { value: "p1" } });
		const preview = await screen.findByRole("img");
		expect(preview.getAttribute("src")).toBe("blob:recap-1");
		expect(preview.getAttribute("alt")).toBe("個人戰績圖片預覽：出場 1 場、勝 1 場、隊伍得分 11");

		fireEvent.change(select, { target: { value: "p2" } });
		expect(screen.queryByRole("img")).toBeNull();
		expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:recap-1");
		expect((await screen.findByRole("img")).getAttribute("src")).toBe("blob:recap-2");
		expect(drawnPlayers()).toEqual(["甲:false", "乙:false"]);
	});

	it("已不在名單的球員在選單中加上標示", () => {
		const select = openDialog([buildPlayer("p1", "甲", 4)]);

		expect([...select.options].map((option) => option.text)).toEqual([
			messages.playerPlaceholder,
			"甲",
			`乙（${zhTW.matchmakerLabels.notOnRoster}）`,
		]);
	});

	it("更換球員後維持隱藏姓名", async () => {
		const select = openDialog();
		fireEvent.change(select, { target: { value: "p1" } });
		await screen.findByRole("img");
		fireEvent.click(screen.getByRole("checkbox", { name: shared.hideNames }));
		await screen.findByRole("img");

		fireEvent.change(select, { target: { value: "p2" } });

		expect(screen.getByRole<HTMLInputElement>("checkbox", { name: shared.hideNames }).checked).toBe(true);
		await screen.findByRole("img");
		expect(drawnPlayers()).toEqual(["甲:false", "甲:true", "乙:true"]);
	});

	it("分享進行中更換球員，結束前不能再次分享", async () => {
		let finishSharing!: () => void;
		const share = vi.fn(() => new Promise<void>((resolve) => (finishSharing = resolve)));
		Object.defineProperty(navigator, "share", { configurable: true, value: share });
		Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
		const select = openDialog();
		fireEvent.change(select, { target: { value: "p1" } });
		await screen.findByRole("img");
		const isSaving = () => screen.getByRole("button", { name: shared.save }).getAttribute("aria-disabled") === "true";
		fireEvent.click(screen.getByRole("button", { name: shared.save }));

		fireEvent.change(select, { target: { value: "p2" } });
		await screen.findByRole("img");
		expect(isSaving()).toBe(true);
		fireEvent.click(screen.getByRole("button", { name: shared.save }));
		expect(share).toHaveBeenCalledTimes(1);
		expect(downloadBlob).not.toHaveBeenCalled();

		await act(async () => finishSharing());
		expect(isSaving()).toBe(false);
	});

	it("區間內沒有人上場時不顯示按鈕", () => {
		renderDialog([]);

		expect(screen.queryByRole("button", { name: messages.trigger })).toBeNull();
	});

	it("隱藏姓名後重新產圖並可下載", async () => {
		fireEvent.change(openDialog(), { target: { value: "p1" } });
		await screen.findByRole("img");
		expect(screen.getByText(shared.namesNotice)).not.toBeNull();

		fireEvent.click(screen.getByRole("checkbox", { name: shared.hideNames }));

		expect(screen.getByText(messages.hiddenNotice)).not.toBeNull();
		await screen.findByRole("img");
		expect(drawnPlayers()).toEqual(["甲:false", "甲:true"]);

		fireEvent.click(screen.getByRole("button", { name: shared.save }));
		await waitFor(() => expect(downloadBlob).toHaveBeenCalledTimes(1));
		expect(vi.mocked(downloadBlob).mock.calls[0][1]).toBe("pickleball-recap-20261223.png");
	});
});
