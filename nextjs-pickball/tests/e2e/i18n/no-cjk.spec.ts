import { test, expect } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

import {
	HISTORY_STORAGE_KEY,
	ROSTER_STORAGE_KEY,
	ROUND_STORAGE_KEY,
} from "@/lib/matchmaker/storage-keys";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";

// 英文版各路由初始渲染完成後，可見文字與可及名稱不得含中日韓字元。
// 與其他英文 spec 不同：header 不整段排除，只移除語系切換鈕（它上面的「繁體中文」是各語言以自己的文字
// 書寫的名稱），讓 navbar 與帳號入口逐路由受檢。使用者資料以英文字母種入。
// 本檔不是資料保留測試，所以用 addInitScript 種 LocalStorage（每次導覽都會重寫，是預期行為）。
// 種資料的值結構沿用 core-errors、matchmaker-play、matchmaker-data 三個 spec；等待一律以斷言為依據。
//
// 移除切換鈕與 script、style、noscript（都不是使用者讀得到的內容）後再讀 body.innerText。

const CREATED_AT = "2026-01-01T00:00:00.000Z";
const MATCH_ID = "e2e-nocjk-match-1";
const MATCH_SLOTS_KEY = "scoreboard:matches:v1";
const SESSION_TIMEOUT = 15_000;
const SNIPPET_RADIUS = 20;
const ENGLISH_NAMES = ["Amy", "Ben", "Cara", "Dan", "Eve"] as const;

const QUIZ_FIRST_QUESTION = en.quiz.progress.replace("{current}", "1").replace("{total}", "10");

interface RouteCase {
	/** 要開啟的網址，同時是 test 名稱中的 <路由> */
	route: string;
	/** 該頁主要內容出現的條件 */
	waitReady: (page: Page) => Promise<void>;
}

function buildTestPlayer(index: number) {
	return {
		id: `e2e-nocjk-player-${index}`,
		name: ENGLISH_NAMES[index - 1],
		gender: "other" as const,
		colorFrom: "#4f46e5",
		colorTo: "#818cf8",
		rating: 5,
		restCount: 0,
		gamesPlayed: 0,
		isActive: true,
		createdAt: CREATED_AT,
	};
}

// 5 位參賽者加一場尚未完成的雙打：第 5 位休息
function buildRound(players: ReturnType<typeof buildTestPlayer>[]) {
	const playing = players.slice(0, 4);
	return {
		roundNumber: 1,
		createdAt: CREATED_AT,
		format: "doubles",
		courtCount: 1,
		targetScore: 11,
		matches: [
			{
				id: MATCH_ID,
				courtNumber: 1,
				format: "doubles",
				doublesComposition: "general",
				teams: [
					{ playerIds: [playing[0].id, playing[1].id], rating: 5 },
					{ playerIds: [playing[2].id, playing[3].id], rating: 5 },
				],
				status: "pending",
				scores: null,
				winner: null,
				completedAt: null,
				playerRatings: playing.map((player) => ({ playerId: player.id, before: 5, after: null })),
			},
		],
		restingPlayerIds: [players[4].id],
		seenSignatures: { teammateKeys: [], opponentKeys: [], fullMatchKeys: [] },
		timer: null,
	};
}

// 歷史頁與統計頁預設顯示「今日」，playedAt 因此取測試當下的時間
function buildHistoryEntries(players: ReturnType<typeof buildTestPlayer>[], playedAt: string) {
	const [amy, ben, cara, dan] = players;
	return [
		{
			matchId: "e2e-nocjk-history-1",
			courtNumber: 1,
			playedAt,
			format: "singles" as const,
			teamA: { players: [{ id: amy.id, name: amy.name, ratingBefore: 5, ratingAfter: 5.1 }], rating: 5 },
			teamB: { players: [{ id: ben.id, name: ben.name, ratingBefore: 5, ratingAfter: 4.9 }], rating: 5 },
			scoreA: 11,
			scoreB: 7,
			winner: "teamA" as const,
		},
		{
			matchId: "e2e-nocjk-history-2",
			courtNumber: 2,
			playedAt,
			format: "doubles" as const,
			doublesComposition: "general" as const,
			teamA: {
				players: [
					{ id: amy.id, name: amy.name, ratingBefore: 5.1, ratingAfter: 5.2 },
					{ id: cara.id, name: cara.name, ratingBefore: 5, ratingAfter: 5.1 },
				],
				rating: 5.05,
			},
			teamB: {
				players: [
					{ id: ben.id, name: ben.name, ratingBefore: 4.9, ratingAfter: 4.8 },
					{ id: dan.id, name: dan.name, ratingBefore: 5, ratingAfter: 4.9 },
				],
				rating: 4.95,
			},
			scoreA: 11,
			scoreB: 9,
			winner: "teamA" as const,
		},
	];
}

// 綁定模式的計分板場次，與回合中的場次 id 相同；球員姓名皆為英文
function buildScoreboardSlot(players: ReturnType<typeof buildTestPlayer>[]) {
	const toNamed = (player: ReturnType<typeof buildTestPlayer>) => ({
		name: player.name,
		colorFrom: player.colorFrom,
		colorTo: player.colorTo,
		foreground: "#ffffff",
	});
	return {
		mode: "doubles",
		scores: { us: 0, them: 0 },
		servingTeam: "us",
		serverNumber: 2,
		isFirstServiceOfGame: true,
		history: [],
		status: "playing",
		winner: null,
		firstServer: "us",
		targetScore: 11,
		matchId: MATCH_ID,
		courtNumber: 1,
		teamPlayers: {
			us: [toNamed(players[0]), toNamed(players[1])],
			them: [toNamed(players[2]), toNamed(players[3])],
		},
	};
}

async function seedLocalData(page: Page): Promise<void> {
	const players = [1, 2, 3, 4, 5].map(buildTestPlayer);
	const values = {
		[ROSTER_STORAGE_KEY]: JSON.stringify({ version: 1, players }),
		[ROUND_STORAGE_KEY]: JSON.stringify({ version: 1, round: buildRound(players) }),
		[HISTORY_STORAGE_KEY]: JSON.stringify({
			version: 1,
			entries: buildHistoryEntries(players, new Date().toISOString()),
		}),
		[MATCH_SLOTS_KEY]: JSON.stringify({ [MATCH_ID]: buildScoreboardSlot(players) }),
	};
	await page.addInitScript((entries: Record<string, string>) => {
		for (const [key, value] of Object.entries(entries)) {
			window.localStorage.setItem(key, value);
		}
	}, values);
}

// 訪客：/api/session 回啟用且未登入；登入頁需要的登入方式一併給
async function routeGuestSession(page: Page): Promise<void> {
	await page.route("**/api/session", async (route: Route) => {
		await route.fulfill({
			json: {
				authEnabled: true,
				user: null,
				signInMethods: { google: true, emailPassword: true },
			},
		});
	});
}

// 訪客的同步狀態為 local（不帶屬性）；仍在等待中的區塊會帶 pending，等它們消失才算載入完成
async function waitForSyncSettled(page: Page): Promise<void> {
	await expect(page.locator('[data-sync-status="pending"]')).toHaveCount(0);
}

const ROUTES: RouteCase[] = [
	{
		route: "/en",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
		},
	},
	{
		route: "/en/tour",
		waitReady: async (page) => {
			// 進度條的 aria-valuenow 由 IntersectionObserver 在 hydration 後更新：捲到最後一個場景並等到它變成 6
			await page.locator('[data-stage-id="closing"]').scrollIntoViewIfNeeded();
			await expect(page.getByRole("progressbar", { name: en.tour.progressLabel })).toHaveAttribute(
				"aria-valuenow",
				"6",
				{ timeout: SESSION_TIMEOUT },
			);
		},
	},
	{
		route: "/en/quiz",
		waitReady: async (page) => {
			await expect(page.getByText(QUIZ_FIRST_QUESTION, { exact: true })).toBeVisible({
				timeout: SESSION_TIMEOUT,
			});
		},
	},
	{
		route: "/en/quiz/daily",
		waitReady: async (page) => {
			await expect(page.getByText("Question 1 of 5", { exact: true })).toBeVisible({
				timeout: SESSION_TIMEOUT,
			});
		},
	},
	{
		route: "/en/quiz/type",
		waitReady: async (page) => {
			await expect(page.getByText("Question 1 of 8", { exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/quiz/type/slow-cooker",
		waitReady: async (page) => {
			await expect(
				page.getByRole("main").getByRole("heading", { level: 1, name: en.playerTypes.slowCooker.name }),
			).toBeVisible();
		},
	},
	{
		route: "/en/quiz/score-call",
		waitReady: async (page) => {
			await expect(page.getByText("Practice 1 of 3, not counted", { exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/cheatsheet",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1, name: en.cheatsheet.heading, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/rulings",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1, name: en.rulings.heading, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/rule-changes",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1, name: en.ruleChanges.heading, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/drills",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1, name: en.drills.heading, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/warmup",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1, name: en.warmup.heading, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/bingo",
		waitReady: async (page) => {
			// 卡片在瀏覽器才抽出，只等標題會漏掉它
			await expect(page.getByRole("group", { name: en.bingo.cardLabel })).toBeVisible({ timeout: 15_000 });
		},
	},
	{
		route: "/en/open-play",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1, name: en.openPlay.heading, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/faq",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1, name: en.faq.heading, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/from-other-sports",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1, name: en.racketSwitch.heading, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/court-setup",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1, name: en.courtSetup.heading, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/court-sign",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1, name: en.courtSign.heading, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/glossary",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1, name: en.glossary.heading, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/paddle-size",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1, name: en.paddleSize.heading, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/tools",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1, name: en.tools.heading, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/tournament/draw",
		waitReady: async (page) => {
			await expect(page.getByRole("button", { name: en.tournamentDraw.draw, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/team-names",
		waitReady: async (page) => {
			await expect(page.getByRole("button", { name: en.teamNames.draw, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/award",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1, name: en.award.heading, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/rotation",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1, name: en.rotation.heading, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/king-of-the-court",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1, name: en.kingCourt.heading, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/tournament",
		waitReady: async (page) => {
			await expect(page.getByRole("heading", { level: 1, name: en.tournament.heading, exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/signup-post",
		waitReady: async (page) => {
			await expect(page.getByLabel(en.signupPost.preview, { exact: true })).toBeVisible();
		},
	},
	{
		route: "/en/scoreboard",
		waitReady: async (page) => {
			await expect(page.getByRole("button", { name: /^Rally to Us/ }).first()).toBeVisible();
			await waitForSyncSettled(page);
		},
	},
	{
		route: `/en/scoreboard?match=${MATCH_ID}`,
		waitReady: async (page) => {
			await expect(page.getByRole("button", { name: /^Rally to Us/ }).first()).toBeVisible();
			await waitForSyncSettled(page);
		},
	},
	{
		route: "/en/matchmaker",
		waitReady: async (page) => {
			await expect(page.getByTestId(`court-${MATCH_ID}`)).toBeVisible();
			await expect(page.getByTestId("match-stage-resting")).toBeVisible();
			await waitForSyncSettled(page);
		},
	},
	{
		route: "/en/matchmaker/players",
		waitReady: async (page) => {
			for (const name of ENGLISH_NAMES) {
				await expect(page.getByRole("main").getByText(name, { exact: true }).first()).toBeVisible();
			}
			await waitForSyncSettled(page);
		},
	},
	{
		route: "/en/matchmaker/history",
		waitReady: async (page) => {
			const main = page.getByRole("main");
			await expect(
				main.getByRole("heading", { level: 1, name: en.matchmakerHistory.page.title }),
			).toBeVisible();
			await expect(main.locator("time").first()).toBeVisible();
			await waitForSyncSettled(page);
		},
	},
	{
		route: "/en/matchmaker/stats",
		waitReady: async (page) => {
			await expect(
				page.getByRole("main").getByRole("heading", { level: 1, name: en.matchmakerStats.page.title }),
			).toBeVisible();
			await waitForSyncSettled(page);
		},
	},
	{
		route: "/en/matchmaker/data",
		waitReady: async (page) => {
			const main = page.getByRole("main");
			await expect(
				main.getByRole("heading", { level: 1, name: en.matchmakerData.page.title }),
			).toBeVisible();
			await expect(main.getByRole("heading", { name: en.matchmakerData.json.title })).toBeVisible();
			await waitForSyncSettled(page);
		},
	},
	{
		route: "/en/login",
		waitReady: async (page) => {
			await expect(
				page.getByRole("main").getByRole("button", { name: en.login.googleSignIn }),
			).toBeVisible({ timeout: SESSION_TIMEOUT });
		},
	},
	{
		route: "/en/health",
		waitReady: async (page) => {
			await expect(page.getByTestId("health-status")).toBeVisible();
		},
	},
	{
		route: "/en/no-such-page",
		waitReady: async (page) => {
			await expect(
				page.getByRole("main").getByRole("heading", { level: 1, name: en.notFound.title, exact: true }),
			).toBeVisible();
		},
	},
];

// 在頁內移除切換鈕與不渲染的節點後，收集 body 可見文字、可見元素的可及名稱屬性與 document.title 中
// 命中 CJK_PATTERN 的片段（前後各 SNIPPET_RADIUS 字）。取完後頁面已被改動，不可再繼續互動。
async function collectCjkHits(page: Page): Promise<string[]> {
	return page.evaluate(
		({ source, flags, radius }) => {
			const pattern = new RegExp(source, flags);
			const hits: string[] = [];
			const check = (where: string, value: string | null) => {
				if (value === null || value === "") return;
				const match = pattern.exec(value);
				if (match === null) return;
				const start = Math.max(0, match.index - radius);
				hits.push(`${where}：「${value.slice(start, match.index + radius + 1)}」`);
			};

			document
				.querySelectorAll("[data-locale-switcher], script, style, noscript")
				.forEach((element) => element.remove());

			check("document.title", document.title);
			check("body.innerText", document.body.innerText);
			const attributes = ["aria-label", "title", "placeholder", "alt"];
			document
				.querySelectorAll(attributes.map((name) => `[${name}]`).join(","))
				.forEach((element) => {
					if (!element.checkVisibility({ checkVisibilityCSS: true })) return;
					for (const name of attributes) {
						check(`<${element.tagName.toLowerCase()}> 的 ${name}`, element.getAttribute(name));
					}
				});
			return hits;
		},
		{ source: CJK_PATTERN.source, flags: CJK_PATTERN.flags, radius: SNIPPET_RADIUS },
	);
}

test.describe("英文版各路由不含中日韓字元", () => {
	test.beforeEach(async ({ page }) => {
		await routeGuestSession(page);
		await seedLocalData(page);
	});

	for (const { route, waitReady } of ROUTES) {
		test(`英文版 ${route} 的可見文字與可及名稱不含中日韓字元`, async ({ page }) => {
			await page.setViewportSize({ width: 1280, height: 900 });
			await page.goto(route);
			await expect(page.locator("html")).toHaveAttribute("lang", "en");
			await waitReady(page);
			// 帳號入口從佔位換成登入連結代表 /api/session 已回應、狀態已更新，之後才掃描文字
			await expect(
				page.getByRole("banner").getByRole("link", { name: en.account.signIn, exact: true }),
			).toBeVisible({ timeout: SESSION_TIMEOUT });

			const hits = await collectCjkHits(page);
			expect(hits, `${route} 含中日韓字元的片段：\n${hits.join("\n")}`).toEqual([]);
		});
	}
});
