import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RecordingSnapshot } from "@/lib/scoreboard/recording/session-store";
import { setTestLocale } from "@/tests/i18n-mock";
import { Scoreboard } from "./Scoreboard";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const state = createInitialState();
vi.mock("@/hooks/useScoreboardStore", () => ({
	useScoreboardStore: () => [state, vi.fn(), "missing", "local"],
}));

// 場次失效時以提示取代計分畫面，不渲染錄影面板；capture 階段的離開攔截仍在。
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
});

// regression guard：跨語系分支已實作，本測試加入即綠
describe("Scoreboard 離開保護的跨語系分支", () => {
	it("錄影離開確認後前往另一語系的連結以該語系導覽", async () => {
		const user = userEvent.setup();
		const cases = [
			{ locale: "zh-TW", href: "/en/quiz", dialog: "錄影尚未存檔", leave: "仍要離開", expected: "en" },
			{ locale: "en", href: "/quiz", dialog: "Recording not saved", leave: "Leave anyway", expected: "zh-TW" },
		] as const;

		for (const testCase of cases) {
			setTestLocale(testCase.locale);
			const { unmount } = render(<Scoreboard matchId="m1" />);

			const link = document.createElement("a");
			link.setAttribute("href", testCase.href);
			link.textContent = "switch";
			document.body.appendChild(link);

			await user.click(link);
			const dialog = screen.getByRole("alertdialog", { name: testCase.dialog });
			expect(push).not.toHaveBeenCalled();

			await user.click(within(dialog).getByRole("button", { name: testCase.leave }));
			expect(push).toHaveBeenCalledWith("/quiz", { locale: testCase.expected });

			push.mockClear();
			link.remove();
			unmount();
		}
	});
});
