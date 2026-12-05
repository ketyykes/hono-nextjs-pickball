import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import type { ScoreboardState } from "@pickball/core/scoreboard/types";
import { describe, expect, it, vi } from "vitest";
import type { RecordingSnapshot } from "@/lib/scoreboard/recording/session-store";
import type { ScoreboardBindingStatus } from "@/hooks/useScoreboardStore";
import type { DataStatus } from "@/lib/sync/sync-status";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import en from "@/messages/en.json";
import { Scoreboard } from "./Scoreboard";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

// 提示由前後兩次 state 的差異推導，所以替身讀取可變的 state，測試以 rerender 換掉它
let state: ScoreboardState = createInitialState();
const binding: ScoreboardBindingStatus = "standalone";
const syncStatus: DataStatus = "local";
vi.mock("@/hooks/useScoreboardStore", () => ({
	useScoreboardStore: () => [state, vi.fn(), binding, syncStatus],
}));

// 錄影視窗關閉：這裡只驗證計分板本體的提示文字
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

// 雙打、我方 2 : 對方 3、我方發球員 #2 的進行中狀態；之後以 history 長度 +1 模擬每一次 RALLY_WON
function buildStep(
	overrides: Partial<ScoreboardState>,
	historyLength: number,
): ScoreboardState {
	return {
		...createInitialState(),
		status: "playing",
		scores: { us: 2, them: 3 },
		servingTeam: "us",
		serverNumber: 2,
		history: Array.from({ length: historyLength }, () => ({
			type: "RALLY_WON" as const,
			winner: "them" as const,
		})),
		...overrides,
	};
}

function advance(view: ReturnType<typeof render>, next: ScoreboardState) {
	state = next;
	act(() => {
		view.rerender(<Scoreboard />);
	});
}

describe("Scoreboard 英文語系", () => {
	it("英文語系的 Side Out 與換發球員提示為英文", async () => {
		setTestLocale("en");
		const user = userEvent.setup();
		state = buildStep({}, 0);
		const view = render(<Scoreboard />);

		expect(screen.getByText(en.scoreboard.teams.us)).toBeTruthy();
		expect(screen.getByText(en.scoreboard.teams.them)).toBeTruthy();
		expect(screen.getByText("Us")).toBeTruthy();
		expect(screen.getByText("Them")).toBeTruthy();
		// 無障礙名稱由 team 列舉值產生，與名稱行的 label 無關；以所屬面板同時斷言
		// 名稱行與 aria-label，才抓得到 Scoreboard 把兩個 label 對調（替身 state 為我方 2 分、對方 3 分）
		const usButton = screen.getByRole("button", { name: "Rally to Us, 2 points" });
		const usPanel = usButton.closest<HTMLElement>(".\\@container-size");
		expect(usPanel).not.toBeNull();
		expect(usPanel!.querySelector(".font-outfit")?.textContent?.startsWith(en.scoreboard.teams.us)).toBe(true);
		expect(within(usPanel!).getByLabelText("Us: 2 points")).toBeTruthy();

		const themButton = screen.getByRole("button", { name: "Rally to Them, 3 points" });
		const themPanel = themButton.closest<HTMLElement>(".\\@container-size");
		expect(themPanel).not.toBeNull();
		expect(themPanel!.querySelector(".font-outfit")?.textContent?.startsWith(en.scoreboard.teams.them)).toBe(true);
		expect(within(themPanel!).getByLabelText("Them: 3 points")).toBeTruthy();

		// 發球權換到對方、分數不變
		advance(view, buildStep({ servingTeam: "them", serverNumber: 1 }, 1));
		expect(screen.getByText("Side Out · Their serve")).toBeTruthy();

		// 同隊發球員 #1 換 #2、分數不變
		advance(view, buildStep({ servingTeam: "them", serverNumber: 2 }, 2));
		expect(screen.getByText("Switch to server #2")).toBeTruthy();

		// 發球權換回我方，讓 select 的另一個分支也被渲染
		advance(view, buildStep({ servingTeam: "us", serverNumber: 1 }, 3));
		expect(screen.getByText("Side Out · Our serve")).toBeTruthy();
		expect(view.container.textContent).not.toMatch(CJK_PATTERN);
		expect(screen.getByRole("status").textContent).not.toMatch(CJK_PATTERN);

		await user.click(screen.getByRole("button", { name: en.scoreboard.focus.enter }));
		const exit = screen.getByRole("button", { name: "Exit focus mode" });
		expect(exit.getAttribute("aria-label")).toBe(en.scoreboard.focus.exit);
		expect(exit.getAttribute("aria-label")).not.toMatch(CJK_PATTERN);
	});

	it("中文語系的 Side Out 與換發球員提示與變更前逐字相同", async () => {
		const user = userEvent.setup();
		state = buildStep({}, 0);
		const view = render(<Scoreboard />);

		advance(view, buildStep({ servingTeam: "them", serverNumber: 1 }, 1));
		expect(screen.getByText("Side Out · 換對方發球")).toBeTruthy();

		advance(view, buildStep({ servingTeam: "them", serverNumber: 2 }, 2));
		expect(screen.getByText("換發球員 #2")).toBeTruthy();

		// 發球權由對方換回我方、分數不變
		advance(view, buildStep({ servingTeam: "us", serverNumber: 1 }, 3));
		expect(screen.getByText("Side Out · 換我方發球")).toBeTruthy();

		await user.click(screen.getByRole("button", { name: "進入專注模式" }));
		expect(screen.getByRole("button", { name: "退出專注模式" })).toBeTruthy();
	});
});
