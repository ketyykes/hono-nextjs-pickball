import { render } from "@testing-library/react";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import type { ScoreboardState } from "@pickball/core/scoreboard/types";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RecordingSnapshot } from "@/lib/scoreboard/recording/session-store";
import type { ScoreboardBindingStatus } from "@/hooks/useScoreboardStore";
import type { DataStatus } from "@/lib/sync/sync-status";
import { holdScreenWakeLock } from "@/lib/scoreboard/screen-wake-lock";
import { Scoreboard } from "./Scoreboard";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

// 三個回傳值都用可變變數，測試在 rerender 前替換
let state: ScoreboardState = createInitialState();
let binding: ScoreboardBindingStatus = "standalone";
let syncStatus: DataStatus = "local";
vi.mock("@/hooks/useScoreboardStore", () => ({
	useScoreboardStore: () => [state, vi.fn(), binding, syncStatus],
}));

// 錄影視窗關閉：這裡只關心計分板何時申請與釋放螢幕常亮
const closedSnapshot = {
	phase: "closed",
	support: "supported",
	quality: "720p",
	actual: null,
	tier: "720p",
	errorKind: null,
	startedAt: null,
	limitMs: 1_200_000,
	warned: false,
	collapsed: false,
	result: null,
	stream: null,
} as unknown as RecordingSnapshot;
vi.mock("@/hooks/useRecordingSession", () => ({
	useRecordingSession: () => ({
		snapshot: closedSnapshot,
		session: {},
		start: vi.fn(),
		wakeLockUnavailable: false,
	}),
}));

vi.mock("@/lib/scoreboard/screen-wake-lock", () => ({ holdScreenWakeLock: vi.fn() }));

const stop = vi.fn();

function stateWithStatus(status: ScoreboardState["status"]): ScoreboardState {
	return { ...createInitialState(), status };
}

beforeEach(() => {
	stop.mockReset();
	vi.mocked(holdScreenWakeLock).mockReset();
	vi.mocked(holdScreenWakeLock).mockReturnValue(stop);
	state = createInitialState();
	binding = "standalone";
	syncStatus = "local";
});

describe("Scoreboard 螢幕常亮", () => {
	it("計分進行中申請螢幕常亮，回到 setup 或比賽結束時釋放", () => {
		state = stateWithStatus("setup");
		const { rerender } = render(<Scoreboard />);
		expect(holdScreenWakeLock).toHaveBeenCalledTimes(0);
		expect(stop).toHaveBeenCalledTimes(0);

		state = stateWithStatus("playing");
		rerender(<Scoreboard />);
		expect(holdScreenWakeLock).toHaveBeenCalledTimes(1);
		expect(stop).toHaveBeenCalledTimes(0);

		state = stateWithStatus("setup");
		rerender(<Scoreboard />);
		expect(holdScreenWakeLock).toHaveBeenCalledTimes(1);
		expect(stop).toHaveBeenCalledTimes(1);

		state = stateWithStatus("playing");
		rerender(<Scoreboard />);
		expect(holdScreenWakeLock).toHaveBeenCalledTimes(2);
		expect(stop).toHaveBeenCalledTimes(1);

		state = stateWithStatus("finished");
		rerender(<Scoreboard />);
		expect(holdScreenWakeLock).toHaveBeenCalledTimes(2);
		expect(stop).toHaveBeenCalledTimes(2);
	});

	it("卸載計分板時釋放螢幕常亮", () => {
		state = stateWithStatus("playing");
		const { unmount } = render(<Scoreboard />);
		expect(holdScreenWakeLock).toHaveBeenCalledTimes(1);

		unmount();
		expect(stop).toHaveBeenCalledTimes(1);
	});

	it("綁定場次與雲端模式計分進行中同樣申請螢幕常亮", () => {
		state = stateWithStatus("playing");
		const cases: Array<{
			matchId: string | null;
			binding: ScoreboardBindingStatus;
			sync: DataStatus;
		}> = [
			{ matchId: "m1", binding: "bound", sync: "local" },
			{ matchId: "m1", binding: "bound", sync: "synced" },
			{ matchId: null, binding: "standalone", sync: "synced" },
		];

		cases.forEach((screenCase, index) => {
			binding = screenCase.binding;
			syncStatus = screenCase.sync;
			const { unmount } = render(<Scoreboard matchId={screenCase.matchId} />);
			expect(holdScreenWakeLock).toHaveBeenCalledTimes(index + 1);
			unmount();
		});
	});

	it("提示畫面取代計分板時不申請螢幕常亮，回到計分畫面才申請", () => {
		state = stateWithStatus("playing");

		// 場次失效：以提示取代整個計分畫面
		binding = "missing";
		syncStatus = "local";
		const missing = render(<Scoreboard matchId="m1" />);
		expect(holdScreenWakeLock).toHaveBeenCalledTimes(0);
		missing.unmount();

		// 雲端載入中：同樣以提示取代，狀態改為 synced 後才顯示計分畫面
		binding = "standalone";
		syncStatus = "loading";
		const loading = render(<Scoreboard />);
		expect(holdScreenWakeLock).toHaveBeenCalledTimes(0);

		syncStatus = "synced";
		loading.rerender(<Scoreboard />);
		expect(holdScreenWakeLock).toHaveBeenCalledTimes(1);
		expect(stop).toHaveBeenCalledTimes(0);

		// 已持有後資料又被提示取代（載入失敗）：須停止持有，且不重複申請
		syncStatus = "load-failed";
		loading.rerender(<Scoreboard />);
		expect(stop).toHaveBeenCalledTimes(1);
		expect(holdScreenWakeLock).toHaveBeenCalledTimes(1);
	});
});
