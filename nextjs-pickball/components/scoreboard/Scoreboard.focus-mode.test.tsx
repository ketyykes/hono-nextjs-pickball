import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import type { RecordingSnapshot } from "@/lib/scoreboard/recording/session-store";
import zhTW from "@/messages/zh-TW.json";
import { Scoreboard } from "./Scoreboard";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const state = createInitialState();
vi.mock("@/hooks/useScoreboardStore", () => ({
	useScoreboardStore: () => [state, vi.fn(), "standalone", "local"],
}));

// 直向才會顯示轉向提示
vi.mock("@/hooks/useOrientation", () => ({ useOrientation: () => "portrait" }));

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

const text = zhTW.scoreboard;

function hintBanner(): HTMLElement {
	const banner = screen.getByText(text.orientationHint.message).closest<HTMLElement>('[role="status"]');
	if (banner === null) throw new Error("找不到轉向提示橫幅");
	return banner;
}

beforeEach(() => {
	sessionStorage.clear();
});

afterEach(() => {
	sessionStorage.clear();
});

describe("Scoreboard 專注模式", () => {
	it("直向專注模式的提示橫幅右側讓出退出鈕的位置", async () => {
		const user = userEvent.setup();
		render(<Scoreboard />);
		expect([...hintBanner().classList]).not.toContain("pr-14");

		await user.click(screen.getByRole("button", { name: text.focus.enter }));
		expect([...hintBanner().classList]).toContain("pr-14");

		await user.click(screen.getByRole("button", { name: text.focus.exit }));
		expect([...hintBanner().classList]).not.toContain("pr-14");
	});
});
