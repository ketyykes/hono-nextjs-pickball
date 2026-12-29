import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createInitialState, scoreboardReducer } from "@pickball/core/scoreboard/reducer";
import type { ScoreboardState, Team } from "@pickball/core/scoreboard/types";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ScoreboardBindingStatus } from "@/hooks/useScoreboardStore";
import type { RecordingSnapshot } from "@/lib/scoreboard/recording/session-store";
import type { DataStatus } from "@/lib/sync/sync-status";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { resetTestLocale, setTestLocale } from "@/tests/i18n-mock";
import { Scoreboard } from "./Scoreboard";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

// 測試在 rerender 前替換
let state: ScoreboardState = createInitialState();
let binding: ScoreboardBindingStatus = "standalone";
let syncStatus: DataStatus = "local";
vi.mock("@/hooks/useScoreboardStore", () => ({
	useScoreboardStore: () => [state, vi.fn(), binding, syncStatus],
}));
const closedSnapshot = { phase: "closed", result: null, stream: null } as unknown as RecordingSnapshot;
vi.mock("@/hooks/useRecordingSession", () => ({
	useRecordingSession: () => ({ snapshot: closedSnapshot, session: {}, start: vi.fn(), wakeLockUnavailable: false }),
}));
vi.mock("@/lib/scoreboard/screen-wake-lock", () => ({ holdScreenWakeLock: () => vi.fn() }));

const speak = vi.fn();
const cancel = vi.fn();
let isSpeaking = false;

class FakeUtterance {
	lang = "";
	constructor(readonly text: string) {}
}

const spoken = () => speak.mock.calls.map(([utterance]: FakeUtterance[]) => [utterance.lang, utterance.text]);
const toggle = (name: string = zh.scoreboard.voice.toggle) => screen.getByRole("button", { name });

function win(...winners: Team[]) {
	state = winners.reduce((current, winner) => scoreboardReducer(current, { type: "RALLY_WON", winner }), state);
}

describe("計分板的語音報分", () => {
	beforeEach(() => {
		state = createInitialState();
		binding = "standalone";
		syncStatus = "local";
		speak.mockReset();
		cancel.mockReset();
		isSpeaking = false;
		vi.stubGlobal("speechSynthesis", {
			speak,
			cancel,
			get speaking() {
				return isSpeaking;
			},
			pending: false,
		});
		vi.stubGlobal("SpeechSynthesisUtterance", FakeUtterance);
	});
	afterEach(() => {
		cleanup();
		resetTestLocale();
		vi.unstubAllGlobals();
	});

	it("預設不出聲，開啟後先念目前的比分，之後每一球都念", async () => {
		const user = userEvent.setup();
		const { rerender } = render(<Scoreboard />);
		expect(toggle().getAttribute("aria-pressed")).toBe("false");
		win("us");
		rerender(<Scoreboard />);
		expect(speak).not.toHaveBeenCalled();

		await user.click(toggle());
		expect(toggle().getAttribute("aria-pressed")).toBe("true");
		win("them");
		rerender(<Scoreboard />);
		expect(spoken()).toEqual([
			["zh-TW", "1, 0, 2"],
			["zh-TW", "0, 1, 1"],
		]);
		// 分數沒變的重新渲染不重念
		rerender(<Scoreboard />);
		expect(speak).toHaveBeenCalledTimes(2);
	});

	it("單打換發而兩邊同分時也要再念一次", async () => {
		state = createInitialState({ mode: "singles" });
		const user = userEvent.setup();
		const { rerender } = render(<Scoreboard />);
		await user.click(toggle());
		win("them");
		rerender(<Scoreboard />);
		expect(spoken()).toEqual([
			["zh-TW", "0, 0"],
			["zh-TW", "0, 0"],
		]);
	});

	it("比賽結束時念出勝方，關閉或離開時停止", async () => {
		const user = userEvent.setup();
		win(...Array.from({ length: 10 }, () => "us" as const));
		const { rerender, unmount } = render(<Scoreboard />);
		await user.click(toggle());
		win("us");
		rerender(<Scoreboard />);
		expect(spoken().at(-1)).toEqual(["zh-TW", "我方獲勝，11 比 0"]);

		expect(cancel).not.toHaveBeenCalled();
		isSpeaking = true;
		unmount();
		expect(cancel).toHaveBeenCalledTimes(1);
	});

	it("關閉後不再出聲", async () => {
		const user = userEvent.setup();
		const { rerender } = render(<Scoreboard />);
		await user.click(toggle());
		isSpeaking = true;
		await user.click(toggle());
		expect(cancel).toHaveBeenCalledTimes(1);
		win("us");
		rerender(<Scoreboard />);
		expect(speak).toHaveBeenCalledTimes(1);
	});

	it("撤銷後念回上一次的報分", async () => {
		const user = userEvent.setup();
		const { rerender } = render(<Scoreboard />);
		await user.click(toggle());
		win("us");
		rerender(<Scoreboard />);
		state = scoreboardReducer(state, { type: "UNDO" });
		rerender(<Scoreboard />);
		expect(spoken().map(([, text]) => text)).toEqual(["0, 0, 2", "1, 0, 2", "0, 0, 2"]);
	});

	it("念到一半就進入下一球時，停掉舊的再念新的", async () => {
		const user = userEvent.setup();
		const { rerender } = render(<Scoreboard />);
		await user.click(toggle());
		isSpeaking = true;
		win("us");
		rerender(<Scoreboard />);
		expect(cancel).toHaveBeenCalledTimes(1);
		// 取消後立刻發聲，有些瀏覽器會漏掉，所以稍等一下
		expect(speak).toHaveBeenCalledTimes(1);
		await waitFor(() => expect(spoken().at(-1)).toEqual(["zh-TW", "1, 0, 2"]));
		expect(speak).toHaveBeenCalledTimes(2);
	});

	it("等待重念時又過一球只念最新的，關閉後不再補念", async () => {
		const user = userEvent.setup();
		const { rerender } = render(<Scoreboard />);
		await user.click(toggle());
		isSpeaking = true;
		win("us");
		rerender(<Scoreboard />);
		// 已經停掉舊的，但還沒念新的
		isSpeaking = false;
		win("us");
		rerender(<Scoreboard />);
		expect(speak).toHaveBeenCalledTimes(1);
		await waitFor(() => expect(speak).toHaveBeenCalledTimes(2));
		expect(spoken().at(-1)).toEqual(["zh-TW", "2, 0, 2"]);

		isSpeaking = true;
		win("us");
		rerender(<Scoreboard />);
		await user.click(toggle());
		await new Promise((resolve) => setTimeout(resolve, 150));
		expect(speak).toHaveBeenCalledTimes(2);
	});

	it("場次失效或資料未就緒時停止出聲", async () => {
		for (const block of [() => (binding = "missing"), () => (syncStatus = "loading")]) {
			const user = userEvent.setup();
			const { rerender } = render(<Scoreboard />);
			await user.click(toggle());
			isSpeaking = true;
			cancel.mockReset();
			speak.mockReset();
			block();
			win("us");
			rerender(<Scoreboard />);
			expect(cancel).toHaveBeenCalledTimes(1);
			expect(speak).not.toHaveBeenCalled();
			cleanup();
			state = createInitialState();
			binding = "standalone";
			syncStatus = "local";
			isSpeaking = false;
		}
	});

	it("英文語系以英文念", async () => {
		setTestLocale("en");
		const user = userEvent.setup();
		win(...Array.from({ length: 10 }, () => "us" as const));
		const { rerender } = render(<Scoreboard />);
		await user.click(toggle(en.scoreboard.voice.toggle));
		win("us");
		rerender(<Scoreboard />);
		expect(spoken()).toEqual([
			["en-US", "10, 0, 2"],
			["en-US", "We win, 11 to 0"],
		]);
	});

	it("瀏覽器不支援語音時不顯示按鈕", () => {
		vi.unstubAllGlobals();
		vi.stubGlobal("speechSynthesis", undefined);
		render(<Scoreboard />);
		expect(screen.queryByRole("button", { name: zh.scoreboard.voice.toggle })).toBeNull();
	});
});
