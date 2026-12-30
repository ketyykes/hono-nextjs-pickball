import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RecordingSnapshot } from "@/lib/scoreboard/recording/session-store";
import type { ScoreboardBindingStatus } from "@/hooks/useScoreboardStore";
import type { DataStatus } from "@/lib/sync/sync-status";
import { Scoreboard } from "./Scoreboard";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

let binding: ScoreboardBindingStatus = "standalone";
let syncStatus: DataStatus = "local";
const state = createInitialState();
vi.mock("@/hooks/useScoreboardStore", () => ({
	useScoreboardStore: () => [state, vi.fn(), binding, syncStatus],
}));

// 有一段未存檔的成果：離開需要確認
const protectedSnapshot = {
	phase: "result",
	support: "supported",
	quality: "720p",
	actual: null,
	tier: "720p",
	errorKind: null,
	startedAt: null,
	limitMs: 1_200_000,
	warned: false,
	collapsed: false,
	result: { savedBy: null, saveStatus: "idle" },
	stream: null,
} as unknown as RecordingSnapshot;
vi.mock("@/hooks/useRecordingSession", () => ({
	useRecordingSession: () => ({
		snapshot: protectedSnapshot,
		session: {},
		start: vi.fn(),
		wakeLockUnavailable: false,
	}),
}));

beforeEach(() => {
	push.mockClear();
	binding = "standalone";
	syncStatus = "local";
});

describe("Scoreboard", () => {
	it("提示畫面取代計分板時，未存檔的錄影仍會攔下站內連結並顯示離開確認", async () => {
		const user = userEvent.setup();

		// 場次失效與雲端資料載入中都會以提示取代整個計分畫面；
		// 此時 capture 階段的攔截仍在，確認框必須也在，否則連結點了沒有任何反應
		const blockedScreens: Array<{ binding: ScoreboardBindingStatus; sync: DataStatus }> = [
			{ binding: "missing", sync: "local" },
			{ binding: "standalone", sync: "loading" },
		];
		for (const screenCase of blockedScreens) {
			binding = screenCase.binding;
			syncStatus = screenCase.sync;
			const { unmount } = render(<Scoreboard matchId={screenCase.binding === "missing" ? "m1" : null} />);

			const link = document.createElement("a");
			link.setAttribute("href", "/quiz");
			link.textContent = "測驗";
			document.body.appendChild(link);

			await user.click(link);
			const dialog = screen.getByRole("alertdialog", { name: "錄影尚未存檔" });
			expect(push).not.toHaveBeenCalled();

			await user.click(within(dialog).getByRole("button", { name: "仍要離開" }));
			expect(push).toHaveBeenCalledWith("/quiz");

			push.mockClear();
			link.remove();
			unmount();
		}
	});
});
