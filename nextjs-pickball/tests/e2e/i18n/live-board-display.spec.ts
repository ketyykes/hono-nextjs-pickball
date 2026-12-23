import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import type { LiveBoard } from "@pickball/core/api/live-board";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";

// 即時看板的大螢幕模式：電視與平板的版面、全螢幕的進入與離開。公開端點的回應由測試提供，不需要登入的主持人。

const TOKEN = "abc_DEF-0123456789abcdefghijklmnopqrstuvwxy";
const RESTING_COUNT = 12;
const LOCALES = [
	{ path: `/live#${TOKEN}`, text: zh.liveBoard, names: ["王小明", "歐陽靜香", "Alexander"] },
	{ path: `/en/live#${TOKEN}`, text: en.liveBoard, names: ["Christopher Lee", "Amy", "Benjamin"] },
] as const;

/** courtCount 面雙打場地（奇數場地已完成）加上 12 位休息的人，休息的人下一輪優先上場 */
function buildBoard(courtCount: number, names: readonly string[]): LiveBoard {
	const playing = courtCount * 4;
	const resting = Array.from({ length: RESTING_COUNT }, (_, index) => playing + index);
	return {
		expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
		players: Array.from({ length: playing + RESTING_COUNT }, (_, index) => ({
			name: `${names[index % names.length]} ${index + 1}`,
			colorFrom: "#4f46e5",
			colorTo: "#312e81",
		})),
		round: {
			roundNumber: 12,
			matches: Array.from({ length: courtCount }, (_, index) => {
				const first = index * 4;
				const completed = index % 2 === 0;
				return {
					courtNumber: index + 1,
					status: completed ? ("completed" as const) : ("pending" as const),
					teams: [
						[first, first + 1],
						[first + 2, first + 3],
					],
					score: completed ? { teamA: 11, teamB: 9 } : null,
					winner: completed ? ("teamA" as const) : null,
				};
			}),
			resting,
		},
		nextUp: [{ players: resting, outlook: "play" }],
	};
}

/** 之後的看板請求都回應 board；board 為 null 時回應連結失效 */
async function serveBoard(page: Page, board: LiveBoard | null): Promise<void> {
	await page.unroute("**/api/live-board");
	await page.route("**/api/live-board", (route) =>
		board === null
			? route.fulfill({ status: 404, json: { error: "LIVE_BOARD_UNAVAILABLE" } })
			: route.fulfill({ json: { board } }),
	);
}

const isFullscreen = (page: Page) => page.evaluate(() => document.fullscreenElement !== null);

/** 檢查對話框內的版面，回傳不合格的項目 */
function inspectDisplay(dialog: Element): string[] {
	const problems: string[] = [];
	const view = { right: window.innerWidth, bottom: window.innerHeight };
	if (dialog.scrollHeight > dialog.clientHeight || dialog.scrollWidth > dialog.clientWidth) {
		problems.push(`需要捲動：內容 ${dialog.scrollWidth}×${dialog.scrollHeight}，可見 ${dialog.clientWidth}×${dialog.clientHeight}`);
	}
	const courts = [...dialog.querySelectorAll("section:has([role='group'])")].map((court) => court.getBoundingClientRect());
	const side = view.bottom > view.right ? 0 : view.right * 0.22;
	const courtsRight = Math.max(...courts.map((box) => box.right));
	if (courtsRight < (view.right - side) * 0.93) problems.push(`場地只排到 ${courtsRight}px，右邊留白`);
	const blocks = [...dialog.querySelectorAll("section, svg")].map((element) => ({
		name: element.querySelector("h3")?.textContent ?? "QR code",
		box: element.getBoundingClientRect(),
	}));
	for (const [index, { name, box }] of blocks.entries()) {
		if (box.left < 0 || box.top < 0 || box.right > view.right + 1 || box.bottom > view.bottom + 1) problems.push(`${name} 超出視窗`);
		for (const other of blocks.slice(index + 1)) {
			const overlapX = Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left);
			const overlapY = Math.min(box.bottom, other.box.bottom) - Math.max(box.top, other.box.top);
			if (overlapX > 1 && overlapY > 1) problems.push(`${name} 與 ${other.name} 重疊`);
		}
	}
	for (const section of dialog.querySelectorAll("section")) {
		const frame = section.getBoundingClientRect();
		for (const item of section.querySelectorAll("li")) {
			if (item.scrollWidth > item.clientWidth + 1 || item.scrollHeight > item.clientHeight + 2) problems.push(`${item.textContent} 被截斷`);
			const box = item.getBoundingClientRect();
			if (box.bottom > frame.bottom + 1 || box.right > frame.right + 1) problems.push(`${item.textContent} 超出所在區塊`);
		}
	}
	const courtNames = [...dialog.querySelectorAll('[role="group"] li')];
	const smallest = Math.min(...courtNames.map((element) => Number.parseFloat(getComputedStyle(element).fontSize)));
	if (smallest < 16) problems.push(`名字字級 ${smallest}px`);
	const qr = dialog.querySelector("svg")!.getBoundingClientRect();
	if (qr.width < 120 || Math.abs(qr.width - qr.height) > 1) problems.push(`QR code ${qr.width}×${qr.height}`);
	return problems;
}

test("大螢幕模式在電視與平板不必捲動就看得完", async ({ page }) => {
	test.setTimeout(120_000);
	// 全螢幕時 Playwright 不能改視窗大小；停用後走「不支援時只換版面」的路徑
	await page.addInitScript(() => {
		Reflect.deleteProperty(Element.prototype, "requestFullscreen");
	});
	for (const { path, text, names } of LOCALES) {
		for (const courtCount of [1, 4, 8]) {
			await serveBoard(page, buildBoard(courtCount, names));
			await page.setViewportSize({ width: 1280, height: 720 });
			// 只換 fragment 不會重新載入，先離開再開啟
			await page.goto("about:blank");
			await page.goto(path);
			await page.getByRole("button", { name: text.display.open, exact: true }).click();
			const dialog = page.getByRole("dialog");
			// 先確認內容都在，版面檢查才不會空過
			await expect(dialog.getByRole("group").getByRole("listitem")).toHaveCount(courtCount * 4);
			for (const name of [text.restingTitle, text.display.nextUp]) {
				await expect(dialog.getByRole("region", { name, exact: true }).getByRole("listitem")).toHaveCount(RESTING_COUNT);
			}
			for (const [width, height] of [
				[1920, 1080],
				[1280, 720],
				[1024, 768],
				[1080, 1920],
				[768, 1024],
			]) {
				await page.setViewportSize({ width, height });
				await expect.poll(() => dialog.evaluate(inspectDisplay), `${path} ${courtCount} 面 ${width}×${height}`).toEqual([]);
			}
		}

		await page.setViewportSize({ width: 767, height: 900 });
		await page.goto("about:blank");
		await page.goto(path);
		await expect(page.getByRole("heading", { level: 1, name: text.heading })).toBeVisible();
		await expect(page.getByRole("heading", { level: 2, name: text.roundTitle.replace("{roundNumber}", "12") })).toBeVisible();
		await expect(page.getByRole("button", { name: text.display.open, exact: true })).toBeHidden();
		await page.setViewportSize({ width: 768, height: 900 });
		await expect(page.getByRole("button", { name: text.display.open, exact: true })).toBeVisible();
	}
});

test("大螢幕模式可用 Esc 離開，看板失效時自動結束", async ({ page }) => {
	const { path, text, names } = LOCALES[0];
	await serveBoard(page, buildBoard(2, names));
	await page.goto(path);
	const openButton = page.getByRole("button", { name: text.display.open, exact: true });
	const dialog = page.getByRole("dialog");

	await openButton.click();
	await expect(dialog).toBeVisible();
	await expect.poll(() => isFullscreen(page)).toBe(true);
	await page.keyboard.press("Escape");
	await expect(dialog).toBeHidden();
	await expect.poll(() => isFullscreen(page)).toBe(false);

	// 連按兩次 Enter：開啟後焦點移到離開鈕，第二次在全螢幕完成之前就離開
	await openButton.focus();
	await page.keyboard.press("Enter");
	await page.keyboard.press("Enter");
	await expect(dialog).toBeHidden();
	// 等轉場結束再看，不能只看到還沒進入的那一刻
	await page.waitForTimeout(1000);
	expect(await isFullscreen(page)).toBe(false);

	await openButton.click();
	await expect.poll(() => isFullscreen(page)).toBe(true);
	await serveBoard(page, null);
	// 每 10 秒輪詢一次
	await expect(page.getByRole("heading", { level: 1, name: text.unavailableTitle })).toBeVisible({ timeout: 15_000 });
	await expect(dialog).toBeHidden();
	await expect.poll(() => isFullscreen(page)).toBe(false);
});
