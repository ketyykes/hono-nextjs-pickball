// components/matchmaker/RoundControls.en.test.tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { createTranslator } from "next-intl";
import { RoundControls } from "./RoundControls";
import type { RoundControlsProps } from "./RoundControls";
import { createRoundSettings } from "@/lib/matchmaker/round-settings";
import type { RoundSettings } from "@/lib/matchmaker/round-settings";
import type { Round, RoundMatch } from "@pickball/core/matchmaker/round-types";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";

const tControls = createTranslator({ locale: "en", messages: en, namespace: "matchStage.controls" });

function buildProps(overrides: Partial<RoundControlsProps> = {}): RoundControlsProps {
	return {
		settings: createRoundSettings(),
		onSettingsChange: vi.fn(),
		round: null,
		activePlayerCount: 10,
		matchSlots: {},
		setTargetScore: vi.fn(),
		setTimerDuration: vi.fn(),
		startTimer: vi.fn(),
		onGenerate: vi.fn(),
		onReset: vi.fn(),
		...overrides,
	};
}

function buildSettings(overrides: Partial<RoundSettings> = {}): RoundSettings {
	return { ...createRoundSettings(), ...overrides };
}

function buildMatch(overrides: Partial<RoundMatch> = {}): RoundMatch {
	return {
		id: "match-1",
		courtNumber: 1,
		format: "singles",
		teams: [
			{ playerIds: ["p1"], rating: 3 },
			{ playerIds: ["p2"], rating: 3 },
		],
		status: "pending",
		scores: null,
		winner: null,
		completedAt: null,
		playerRatings: [
			{ playerId: "p1", before: 3, after: null },
			{ playerId: "p2", before: 3, after: null },
		],
		...overrides,
	};
}

function buildRound(overrides: Partial<Round> = {}): Round {
	return {
		roundNumber: 1,
		createdAt: "2026-08-23T00:00:00.000Z",
		format: "singles",
		courtCount: 1,
		targetScore: 11,
		scoringMode: "sideOut",
		matches: [buildMatch()],
		restingPlayerIds: [],
		seenSignatures: { teammateKeys: [], opponentKeys: [], fullMatchKeys: [] },
		timer: null,
		...overrides,
	};
}

describe("RoundControls 英文語系", () => {
	it("英文語系下本輪設定的群組標籤、選項與操作按鈕為英文", () => {
		setTestLocale("en");
		const { container } = render(<RoundControls {...buildProps()} />);

		const groups = screen.getAllByRole("radiogroup");
		expect(groups.map((group) => group.getAttribute("aria-label"))).toEqual([
			en.matchStage.controls.format,
			en.matchStage.controls.targetScore,
			en.matchStage.controls.timer,
		]);

		expect(screen.getByText(en.matchStage.controls.courtCount)).toBeTruthy();
		expect(screen.getByRole("button", { name: en.matchStage.controls.decreaseCourts })).toBeTruthy();
		expect(screen.getByRole("button", { name: en.matchStage.controls.increaseCourts })).toBeTruthy();

		const formatOptions = within(groups[0]).getAllByRole("radio");
		expect(formatOptions.map((option) => option.textContent)).toEqual([
			en.matchmakerLabels.format.singles,
			en.matchmakerLabels.format.doubles,
		]);

		const timerOptions = within(groups[2]).getAllByRole("radio");
		expect(timerOptions.map((option) => option.textContent)).toEqual([
			en.matchStage.controls.timerOff,
			tControls("timerOption", { minutes: 10 }),
			tControls("timerOption", { minutes: 15 }),
			tControls("timerOption", { minutes: 20 }),
		]);

		expect(screen.getByRole("button", { name: en.matchStage.controls.generate })).toBeTruthy();
		expect(container.textContent ?? "").not.toMatch(CJK_PATTERN);
	});

	it("英文語系下人數不足說明依對戰方式與人數呈現英文單複數", () => {
		setTestLocale("en");

		function renderMessage(format: "singles" | "doubles", activePlayerCount: number): string {
			const view = render(
				<RoundControls {...buildProps({ settings: buildSettings({ format }), activePlayerCount })} />,
			);
			const message = view.container.querySelector("p.text-destructive")?.textContent ?? "";
			view.unmount();
			return message;
		}

		const singlesOne = renderMessage("singles", 1);
		const doublesThree = renderMessage("doubles", 3);
		const singlesZero = renderMessage("singles", 0);
		const doublesZero = renderMessage("doubles", 0);

		expect(singlesOne).toBe(
			tControls("insufficientPlayers", { format: "singles", required: 2, available: 1 }),
		);
		expect(doublesThree).toBe(
			tControls("insufficientPlayers", { format: "doubles", required: 4, available: 3 }),
		);
		expect(singlesZero).toBe(
			tControls("insufficientPlayers", { format: "singles", required: 2, available: 0 }),
		);
		expect(doublesZero).toBe(
			tControls("insufficientPlayers", { format: "doubles", required: 4, available: 0 }),
		);

		// 單複數三個分支（=0、one、other）與 format 兩個分支的結果各不相同。
		expect(new Set([singlesOne, doublesThree, singlesZero, doublesZero]).size).toBe(4);
		expect(singlesOne).toContain("only 1 player is");
		expect(doublesThree).toContain("only 3 players are");
		expect(singlesZero).toContain("no players are");
		// format select 的兩支分別帶出對戰方式名稱。
		expect(singlesOne.startsWith(en.matchmakerLabels.format.singles)).toBe(true);
		expect(doublesThree.startsWith(en.matchmakerLabels.format.doubles)).toBe(true);
		for (const message of [singlesOne, doublesThree, singlesZero, doublesZero]) {
			expect(message).not.toMatch(CJK_PATTERN);
		}
	});

	it("英文語系下計分已開始時目標分數與計時的鎖定原因為英文", () => {
		setTestLocale("en");
		const round = buildRound({
			timer: { durationMinutes: 10, startedAt: null },
			matches: [
				buildMatch({
					status: "completed",
					scores: { teamA: 11, teamB: 5 },
					winner: "teamA",
					completedAt: "2026-08-23T01:00:00.000Z",
					playerRatings: [
						{ playerId: "p1", before: 3, after: 3.1 },
						{ playerId: "p2", before: 3, after: 2.9 },
					],
				}),
			],
		});
		const { container } = render(<RoundControls {...buildProps({ round })} />);

		// 兩段原因各自限定在自己的區塊內，才抓得到兩種原因對調。
		const targetBlock = screen.getByRole("radiogroup", { name: en.matchStage.controls.targetScore })
			.parentElement as HTMLElement;
		const timerBlock = screen.getByRole("radiogroup", { name: en.matchStage.controls.timer })
			.parentElement as HTMLElement;
		expect(within(targetBlock).getByText(en.matchStage.controls.targetScoreLocked)).toBeTruthy();
		expect(within(targetBlock).queryByText(en.matchStage.controls.timerLocked)).toBeNull();
		expect(within(timerBlock).getByText(en.matchStage.controls.timerLocked)).toBeTruthy();
		expect(within(timerBlock).queryByText(en.matchStage.controls.targetScoreLocked)).toBeNull();
		expect(container.textContent ?? "").not.toMatch(CJK_PATTERN);
	});
});

describe("RoundControls 英文計分方式選擇器", () => {
	it("英文語系的計分方式選擇器與鎖定原因為英文", () => {
		setTestLocale("en");
		const round = buildRound({
			scoringMode: "rally",
			matches: [
				buildMatch({
					status: "completed",
					scores: { teamA: 11, teamB: 5 },
					winner: "teamA",
					completedAt: "2026-08-23T01:00:00.000Z",
				}),
			],
		});
		// 新翻譯 key 與新 prop 尚未存在時以寬鬆型別與展開物件取用，讓測試在執行期而非型別檢查失敗。
		const controls: Record<string, string> = en.matchStage.controls;
		const extraProps = { setScoringMode: vi.fn() };
		const { container } = render(<RoundControls {...buildProps({ round })} {...extraProps} />);

		const scoringGroup = screen.getByRole("radiogroup", { name: "Scoring" });
		expect(within(scoringGroup).getAllByRole("radio").map((radio) => radio.textContent)).toEqual([
			"Side-out",
			"Rally",
		]);
		expect(within(scoringGroup.parentElement as HTMLElement).getByText(controls.scoringModeLocked)).toBeTruthy();
		expect(container.textContent ?? "").not.toMatch(CJK_PATTERN);
	});
});

describe("RoundControls 中文語系", () => {
	// 變更前的字面量取自 main 的 RoundControls.tsx：既有中文測試只以正規式比對人數，
	// 這裡把整句與單打、雙打兩個 select 分支逐字釘住（加入即綠，屬 regression guard）。
	it("中文語系下 RoundControls 的人數不足說明各分支與變更前逐字相同", () => {
		setTestLocale("zh-TW");

		function renderMessage(format: "singles" | "doubles", activePlayerCount: number): string {
			const view = render(
				<RoundControls {...buildProps({ settings: buildSettings({ format }), activePlayerCount })} />,
			);
			const message = view.container.querySelector("p.text-destructive")?.textContent ?? "";
			view.unmount();
			return message;
		}

		expect(renderMessage("singles", 1)).toBe(
			"單打每場所需人數為 2 人，目前可出場人數為 1 人，請至名單頁調整暫停出場狀態或新增參賽者。",
		);
		expect(renderMessage("doubles", 3)).toBe(
			"雙打每場所需人數為 4 人，目前可出場人數為 3 人，請至名單頁調整暫停出場狀態或新增參賽者。",
		);
		expect(renderMessage("singles", 0)).toBe(
			"單打每場所需人數為 2 人，目前可出場人數為 0 人，請至名單頁調整暫停出場狀態或新增參賽者。",
		);
	});
});
