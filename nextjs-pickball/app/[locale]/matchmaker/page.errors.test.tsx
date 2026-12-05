import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import MatchmakerPage from "./page";
import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";
import { STORAGE_KEY as ROSTER_KEY } from "@/lib/matchmaker/storage";

// 失敗結果一律由真實核心函式產生，測試才會跟著核心的錯誤碼一起演進；
// 工廠函式在 import 之前執行，所以核心模組以動態匯入取得
const scenario = await vi.hoisted(async () => {
	const core = await import("@pickball/core/matchmaker/round");
	const now = "2026-12-05T00:00:00.000Z";
	const players = ["p1", "p2"].map((id) => ({
		id,
		name: `球員${id}`,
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
	const newMatchId = () => `m${++matchSeq}`;

	const created = core.createRound({
		players,
		format: "singles",
		courtCount: 1,
		previousRound: null,
		now,
		newMatchId,
	});
	if (!created.ok) {
		throw new Error("測試前置的回合必須建立成功");
	}
	const round = created.round;
	const matchId = round.matches[0].id;

	// 取出失敗結果；成功即代表前置條件錯了，直接丟錯讓測試在源頭失敗
	function failureOf<T extends { ok: boolean }>(result: T): Extract<T, { ok: false }> {
		if (result.ok) {
			throw new Error("測試前置必須產生失敗結果");
		}
		return result as Extract<T, { ok: false }>;
	}

	const failures = {
		generate: failureOf(
			core.createRound({
				players: [],
				format: "singles",
				courtCount: 1,
				previousRound: null,
				now,
				newMatchId,
			}),
		),
		reset: failureOf(core.resetIncompleteMatches(null, [], { newMatchId })),
		submit: failureOf(core.submitScore({ round, players, matchId, rawScoreA: "", rawScoreB: "", now })),
		swap: failureOf(core.swapMatchPlayer(round, "no-such-match", "p1", "p2", players)),
	};

	return {
		players,
		round,
		matchId,
		failures,
		// 測試可覆寫 generateRound 的回傳值，模擬 hooks 自行組成的失敗
		generateOverride: null as
			| null
			| { ok: false; code: string; message: string }
			| { ok: false; code: string; messageKey: "cloudNotReady" | "noActiveRound" | "rosterNotReady" | "submitInProgress" },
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

vi.mock("@/hooks/useRoundStore", () => ({
	useRoundStore: () => ({
		round: scenario.round,
		history: [],
		droppedCount: 0,
		generateRound: () => scenario.generateOverride ?? scenario.failures.generate,
		resetIncompleteMatches: () => scenario.failures.reset,
		submitScore: () => scenario.failures.submit,
		setTargetScore: vi.fn(),
		setTimerDuration: vi.fn(),
		startTimer: vi.fn(),
		swapMatchPlayer: () => scenario.failures.swap,
		syncStatus: "local",
		remoteMatchSlots: null,
	}),
}));

// 替身只依賴 props 介面，不依賴任何按鈕文字，元件文案翻譯後測試不必跟著改
vi.mock("@/components/matchmaker/RoundControls", () => ({
	RoundControls: (props: { settings: unknown; onGenerate: (settings: unknown) => void; onReset: () => void }) => (
		<div>
			<button type="button" data-testid="trigger-generate" onClick={() => props.onGenerate(props.settings)} />
			<button type="button" data-testid="trigger-reset" onClick={() => props.onReset()} />
		</div>
	),
}));

vi.mock("@/components/matchmaker/EmptyStage", () => ({
	EmptyStage: (props: { onGenerate: () => void }) => (
		<button type="button" data-testid="trigger-empty-generate" onClick={() => props.onGenerate()} />
	),
}));

vi.mock("@/components/matchmaker/MatchStage", () => ({
	MatchStage: (props: {
		onSubmitScore: (matchId: string, rawScoreA: string, rawScoreB: string) => void;
		onSwapPlayer: (matchId: string, outPlayerId: string, inPlayerId: string) => void;
		submitError: { matchId: string; message: string } | null;
		swapError: { matchId: string; message: string } | null;
	}) => (
		<div>
			<button
				type="button"
				data-testid="trigger-submit"
				onClick={() => props.onSubmitScore(scenario.matchId, "", "")}
			/>
			<button
				type="button"
				data-testid="trigger-swap"
				onClick={() => props.onSwapPlayer("no-such-match", "p1", "p2")}
			/>
			<span data-testid="submit-error">{props.submitError?.message ?? ""}</span>
			<span data-testid="swap-error">{props.swapError?.message ?? ""}</span>
		</div>
	),
}));

function textOf(testId: string): string {
	return screen.getByTestId(testId).textContent ?? "";
}

describe("對戰頁的失敗訊息語系", () => {
	beforeEach(() => {
		localStorage.clear();
		// 回合內的球員須存在於名單，匯出場景才組得出來
		localStorage.setItem(ROSTER_KEY, JSON.stringify({ version: 1, players: scenario.players }));
	});

	afterEach(() => {
		scenario.generateOverride = null;
	});

	it("英文語系下產生本輪與重排的失敗顯示英文訊息", () => {
		setTestLocale("en");
		render(<MatchmakerPage />);

		fireEvent.click(screen.getByTestId("trigger-generate"));
		const generateAlert = screen.getByRole("alert").textContent ?? "";
		expect(generateAlert).toBe(en.errors.round.emptyRoster);
		expect(generateAlert).not.toMatch(CJK_PATTERN);

		fireEvent.click(screen.getByTestId("trigger-reset"));
		const resetAlert = screen.getByRole("alert").textContent ?? "";
		expect(resetAlert).toBe(en.errors.round.noRoundToReset);
		expect(resetAlert).not.toMatch(CJK_PATTERN);
	});

	it("英文語系下送出比分與換人的失敗訊息為英文", () => {
		setTestLocale("en");
		render(<MatchmakerPage />);

		fireEvent.click(screen.getByTestId("trigger-submit"));
		fireEvent.click(screen.getByTestId("trigger-swap"));

		expect(textOf("submit-error")).toBe(en.errors.score.emptyField);
		expect(textOf("swap-error")).toBe(en.errors.swap.matchNotFound);
	});

	// regression guard：實作前即綠，防止接線後中文改變
	it("中文語系下四種失敗訊息與核心 message 逐字相同", () => {
		render(<MatchmakerPage />);

		fireEvent.click(screen.getByTestId("trigger-generate"));
		expect(screen.getByRole("alert").textContent).toBe(scenario.failures.generate.message);

		fireEvent.click(screen.getByTestId("trigger-reset"));
		expect(screen.getByRole("alert").textContent).toBe(scenario.failures.reset.message);

		fireEvent.click(screen.getByTestId("trigger-submit"));
		expect(textOf("submit-error")).toBe(scenario.failures.submit.message);

		fireEvent.click(screen.getByTestId("trigger-swap"));
		expect(textOf("swap-error")).toBe(scenario.failures.swap.message);
	});

	// regression guard：實作前即綠，防止把 hooks 借用的 code 拿去查表
	it("沒有錯誤碼的失敗在英文語系仍顯示原訊息", () => {
		const message = "雲端資料尚未載入完成，請稍後再試。";
		scenario.generateOverride = { ok: false, code: "empty-roster", message };
		setTestLocale("en");
		render(<MatchmakerPage />);

		fireEvent.click(screen.getByTestId("trigger-generate"));

		expect(screen.getByRole("alert").textContent).toBe(message);
	});

	// hooks 自組的失敗只帶 messageKey，文案要跟著目前語系走
	it("hooks 自組的失敗依語系顯示 roundStore 的文案", () => {
		scenario.generateOverride = { ok: false, code: "empty-roster", messageKey: "cloudNotReady" };
		setTestLocale("en");
		const { unmount } = render(<MatchmakerPage />);

		fireEvent.click(screen.getByTestId("trigger-generate"));
		const englishAlert = screen.getByRole("alert").textContent ?? "";
		expect(englishAlert).toBe(en.roundStore.cloudNotReady);
		expect(englishAlert).not.toMatch(CJK_PATTERN);
		unmount();

		setTestLocale("zh-TW");
		const { unmount: unmount2 } = render(<MatchmakerPage />);
		fireEvent.click(screen.getByTestId("trigger-generate"));
		expect(screen.getByRole("alert").textContent).toBe("雲端資料尚未載入完成，請稍後再試。");
		unmount2();

		// 重排、送出比分、換人三個 handler 也要走同一條翻譯路徑：
		// 暫時把替身回傳的失敗換成只帶 messageKey 的結果，結束後還原
		const original = { ...scenario.failures };
		const withKey = (code: string, messageKey: "cloudNotReady" | "noActiveRound" | "rosterNotReady") =>
			({ ok: false, code, messageKey }) as never;
		try {
			scenario.failures.reset = withKey("no-round", "cloudNotReady");
			scenario.failures.submit = withKey("scoring-failed", "rosterNotReady");
			scenario.failures.swap = withKey("match-not-found", "noActiveRound");

			setTestLocale("en");
			const english = render(<MatchmakerPage />);
			fireEvent.click(screen.getByTestId("trigger-reset"));
			fireEvent.click(screen.getByTestId("trigger-submit"));
			fireEvent.click(screen.getByTestId("trigger-swap"));
			expect(screen.getByRole("alert").textContent).toBe(en.roundStore.cloudNotReady);
			expect(textOf("submit-error")).toBe(en.roundStore.rosterNotReady);
			expect(textOf("swap-error")).toBe(en.roundStore.noActiveRound);
			english.unmount();

			setTestLocale("zh-TW");
			render(<MatchmakerPage />);
			fireEvent.click(screen.getByTestId("trigger-reset"));
			fireEvent.click(screen.getByTestId("trigger-submit"));
			fireEvent.click(screen.getByTestId("trigger-swap"));
			expect(screen.getByRole("alert").textContent).toBe(zhTW.roundStore.cloudNotReady);
			expect(textOf("submit-error")).toBe(zhTW.roundStore.rosterNotReady);
			expect(textOf("swap-error")).toBe(zhTW.roundStore.noActiveRound);
		} finally {
			Object.assign(scenario.failures, original);
		}
	});
});
