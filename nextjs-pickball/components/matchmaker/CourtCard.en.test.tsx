// components/matchmaker/CourtCard.en.test.tsx
import { afterEach, describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createTranslator } from "next-intl";
import { CourtCard } from "./CourtCard";
import type { CourtCardProps } from "./CourtCard";
import type { Player } from "@pickball/core/matchmaker/types";
import type { Round, RoundMatch } from "@pickball/core/matchmaker/round-types";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import { useSession } from "@/hooks/useSession";
import { putRemoteSlot } from "@/lib/sync/round-api";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { setTestLocale } from "@/tests/i18n-mock";

vi.mock("@/hooks/useSession", () => ({
	useSession: vi.fn(() => ({
		status: "ready",
		authEnabled: false,
		user: null,
		refresh: vi.fn(),
	})),
}));
vi.mock("@/lib/sync/round-api", () => ({ putRemoteSlot: vi.fn() }));

const tCourt = createTranslator({ locale: "en", messages: en, namespace: "matchStage.court" });
const tScoreEntry = createTranslator({ locale: "en", messages: en, namespace: "matchStage.scoreEntry" });
const tLabels = createTranslator({ locale: "en", messages: en, namespace: "matchmakerLabels" });

function buildPlayer(overrides: Partial<Player> = {}): Player {
	return {
		id: "p1",
		name: "Alex",
		gender: "male",
		colorFrom: "#0E6B63",
		colorTo: "#134E4A",
		rating: 3,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: "2026-08-23T00:00:00.000Z",
		...overrides,
	};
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

function buildProps(overrides: Partial<CourtCardProps> = {}): CourtCardProps {
	return {
		match: buildMatch(),
		players: [
			buildPlayer({ id: "p1", name: "Alex" }),
			buildPlayer({ id: "p2", name: "Blair", gender: "female" }),
		],
		round: buildRound(),
		matchSlot: null,
		onSubmitScore: vi.fn(),
		submitError: null,
		onSwapPlayer: vi.fn(),
		swapError: null,
		...overrides,
	};
}

const DOUBLES_PLAYERS = [
	buildPlayer({ id: "p1", name: "Alex" }),
	buildPlayer({ id: "p2", name: "Blair", gender: "female" }),
	buildPlayer({ id: "p3", name: "Casey" }),
	buildPlayer({ id: "p4", name: "Drew", gender: "female" }),
];

function buildDoublesMatch(overrides: Partial<RoundMatch> = {}): RoundMatch {
	return buildMatch({
		format: "doubles",
		teams: [
			{ playerIds: ["p1", "p2"], rating: 6 },
			{ playerIds: ["p3", "p4"], rating: 6 },
		],
		...overrides,
	});
}

describe("CourtCard 英文語系", () => {
	afterEach(() => {
		vi.mocked(useSession).mockReturnValue({
			status: "ready",
			authEnabled: false,
			user: null,
			refresh: vi.fn(),
		});
		vi.mocked(putRemoteSlot).mockReset();
	});

	it("英文語系下場地標題、隊名、勝與平手標籤為英文", () => {
		setTestLocale("en");
		const win = render(
			<CourtCard
				{...buildProps({
					match: buildMatch({
						courtNumber: 3,
						status: "completed",
						scores: { teamA: 11, teamB: 7 },
						winner: "teamA",
						completedAt: "2026-08-23T13:05:00.000Z",
						playerRatings: [
							{ playerId: "p1", before: 3, after: 3.1 },
							{ playerId: "p2", before: 3, after: 2.9 },
						],
					}),
				})}
			/>,
		);

		expect(win.getByRole("heading", { name: tCourt("title", { number: 3 }) })).toBeTruthy();
		// 兩隊各自分別斷言：隊名對調或勝標籤掛錯隊都會轉紅。
		expect(win.getByTestId("court-match-1-team-a").textContent).toBe(
			`${tLabels("team.teamA")}${tCourt("win")}`,
		);
		expect(win.getByTestId("court-match-1-team-b").textContent).toBe(tLabels("team.teamB"));
		expect(win.queryByText(tLabels("draw"))).toBeNull();
		expect(win.container.textContent ?? "").not.toMatch(CJK_PATTERN);
		win.unmount();

		const draw = render(
			<CourtCard
				{...buildProps({
					match: buildMatch({
						status: "completed",
						scores: { teamA: 9, teamB: 9 },
						winner: "draw",
						completedAt: "2026-08-23T13:05:00.000Z",
						playerRatings: [
							{ playerId: "p1", before: 3, after: 3 },
							{ playerId: "p2", before: 3, after: 3 },
						],
					}),
				})}
			/>,
		);
		expect(draw.getByText(tLabels("draw"))).toBeTruthy();
		expect(draw.getByTestId("court-match-1-team-a").textContent).toBe(tLabels("team.teamA"));
		expect(draw.getByTestId("court-match-1-team-b").textContent).toBe(tLabels("team.teamB"));
		expect(draw.queryByText(tCourt("win"))).toBeNull();
		expect(draw.container.textContent ?? "").not.toMatch(CJK_PATTERN);
		draw.unmount();

		// 單打且 teamB 勝：勝標籤落在第二隊。
		const winB = render(
			<CourtCard
				{...buildProps({
					match: buildMatch({
						status: "completed",
						scores: { teamA: 5, teamB: 11 },
						winner: "teamB",
						completedAt: "2026-08-23T13:05:00.000Z",
						playerRatings: [
							{ playerId: "p1", before: 3, after: 2.9 },
							{ playerId: "p2", before: 3, after: 3.1 },
						],
					}),
				})}
			/>,
		);
		expect(winB.getByTestId("court-match-1-team-a").textContent).toBe(tLabels("team.teamA"));
		expect(winB.getByTestId("court-match-1-team-b").textContent).toBe(
			`${tLabels("team.teamB")}${tCourt("win")}`,
		);
	});

	it("英文語系下雙打組成標示為英文", () => {
		setTestLocale("en");
		const cases = [
			["mixed", en.matchmakerLabels.doublesComposition.mixed],
			["mens", en.matchmakerLabels.doublesComposition.mens],
			["womens", en.matchmakerLabels.doublesComposition.womens],
			["general", en.matchmakerLabels.doublesComposition.general],
		] as const;
		const allLabels = cases.map(([, label]) => label);

		for (const [doublesComposition, expectedLabel] of cases) {
			const view = render(
				<CourtCard
					{...buildProps({
						match: buildDoublesMatch({ doublesComposition }),
						players: DOUBLES_PLAYERS,
					})}
				/>,
			);
			expect(view.getByText(expectedLabel)).toBeTruthy();
			// 其餘三種組成不得出現，才抓得到組成之間對調。
			for (const other of allLabels.filter((label) => label !== expectedLabel)) {
				expect(view.queryByText(other)).toBeNull();
			}
			view.unmount();
		}
	});

	it("英文語系下計分板入口、計分中標示與換人操作為英文", async () => {
		setTestLocale("en");

		const withSlot = render(
			<CourtCard
				{...buildProps({
					matchSlot: { ...createInitialState({ matchId: "match-1" }), status: "playing" },
				})}
			/>,
		);
		expect(withSlot.getByText(tCourt("scoring"))).toBeTruthy();
		expect(withSlot.getByRole("link", { name: tCourt("continueScoring") })).toBeTruthy();
		expect(withSlot.queryByText(tCourt("openScoreboard"))).toBeNull();
		withSlot.unmount();

		const withoutSlot = render(<CourtCard {...buildProps()} />);
		expect(withoutSlot.getByRole("link", { name: tCourt("openScoreboard") })).toBeTruthy();
		expect(withoutSlot.queryByText(tCourt("scoring"))).toBeNull();
		expect(withoutSlot.queryByText(tCourt("continueScoring"))).toBeNull();

		// 休息名單沒有可換的人：換人觸發器停用，可及名稱與可見文字各自帶出無可換之人。
		const noCandidate = withoutSlot.getAllByRole("combobox");
		expect(noCandidate.map((trigger) => trigger.getAttribute("aria-label"))).toEqual([
			tCourt("swapTriggerNoCandidate", { name: "Alex" }),
			tCourt("swapTriggerNoCandidate", { name: "Blair" }),
		]);
		for (const trigger of noCandidate) {
			expect((trigger as HTMLButtonElement).disabled).toBe(true);
			expect(trigger.textContent).toContain(tCourt("noCandidate"));
		}
		withoutSlot.unmount();

		// 有可換的人：換人觸發器可用，名稱與可見文字為「換人」分支。
		const withCandidate = render(
			<CourtCard
				{...buildProps({
					players: [
						buildPlayer({ id: "p1", name: "Alex" }),
						buildPlayer({ id: "p2", name: "Blair", gender: "female" }),
						buildPlayer({ id: "p5", name: "Eden" }),
					],
					round: buildRound({ restingPlayerIds: ["p5"] }),
				})}
			/>,
		);
		const triggers = withCandidate.getAllByRole("combobox");
		expect(triggers.map((trigger) => trigger.getAttribute("aria-label"))).toEqual([
			tCourt("swapTrigger", { name: "Alex" }),
			tCourt("swapTrigger", { name: "Blair" }),
		]);
		for (const trigger of triggers) {
			expect((trigger as HTMLButtonElement).disabled).toBe(false);
			expect(trigger.textContent).toContain(tCourt("swap"));
		}
		expect(withCandidate.container.textContent ?? "").not.toMatch(CJK_PATTERN);
		withCandidate.unmount();

		// 建立計分板失敗訊息（雲端入口）為英文。
		vi.mocked(useSession).mockReturnValue({
			status: "ready",
			authEnabled: true,
			user: { id: "user-a", email: "a@example.com", name: "A" },
			refresh: vi.fn().mockResolvedValue(undefined),
		});
		vi.mocked(putRemoteSlot).mockResolvedValue({ kind: "unauthorized" });
		render(<CourtCard {...buildProps({ remoteNavigate: vi.fn() })} />);
		await userEvent.setup().click(screen.getByRole("link", { name: tCourt("openScoreboard") }));
		await waitFor(() => expect(screen.getByRole("alert").textContent).toBe(tCourt("scoreboardFailed")));
	});

	it("英文語系下比分輸入與球員格的性別、強度與觸頂標示為英文", () => {
		setTestLocale("en");
		const players = [
			buildPlayer({ id: "p1", name: "Alex", gender: "male", rating: 8 }),
			buildPlayer({ id: "p2", name: "Blair", gender: "female", rating: 1 }),
			buildPlayer({ id: "p3", name: "Casey", gender: "other", rating: 4.5 }),
			buildPlayer({ id: "p4", name: "Drew", gender: "male", rating: 3.25 }),
		];
		const { container } = render(
			<CourtCard
				{...buildProps({
					match: buildDoublesMatch({ courtNumber: 2, doublesComposition: "general" }),
					players,
				})}
			/>,
		);

		// 兩個比分欄位依序為第一隊、第二隊，各自分別斷言才抓得到對調。
		const inputs = screen.getAllByRole("textbox");
		expect(inputs).toHaveLength(2);
		expect(inputs[0]).toBe(screen.getByLabelText(tScoreEntry("teamScore", { team: "teamA" })));
		expect(inputs[1]).toBe(screen.getByLabelText(tScoreEntry("teamScore", { team: "teamB" })));
		expect(tScoreEntry("teamScore", { team: "teamA" })).not.toBe(
			tScoreEntry("teamScore", { team: "teamB" }),
		);
		// teamScore 的 select 分支與 matchmakerLabels.team 的隊名必須一致，兩份文案才不會各自漂移。
		expect(tScoreEntry("teamScore", { team: "teamA" }).startsWith(en.matchmakerLabels.team.teamA)).toBe(true);
		expect(tScoreEntry("teamScore", { team: "teamB" }).startsWith(en.matchmakerLabels.team.teamB)).toBe(true);
		expect(screen.getByRole("button", { name: en.matchStage.scoreEntry.submit })).toBeTruthy();
		expect(screen.getByRole("group", { name: tCourt("scoreGroup", { number: 2 }) })).toBeTruthy();

		// 球員格：male／female／other 三個 select 分支各自渲染，並與 gender.* 的值一致。
		const expectations = [
			{ id: "p1", gender: "male", rating: "8.00", genderText: en.matchmakerLabels.gender.male },
			{ id: "p2", gender: "female", rating: "1.00", genderText: en.matchmakerLabels.gender.female },
			{ id: "p3", gender: "other", rating: "4.50", genderText: en.matchmakerLabels.gender.other },
			{ id: "p4", gender: "male", rating: "3.25", genderText: en.matchmakerLabels.gender.male },
		] as const;
		for (const { id, gender, rating, genderText } of expectations) {
			const tile = screen.getByTestId(`player-tile-${id}`);
			const summary = tLabels("playerSummary", { gender, rating });
			expect(within(tile).getByText(summary)).toBeTruthy();
			expect(summary.startsWith(genderText)).toBe(true);
			expect(summary).toContain(rating);
		}

		// 觸頂與觸底標示各落在對的球員格，未觸界者沒有標示。
		const upper = en.matchStage.tile.atUpperBound;
		const lower = en.matchStage.tile.atLowerBound;
		expect(within(screen.getByTestId("player-tile-p1")).getByText(upper)).toBeTruthy();
		expect(within(screen.getByTestId("player-tile-p1")).queryByText(lower)).toBeNull();
		expect(within(screen.getByTestId("player-tile-p2")).getByText(lower)).toBeTruthy();
		expect(within(screen.getByTestId("player-tile-p2")).queryByText(upper)).toBeNull();
		expect(within(screen.getByTestId("player-tile-p3")).queryByText(upper)).toBeNull();
		expect(within(screen.getByTestId("player-tile-p3")).queryByText(lower)).toBeNull();

		// 場地卡文字移除球員姓名後不含中日韓字元。
		let text = container.textContent ?? "";
		for (const player of players) {
			text = text.split(player.name).join("");
		}
		expect(text).not.toMatch(CJK_PATTERN);
	});
});

describe("CourtCard 中文語系", () => {
	// 期望值取自 main 的 CourtCard.tsx、ScoreEntry.tsx、PlayerTile.tsx 字面量。
	// 既有中文測試對性別只以正規式比對「男」「女」、未渲染「其他」，也沒有逐字比對整段摘要，
	// 這裡補上（加入即綠，屬 regression guard）。
	it("中文語系下 CourtCard 的球員格與比分欄位各分支與變更前逐字相同", () => {
		setTestLocale("zh-TW");
		const players = [
			buildPlayer({ id: "p1", name: "王小明", gender: "male", rating: 8 }),
			buildPlayer({ id: "p2", name: "陳小華", gender: "female", rating: 1 }),
			buildPlayer({ id: "p3", name: "林大同", gender: "other", rating: 4.5 }),
			buildPlayer({ id: "p4", name: "張三", gender: "male", rating: 3 }),
		];
		render(
			<CourtCard
				{...buildProps({
					match: buildDoublesMatch({ courtNumber: 2, doublesComposition: "general" }),
					players,
				})}
			/>,
		);

		expect(within(screen.getByTestId("player-tile-p1")).getByText("男 · 強度 8.00")).toBeTruthy();
		expect(within(screen.getByTestId("player-tile-p2")).getByText("女 · 強度 1.00")).toBeTruthy();
		expect(within(screen.getByTestId("player-tile-p3")).getByText("其他 · 強度 4.50")).toBeTruthy();
		expect(within(screen.getByTestId("player-tile-p4")).getByText("男 · 強度 3.00")).toBeTruthy();

		const inputs = screen.getAllByRole("textbox");
		expect(inputs[0]).toBe(screen.getByLabelText("第一隊比分"));
		expect(inputs[1]).toBe(screen.getByLabelText("第二隊比分"));
		expect(screen.getByRole("button", { name: "送出比分" })).toBeTruthy();
		expect(screen.getByRole("group", { name: "第 2 場地比分" })).toBeTruthy();
		expect(screen.getByRole("heading", { name: "第 2 場地" })).toBeTruthy();
	});

	it("中文語系下 CourtCard 的計分板入口與換人觸發器各分支與變更前逐字相同", () => {
		setTestLocale("zh-TW");
		const withSlot = render(
			<CourtCard
				{...buildProps({
					matchSlot: { ...createInitialState({ matchId: "match-1" }), status: "playing" },
				})}
			/>,
		);
		expect(withSlot.getByText("計分中")).toBeTruthy();
		expect(withSlot.getByRole("link", { name: "繼續計分" })).toBeTruthy();
		withSlot.unmount();

		const withoutSlot = render(<CourtCard {...buildProps()} />);
		expect(withoutSlot.getByRole("link", { name: "進入計分板" })).toBeTruthy();
		withoutSlot.unmount();

		const withCandidate = render(
			<CourtCard
				{...buildProps({
					players: [
						buildPlayer({ id: "p1", name: "王小明" }),
						buildPlayer({ id: "p2", name: "陳小華", gender: "female" }),
						buildPlayer({ id: "p5", name: "林大同" }),
					],
					round: buildRound({ restingPlayerIds: ["p5"] }),
				})}
			/>,
		);
		const triggers = withCandidate.getAllByRole("combobox");
		expect(triggers.map((trigger) => trigger.getAttribute("aria-label"))).toEqual([
			"替 王小明 換人",
			"替 陳小華 換人",
		]);
		for (const trigger of triggers) {
			expect(trigger.textContent).toBe("換人");
		}
	});
});
