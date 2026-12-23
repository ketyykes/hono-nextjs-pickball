import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { createTranslator } from "next-intl";

import { ROSTER_STORAGE_KEY, ROUND_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";

// 英文對戰頁與參賽者頁的介面、版面與 namespace 序列化。
// 種資料沿用 core-errors.spec.ts 的做法：以 addInitScript 在頁面 script 執行前寫入 localStorage
// （key 取自 lib/matchmaker/storage-keys.ts），球員姓名一律用英文，以免干擾「不含中日韓字元」斷言。
//
// namespace 序列化的 HTML 樣本選 matchStage.page.description 與 roundStore.cloudNotReady 的英文值：
// 兩者都不含引號、撇號、角括號與 &，序列化進 RSC payload 時不會被跳脫，能以 toContain 直接比對。
// 期望值一律取自 en.json，帶參數者以 createTranslator 渲染；不使用 waitForTimeout，一律等待可見性斷言。

const CREATED_AT = "2026-01-01T00:00:00.000Z";
const MATCH_ID = "e2e-play-match-1";
const NARROW_WIDTHS = [320, 375] as const;

const ENGLISH_NAMES = ["Amy", "Ben", "Cara", "Dan", "Eve"] as const;

// ICU 壞掉或缺 key 時 createTranslator 預設回傳 key 路徑，頁面也會顯示同一個 key 路徑，斷言會空洞通過；
// 所以遇錯一律拋出
const tPlayersPage = createTranslator({
	locale: "en",
	messages: en,
	namespace: "players.page",
	onError: (error) => {
		throw error;
	},
});

function buildTestPlayer(index: number) {
	return {
		id: `e2e-play-player-${index}`,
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

async function seedRoster(page: Page, count: number): Promise<void> {
	const players = Array.from({ length: count }, (_, i) => buildTestPlayer(i + 1));
	await page.addInitScript(
		({ key, value }) => {
			window.localStorage.setItem(key, value);
		},
		{ key: ROSTER_STORAGE_KEY, value: JSON.stringify({ version: 1, players }) },
	);
}

// 5 位參賽者加一場尚未完成的雙打：第 5 位休息
async function seedRosterAndDoublesRound(page: Page): Promise<void> {
	const players = Array.from({ length: 5 }, (_, i) => buildTestPlayer(i + 1));
	const playing = players.slice(0, 4);
	const round = {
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
	await page.addInitScript(
		({ rosterKey, rosterValue, roundKey, roundValue }) => {
			window.localStorage.setItem(rosterKey, rosterValue);
			window.localStorage.setItem(roundKey, roundValue);
		},
		{
			rosterKey: ROSTER_STORAGE_KEY,
			rosterValue: JSON.stringify({ version: 1, players }),
			roundKey: ROUND_STORAGE_KEY,
			roundValue: JSON.stringify({ version: 1, round }),
		},
	);
}

async function expectNoCjk(locator: Locator, label: string): Promise<void> {
	await expect(locator, `${label} 可見`).toBeVisible();
	const text = await locator.innerText();
	expect(text, `${label} 不應含中日韓字元`).not.toMatch(CJK_PATTERN);
}

// 列出溢出的元素文字：失敗時能直接看出是哪顆按鈕。
// 對話框關閉鈕以偽元素擴大點擊範圍（components/ui/dialog.tsx），會算進 scrollWidth 但不是內容溢出，量測時先移除
async function findOverflowingControls(region: Locator): Promise<string[]> {
	return region.locator("button, a, [role=combobox]").evaluateAll((elements) => {
		const style = document.createElement("style");
		style.textContent = '[data-slot="dialog-close"]::after { content: none !important; }';
		document.head.append(style);
		const overflowing = elements
			.filter((element) => element.scrollWidth > element.clientWidth)
			.map((element) => `${(element.textContent ?? "").trim()} (${element.scrollWidth} > ${element.clientWidth})`);
		style.remove();
		return overflowing;
	});
}

async function expectNoPageOverflow(page: Page, width: number): Promise<void> {
	const overflow = await page.evaluate(() => ({
		scrollWidth: document.documentElement.scrollWidth,
		clientWidth: document.documentElement.clientWidth,
	}));
	expect(overflow.scrollWidth, `${width}px 寬度下頁面不應水平捲動`).toBeLessThanOrEqual(overflow.clientWidth);
}

// 排除 header：語系切換鈕「繁體中文」在 header 內；逐一走訪文字節點並跳過 script，
// 避免 RSC 序列化內容被當成畫面文字
async function visibleTextOutsideHeader(page: Page): Promise<string> {
	return page.evaluate(() => {
		const texts: string[] = [];
		const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		for (let node = walker.nextNode(); node; node = walker.nextNode()) {
			const parent = node.parentElement;
			if (!parent) continue;
			if (parent.closest("header, script, style, noscript")) continue;
			if (!parent.checkVisibility()) continue;
			texts.push(node.textContent ?? "");
		}
		return texts.join("\n");
	});
}

function controlsRegion(page: Page): Locator {
	return page
		.locator('main > div[data-print="hide"]')
		.filter({ has: page.getByRole("radiogroup", { name: en.matchStage.controls.format }) });
}

test.describe("英文對戰頁與參賽者頁", () => {
	test("對戰頁與參賽者頁的英文翻譯只序列化進對戰分配區段的頁面", async ({ request }) => {
		const samples = [en.matchStage.page.description, en.roundStore.cloudNotReady];

		const home = await request.get("/en");
		expect(home.status()).toBe(200);
		const homeHtml = await home.text();
		for (const sample of samples) {
			expect(homeHtml, `/en 不應含 ${sample}`).not.toContain(sample);
		}

		for (const path of ["/en/matchmaker", "/en/matchmaker/players"]) {
			const response = await request.get(path);
			expect(response.status()).toBe(200);
			const html = await response.text();
			for (const sample of samples) {
				expect(html, `${path} 應含 ${sample}`).toContain(sample);
			}
		}
	});

	test("英文對戰頁的標題、區段導覽與空白球場為英文", async ({ page }) => {
		await page.goto("/en/matchmaker");

		const main = page.getByRole("main");
		await expect(main.getByRole("heading", { level: 1, name: en.matchStage.page.title })).toBeVisible();
		await expect(main.getByText(en.matchStage.page.description)).toBeVisible();

		const emptyStage = page.getByTestId("empty-stage");
		await expect(emptyStage.getByText(en.matchStage.emptyStage.noPlayersTitle)).toBeVisible();
		await expect(emptyStage.getByText(en.matchStage.emptyStage.noPlayersDescription)).toBeVisible();
		await expect(emptyStage.getByRole("link", { name: en.matchStage.emptyStage.addPlayers })).toBeVisible();

		await expectNoCjk(page.getByRole("navigation", { name: en.matchmakerNav.ariaLabel }), "區段導覽");
		await expectNoCjk(main.getByRole("heading", { level: 1 }).locator(".."), "標題區");
		await expectNoCjk(emptyStage, "空白球場區");
	});

	test("英文對戰頁在 320 與 375 寬度下不產生水平捲動且按鈕文字不溢出", async ({ page }) => {
		await seedRosterAndDoublesRound(page);

		for (const width of NARROW_WIDTHS) {
			await page.setViewportSize({ width, height: 800 });
			await page.goto("/en/matchmaker");
			await expect(page.getByTestId(`court-${MATCH_ID}`)).toBeVisible();
			await expect(controlsRegion(page)).toBeVisible();

			await expectNoPageOverflow(page, width);
			expect(await findOverflowingControls(controlsRegion(page)), `${width}px 本輪設定區溢出的控制項`).toEqual([]);
			expect(
				await findOverflowingControls(page.getByTestId(`court-${MATCH_ID}`)),
				`${width}px 場地卡溢出的控制項`,
			).toEqual([]);
		}
	});

	test("英文對戰頁的本輪設定、場地卡與休息名單為英文", async ({ page }) => {
		await seedRosterAndDoublesRound(page);
		await page.setViewportSize({ width: 1280, height: 900 });
		await page.goto("/en/matchmaker");

		const main = page.getByRole("main");
		await expectNoCjk(page.getByRole("navigation", { name: en.matchmakerNav.ariaLabel }), "區段導覽");
		await expectNoCjk(main.getByRole("heading", { level: 1 }).locator(".."), "標題區");
		await expectNoCjk(controlsRegion(page), "本輪設定區");
		await expectNoCjk(page.getByTestId(`court-${MATCH_ID}`), "場地卡");
		await expectNoCjk(page.getByTestId("match-stage-resting"), "休息名單");
	});

	test("英文參賽者頁的標題、人數、新增與重置對話框為英文", async ({ page }) => {
		await seedRoster(page, 1);
		await page.goto("/en/matchmaker/players");

		const main = page.getByRole("main");
		await expect(main.getByRole("heading", { level: 1, name: en.players.page.title })).toBeVisible();
		const singularCount = tPlayersPage("count", { count: 1 });
		expect(singularCount, "count 為 1 應渲染單數形").not.toBe(tPlayersPage("count", { count: 2 }));
		await expect(main.getByText(singularCount, { exact: true })).toBeVisible();
		await expectNoCjk(main, "參賽者頁 main");

		await main.getByRole("button", { name: en.players.page.add, exact: true }).click();
		const addDialog = page.getByRole("dialog", { name: en.players.dialog.addTitle });
		await expect(addDialog.getByText(en.players.dialog.addDescription)).toBeVisible();
		await expectNoCjk(addDialog, "新增對話框");
		await page.keyboard.press("Escape");
		await expect(addDialog).toBeHidden();

		await main.getByRole("button", { name: en.players.reset.trigger, exact: true }).click();
		const resetDialog = page.getByRole("alertdialog", { name: en.players.reset.title });
		await expect(resetDialog.getByText(en.players.reset.description)).toBeVisible();
		await expect(resetDialog.getByRole("button", { name: en.players.reset.cancel, exact: true })).toBeVisible();
		await expect(resetDialog.getByRole("button", { name: en.players.reset.confirm, exact: true })).toBeVisible();
		await expectNoCjk(resetDialog, "重置對話框");
	});

	test("英文參賽者頁的空名單狀態為英文", async ({ page }) => {
		await page.goto("/en/matchmaker/players");

		const main = page.getByRole("main");
		await expect(main.getByText(en.players.empty.title)).toBeVisible();
		await expect(main.getByText(en.players.empty.description)).toBeVisible();
		await expect(main.getByRole("button", { name: en.players.empty.addFirst })).toBeVisible();
		await expect(main.getByText(tPlayersPage("count", { count: 0 }), { exact: true })).toBeVisible();
		await expectNoCjk(main, "空名單 main");
	});

	test("英文參賽者頁在 320 與 375 寬度下不產生水平捲動且按鈕文字不溢出", async ({ page }) => {
		await seedRoster(page, 2);

		for (const width of NARROW_WIDTHS) {
			await page.setViewportSize({ width, height: 800 });
			await page.goto("/en/matchmaker/players");
			const main = page.getByRole("main");
			await expect(main.getByRole("heading", { level: 1, name: en.players.page.title })).toBeVisible();

			await expectNoPageOverflow(page, width);
			expect(await findOverflowingControls(main), `${width}px 參賽者卡片溢出的按鈕`).toEqual([]);

			await main.getByRole("button", { name: en.players.page.add, exact: true }).click();
			const dialog = page.getByRole("dialog", { name: en.players.dialog.addTitle });
			await expect(dialog).toBeVisible();
			// 整個 Dialog 的按鈕都檢查，涵蓋三顆快速帶入按鈕
			expect(await findOverflowingControls(dialog), `${width}px 新增對話框溢出的按鈕`).toEqual([]);
			await expectNoPageOverflow(page, width);
			await page.keyboard.press("Escape");
			await expect(dialog).toBeHidden();
		}
	});

	test("英文對戰頁選擇 Rally 後進入計分板顯示 Round: rally to", async ({ page }) => {
		await seedRoster(page, 4);
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto("/en/matchmaker");

		const scoringGroup = page.getByRole("radiogroup", { name: en.matchStage.controls.scoringMode });
		const rallyOption = scoringGroup.getByRole("radio", { name: en.matchStage.controls.scoringRally });
		await rallyOption.click();
		await expect(rallyOption).toHaveAttribute("aria-checked", "true");
		await page.getByRole("button", { name: en.matchStage.controls.generate }).click();

		const courtGrids = page.getByTestId("match-stage-courts").locator('[data-testid$="-grid"]');
		await expect(courtGrids).toHaveCount(1);
		await expectNoPageOverflow(page, 390);

		const testId = await courtGrids.first().getAttribute("data-testid");
		const matchId = /^court-(.*)-grid$/.exec(testId ?? "")?.[1];
		expect(matchId, "應能由場地色塊解析出 matchId").toBeTruthy();
		await page
			.getByTestId(`court-${matchId}`)
			.getByRole("link", { name: en.matchStage.court.openScoreboard })
			.click();

		const roundText = en.scoreboard.setup.roundTargetScoreRally.replace("{targetScore}", "11");
		await expect(page.getByText(roundText)).toBeVisible();
		expect(await visibleTextOutsideHeader(page), "計分板 header 以外的可見文字").not.toMatch(CJK_PATTERN);
	});
});
