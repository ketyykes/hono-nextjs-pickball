import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import type { TeamPlayers } from "@pickball/core/scoreboard/types";

import { MISSING_PLAYER_NAME } from "@/lib/scoreboard/missing-player";
import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";

// 英文計分板的介面、版面與 namespace 序列化。
// 綁定模式以 addInitScript 直接寫 scoreboard:matches:v1（與 specs/scoreboard-binding.spec.ts
// 相同慣例），不經對戰頁，避免依賴對戰頁的英文文案。
// 頁面沒有 main landmark，CJK 檢查改掃 body 內 header 以外的內容與對話框：
// header 上的語系切換鈕會顯示「繁體中文」，那是各語言以自己的文字書寫的名稱，不是漏翻。

const MATCH_SLOTS_KEY = "scoreboard:matches:v1";
const MATCH_ID = "e2e-en-binding";

const VIEWPORTS = [
	{ width: 390, height: 844 },
	{ width: 844, height: 390 },
	{ width: 768, height: 1024 },
	{ width: 1024, height: 600 },
] as const;

const RALLY_US = /^Rally to Us/;
const RALLY_THEM = /^Rally to Them/;

// 雙打，我方第二位球員為已離開名單的佔位值（儲存值維持中文）
const TEAM_PLAYERS: TeamPlayers = {
	us: [
		{ name: "Amy", colorFrom: "#4f46e5", colorTo: "#818cf8", foreground: "#ffffff" },
		{ name: MISSING_PLAYER_NAME, colorFrom: "#16a34a", colorTo: "#4ade80", foreground: "#052e16" },
	],
	them: [
		{ name: "Ben", colorFrom: "#dc2626", colorTo: "#f87171", foreground: "#ffffff" },
		{ name: "Cara", colorFrom: "#d97706", colorTo: "#fbbf24", foreground: "#451a03" },
	],
};

async function seedDoublesSlot(page: Page, matchId: string): Promise<void> {
	const state = {
		mode: "doubles",
		scores: { us: 0, them: 0 },
		servingTeam: "us",
		serverNumber: 2,
		isFirstServiceOfGame: true,
		history: [],
		status: "playing",
		winner: null,
		firstServer: "us",
		targetScore: 15,
		matchId,
		courtNumber: 2,
		teamPlayers: TEAM_PLAYERS,
	};
	await page.addInitScript(
		(arg: { key: string; id: string; state: unknown }) => {
			const raw = window.localStorage.getItem(arg.key);
			const slots = raw ? JSON.parse(raw) : {};
			slots[arg.id] = arg.state;
			window.localStorage.setItem(arg.key, JSON.stringify(slots));
		},
		{ key: MATCH_SLOTS_KEY, id: matchId, state },
	);
}

async function expectInsideViewport(
	locator: Locator,
	viewport: { width: number; height: number },
	label: string,
): Promise<void> {
	const box = await locator.boundingBox();
	expect(box, `${label} 應可見`).not.toBeNull();
	if (!box) return;
	expect(box.x, label).toBeGreaterThanOrEqual(0);
	expect(box.y, label).toBeGreaterThanOrEqual(0);
	expect(box.x + box.width, label).toBeLessThanOrEqual(viewport.width);
	expect(box.y + box.height, label).toBeLessThanOrEqual(viewport.height);
}

async function expectNoScroll(page: Page, label: string): Promise<void> {
	const { scrollHeight, clientHeight } = await page.evaluate(() => ({
		scrollHeight: document.scrollingElement!.scrollHeight,
		clientHeight: document.scrollingElement!.clientHeight,
	}));
	expect(scrollHeight, `${label} 不應有垂直捲動`).toBeLessThanOrEqual(clientHeight + 1);
}

// 橫式 viewport 要等 hydration 後 client orientation 切換，轉向提示隱藏即代表版面已穩定
async function waitForStableLayout(
	page: Page,
	viewport: { width: number; height: number },
): Promise<void> {
	if (viewport.width > viewport.height) {
		await expect(
			page.getByRole("status").filter({ hasText: en.scoreboard.orientationHint.message }),
		).toBeHidden();
	}
}

async function expectCoreButtonsInside(
	page: Page,
	viewport: { width: number; height: number },
	label: string,
): Promise<void> {
	const buttons = [
		{ name: "Rally to Us", locator: page.getByRole("button", { name: RALLY_US }) },
		{ name: "Rally to Them", locator: page.getByRole("button", { name: RALLY_THEM }) },
		{
			name: en.scoreboard.actions.undoLabel,
			locator: page.getByRole("button", { name: en.scoreboard.actions.undoLabel }),
		},
		{
			name: en.scoreboard.actions.resetLabel,
			locator: page.getByRole("button", { name: en.scoreboard.actions.resetLabel }),
		},
	];
	for (const button of buttons) {
		await expectInsideViewport(button.locator, viewport, `${label} ${button.name}`);
	}
}

// header 以外的可見文字；逐一走訪文字節點並跳過 script，避免 RSC 序列化內容被當成畫面文字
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

async function buttonNamesOutsideHeader(page: Page): Promise<string[]> {
	return page.evaluate(() =>
		Array.from(document.querySelectorAll("button"))
			.filter((element) => !element.closest("header"))
			.map((element) => element.getAttribute("aria-label") ?? element.textContent ?? ""),
	);
}

async function expectNoCjkInButtons(container: Locator, label: string): Promise<void> {
	const names = await container.getByRole("button").evaluateAll((elements) =>
		elements.map((element) => element.getAttribute("aria-label") ?? element.textContent ?? ""),
	);
	for (const name of names) {
		expect(name, `${label} 按鈕名稱`).not.toMatch(CJK_PATTERN);
	}
}

test.describe("英文計分板", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/en");
		await page.evaluate(() => {
			window.localStorage.clear();
			window.sessionStorage.clear();
		});
	});

	test("計分板與錄影的翻譯只序列化進計分板頁", async ({ request }) => {
		const markers = [en.scoreboard.resetDialog.description, en.recording.leave.title];

		for (const path of ["/en", "/en/matchmaker"]) {
			const response = await request.get(path);
			expect(response.status(), `${path} 應回應 200`).toBe(200);
			const html = await response.text();
			for (const text of markers) {
				expect(html, `${path} 的 HTML 不應含「${text}」`).not.toContain(text);
			}
		}

		const scoreboard = await request.get("/en/scoreboard");
		expect(scoreboard.status()).toBe(200);
		const scoreboardHtml = await scoreboard.text();
		for (const text of markers) {
			expect(scoreboardHtml, `/en/scoreboard 的 HTML 應含「${text}」`).toContain(text);
		}
	});

	test("英文計分板的面板、設定列與對話框為英文且不含中日韓字元", async ({ page }) => {
		await page.goto("/en/scoreboard");

		const rallyUs = page.getByRole("button", { name: RALLY_US });
		await expect(rallyUs).toBeVisible();
		await rallyUs.click();
		// 「Won rally +」在點擊前就可見，改以分數確認這一分真的計入、畫面已進入得分後的狀態
		await expect(page.getByLabel(/^Us: 1 point$/)).toBeVisible();
		await expect(page.getByText(en.scoreboard.panel.winRally).first()).toBeVisible();

		expect(await visibleTextOutsideHeader(page), "header 以外的可見文字").not.toMatch(CJK_PATTERN);
		for (const name of await buttonNamesOutsideHeader(page)) {
			expect(name, "header 以外的按鈕名稱").not.toMatch(CJK_PATTERN);
		}

		await page.getByRole("button", { name: en.scoreboard.actions.resetLabel }).click();
		const alert = page.getByRole("alertdialog", { name: en.scoreboard.resetDialog.title });
		await expect(alert).toBeVisible();
		await expect(alert).toContainText(en.scoreboard.resetDialog.description);
		expect(await alert.innerText(), "確認框可見文字").not.toMatch(CJK_PATTERN);
		await expectNoCjkInButtons(alert, "確認框");
	});

	test("英文計分板與專注模式在四種 viewport 皆零捲動且核心按鈕完整可見", async ({ page }) => {
		for (const viewport of VIEWPORTS) {
			const tag = `${viewport.width}x${viewport.height}`;
			await page.setViewportSize(viewport);
			await page.goto("/en/scoreboard");
			await expect(page.getByRole("button", { name: RALLY_US })).toBeVisible();
			await waitForStableLayout(page, viewport);

			await expectNoScroll(page, `${tag} 一般模式`);
			await expectCoreButtonsInside(page, viewport, `${tag} 一般模式`);

			await page.getByRole("button", { name: en.scoreboard.focus.enter }).click();
			const exit = page.getByRole("button", { name: en.scoreboard.focus.exit });
			await expect(exit).toBeVisible();

			await expectNoScroll(page, `${tag} 專注模式`);
			await expectCoreButtonsInside(page, viewport, `${tag} 專注模式`);

			// 專注模式會附帶全螢幕，不退出就無法在下一輪調整視窗大小
			await exit.click();
			await expect(page.getByRole("button", { name: en.scoreboard.focus.enter })).toBeVisible();
		}
	});

	test("英文計分板在 390x664 面板內容保留邊界餘量", async ({ page }) => {
		const SAFE_MARGIN_PX = 4;
		await page.setViewportSize({ width: 390, height: 664 });
		await page.goto("/en/scoreboard");
		await expect(page.getByRole("button", { name: RALLY_US })).toBeVisible();

		// 抽成函式讓 expect.poll 每次重試都重新讀取 DOM
		const measureMargins = () =>
			page.evaluate(() => {
				const panels = Array.from(document.querySelectorAll(".\\@container-size"));
				return panels.map((panel) => {
					const wrapper = panel.firstElementChild as HTMLElement;
					const labelRow = wrapper.firstElementChild as HTMLElement;
					const button = panel.querySelector("button") as HTMLElement;
					const panelBox = panel.getBoundingClientRect();
					return {
						topMargin: labelRow.getBoundingClientRect().top - panelBox.top,
						bottomMargin: panelBox.bottom - button.getBoundingClientRect().bottom,
					};
				});
			});

		const initial = await measureMargins();
		expect(initial, "應找到兩個 TeamPanel 容器").toHaveLength(2);

		for (let i = 0; i < initial.length; i++) {
			await expect
				.poll(async () => (await measureMargins())[i].topMargin, {
					message: "名稱行與面板頂部的餘量",
				})
				.toBeGreaterThanOrEqual(SAFE_MARGIN_PX);
			await expect
				.poll(async () => (await measureMargins())[i].bottomMargin, {
					message: "贏球鈕與面板底部的餘量",
				})
				.toBeGreaterThanOrEqual(SAFE_MARGIN_PX);
		}
	});

	test("英文綁定模式含雙打球員姓名色塊時多 viewport 零捲動", async ({ page }) => {
		await seedDoublesSlot(page, MATCH_ID);

		for (const viewport of VIEWPORTS) {
			const tag = `${viewport.width}x${viewport.height}`;
			await page.setViewportSize(viewport);
			await page.goto(`/en/scoreboard?match=${MATCH_ID}`);
			// 佔位值要顯示成當前語系的文字，同時確認姓名色塊確實渲染
			await expect(
				page.getByText(en.scoreboard.missingPlayer, { exact: true }).first(),
			).toBeVisible();
			await waitForStableLayout(page, viewport);

			await expectNoScroll(page, `${tag} 綁定模式`);
			await expectCoreButtonsInside(page, viewport, `${tag} 綁定模式`);
		}
	});

	test("英文綁定失效畫面多 viewport 零捲動", async ({ page }) => {
		const viewports = [VIEWPORTS[0], VIEWPORTS[1]];
		for (const viewport of viewports) {
			const tag = `${viewport.width}x${viewport.height}`;
			await page.setViewportSize(viewport);
			await page.goto("/en/scoreboard?match=gone");

			const back = page.getByRole("link", { name: en.scoreboard.bindingNotice.backToMatchmaker });
			const standalone = page.getByRole("link", {
				name: en.scoreboard.bindingNotice.useStandalone,
			});
			await expect(back).toBeVisible();
			await expect(standalone).toBeVisible();

			await expectNoScroll(page, `${tag} 失效畫面`);
			await expectInsideViewport(back, viewport, `${tag} 返回對戰`);
			await expectInsideViewport(standalone, viewport, `${tag} 改用獨立計分板`);
		}
	});

	async function selectRally(page: Page): Promise<void> {
		const combobox = page.getByRole("combobox", {
			name: en.scoreboard.setup.scoringModeLabel,
		});
		await combobox.click();
		await page.getByRole("option", { name: en.scoreboard.setup.scoringRally }).click();
		await expect(combobox).toHaveText(en.scoreboard.setup.scoringRally);
	}

	test("英文計分板切換為 Rally 後名稱行顯示 Rally to", async ({ page }) => {
		await page.goto("/en/scoreboard");
		await expect(page.getByRole("button", { name: RALLY_US })).toBeVisible();
		await selectRally(page);

		const rallyText = en.scoreboard.panel.targetScoreRally.replace("{targetScore}", "11");
		await expect(page.getByText(rallyText)).toHaveCount(2);
		expect(await visibleTextOutsideHeader(page), "header 以外的可見文字").not.toMatch(CJK_PATTERN);
	});

	test("英文落地得分制在四種 viewport 皆零捲動且核心按鈕完整可見", async ({ page }) => {
		for (const viewport of VIEWPORTS) {
			const tag = `${viewport.width}x${viewport.height}`;
			await page.setViewportSize(viewport);
			await page.goto("/en/scoreboard");
			await expect(page.getByRole("button", { name: RALLY_US })).toBeVisible();
			await selectRally(page);
			await waitForStableLayout(page, viewport);

			await expectNoScroll(page, `${tag} 落地得分制`);
			await expectCoreButtonsInside(page, viewport, `${tag} 落地得分制`);
		}
	});
});
