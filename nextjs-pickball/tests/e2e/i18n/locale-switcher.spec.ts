import { test, expect } from "@playwright/test";
import type { Locator, Page, Route } from "@playwright/test";

import { LOCALE_NATIVE_NAMES } from "@/i18n/locale-names";
import { ROSTER_STORAGE_KEY } from "@/lib/matchmaker/storage-keys";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";

// 語系切換鈕的行為：保留路徑、查詢字串與錨點，離開 404 頁時不陷入重新載入迴圈，
// 切換後本機資料仍在，以及英文 navbar 各寬度的版面。
// /api/session 以 page.route 回固定快照，不依賴後端的登入設定；等待一律以斷言或 poll 為依據。

const SESSION_TIMEOUT = 15_000;
const WIDTHS = [320, 375, 390, 640, 700, 768, 1024, 1280] as const;
const HEIGHT = 700;
// 換行會讓高度倍增；容許 4px 以吸收字型度量差異。
const WRAP_TOLERANCE_PX = 4;
const RIGHT_EDGE_TOLERANCE_PX = 1;
const TAB_PRESS_LIMIT = 40;
const CREATED_AT = "2026-01-01T00:00:00.000Z";
const ENGLISH_NAMES = ["Amy", "Ben", "Cara", "Dan"] as const;

const EN_NAV_LABELS = [
	en.navbar.links.home,
	en.navbar.links.tour,
	en.navbar.links.scoreboard,
	en.navbar.links.quiz,
	en.navbar.links.matchmaker,
];

interface UrlParts {
	pathname: string;
	search: string;
	hash: string;
}

async function routeGuestSession(page: Page): Promise<void> {
	await page.route("**/api/session", async (route: Route) => {
		await route.fulfill({ json: { authEnabled: true, user: null } });
	});
}

function switcherIn(page: Page): Locator {
	return page.getByRole("banner").locator("[data-locale-switcher]");
}

function readUrlParts(page: Page): UrlParts {
	const url = new URL(page.url());
	return { pathname: url.pathname, search: url.search, hash: url.hash };
}

// 整頁載入後才會到的網址，以 poll 等待而不是固定延遲
async function expectUrlParts(page: Page, expected: UrlParts, label: string): Promise<void> {
	await expect.poll(() => readUrlParts(page), { message: label }).toEqual(expected);
}

// 逐次按 Tab 直到目標取得焦點，不用 locator.focus()，才會經過真實的鍵盤焦點路徑
async function tabUntilFocused(page: Page, locator: Locator): Promise<void> {
	for (let i = 0; i < TAB_PRESS_LIMIT; i++) {
		const isFocused = await locator.evaluate((el) => el === document.activeElement);
		if (isFocused) return;
		await page.keyboard.press("Tab");
	}
	throw new Error(`Tab 導覽在 ${TAB_PRESS_LIMIT} 次按鍵內未能聚焦到語系切換鈕`);
}

// 字型換上前後字寬不同，量測前先等字型就緒。
async function fontsReady(page: Page): Promise<void> {
	await page.evaluate(async () => {
		await document.fonts.ready;
		return true;
	});
}

function buildTestPlayer(index: number) {
	return {
		id: `e2e-switch-player-${index}`,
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

async function readRosterRaw(page: Page): Promise<string | null> {
	return page.evaluate((key) => window.localStorage.getItem(key), ROSTER_STORAGE_KEY);
}

// 訪客的同步狀態為 local（不帶屬性）；等主內容可見且沒有等待中的標記，才算名單載入完成
async function expectRosterListed(page: Page, label: string): Promise<void> {
	await expect(page.locator("main[data-sync-status='pending']"), `${label} 同步等待已結束`).toHaveCount(0);
	for (const name of ENGLISH_NAMES) {
		await expect(page.getByRole("main").getByText(name, { exact: true }).first(), `${label} 列出 ${name}`).toBeVisible();
	}
}

// 404 頁以 window 標記偵測整頁重新載入：重新載入會清掉 window 屬性。
// 另以 load 事件計數，落地後的載入次數不得增加。
interface ReloadWatcher {
	loadCount: () => number;
}

function watchLoads(page: Page): ReloadWatcher {
	let count = 0;
	page.on("load", () => {
		count += 1;
	});
	return { loadCount: () => count };
}

async function expectNoReloadLoop(
	page: Page,
	watcher: ReloadWatcher,
	expectedLoads: number,
	pathname: string,
): Promise<void> {
	await page.evaluate(() => {
		(window as unknown as { __noReloadMarker?: boolean }).__noReloadMarker = true;
	});
	await page.waitForLoadState("networkidle");
	const markerSurvived = await page.evaluate(
		() => (window as unknown as { __noReloadMarker?: boolean }).__noReloadMarker === true,
	);
	expect(markerSurvived, `${pathname} 落地後頁面被整頁重新載入，疑似 404 頁的重新載入迴圈`).toBe(true);
	expect(
		watcher.loadCount(),
		`${pathname} 落地後 load 事件累計 ${watcher.loadCount()} 次，預期 ${expectedLoads} 次，疑似 404 頁的重新載入迴圈`,
	).toBe(expectedLoads);
}

function notFoundHeading(page: Page, title: string): Locator {
	return page.getByRole("main").getByRole("heading", { level: 1, name: title, exact: true });
}

test.describe("英文頁的語系切換鈕", () => {
	test("英文頁的語系切換鈕前往中文版同一路徑並保留查詢字串與錨點", async ({ page }) => {
		const requestedUrls: string[] = [];
		page.on("response", (response) => requestedUrls.push(response.url()));

		await routeGuestSession(page);
		await page.goto("/en/matchmaker/players?x=1#a");
		await expect(page.locator("html")).toHaveAttribute("lang", "en");
		await expect(
			page.getByRole("banner").getByRole("link", { name: en.account.signIn, exact: true }),
		).toBeVisible({ timeout: SESSION_TIMEOUT });

		await page.getByRole("banner").getByRole("link", { name: LOCALE_NATIVE_NAMES["zh-TW"] }).click();

		await expectUrlParts(
			page,
			{ pathname: "/matchmaker/players", search: "?x=1", hash: "#a" },
			"切換後的網址（路徑、查詢字串、錨點）",
		);
		await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant");
		expect(
			requestedUrls.filter((url) => url.includes("/zh-TW")),
			"過程中不應有任何回應的網址含 /zh-TW 前綴",
		).toEqual([]);
	});

	test("以鍵盤操作切換鈕也保留查詢字串與錨點", async ({ page }) => {
		await routeGuestSession(page);
		await page.goto("/en/matchmaker/players?x=1#a");
		await expect(page.locator("html")).toHaveAttribute("lang", "en");
		await expect(
			page.getByRole("banner").getByRole("link", { name: en.account.signIn, exact: true }),
		).toBeVisible({ timeout: SESSION_TIMEOUT });
		const switcher = switcherIn(page);
		await expect(switcher).toBeVisible();

		await tabUntilFocused(page, switcher);
		await page.keyboard.press("Enter");

		await expectUrlParts(
			page,
			{ pathname: "/matchmaker/players", search: "?x=1", hash: "#a" },
			"以鍵盤切換後的網址（路徑、查詢字串、錨點）",
		);
		await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant");
	});

	test("從 404 頁切換語系後顯示另一語系的 404 頁", async ({ page }) => {
		await routeGuestSession(page);
		const watcher = watchLoads(page);

		await page.goto("/en/no-such-page");
		await expect(notFoundHeading(page, en.notFound.title)).toBeVisible();
		await expectNoReloadLoop(page, watcher, 1, "/en/no-such-page");

		await switcherIn(page).click();
		await expectUrlParts(
			page,
			{ pathname: "/no-such-page", search: "", hash: "" },
			"英文 404 頁切換後的網址",
		);
		await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant");
		await expect(notFoundHeading(page, zh.notFound.title)).toBeVisible();
		await expectNoReloadLoop(page, watcher, 2, "/no-such-page");

		await switcherIn(page).click();
		await expectUrlParts(
			page,
			{ pathname: "/en/no-such-page", search: "", hash: "" },
			"中文 404 頁切換後的網址",
		);
		await expect(page.locator("html")).toHaveAttribute("lang", "en");
		await expect(notFoundHeading(page, en.notFound.title)).toBeVisible();
		await expectNoReloadLoop(page, watcher, 3, "/en/no-such-page");
	});

	test("切換語系後本機資料仍在", async ({ page }) => {
		await routeGuestSession(page);
		const players = [1, 2, 3, 4].map(buildTestPlayer);

		// 只種一次且不用 addInitScript：它在每次導覽都重寫，會把切換後遺失的資料補回而掩蓋問題
		await page.goto("/matchmaker/players");
		await page.evaluate(
			({ key, value }) => {
				window.localStorage.setItem(key, value);
			},
			{ key: ROSTER_STORAGE_KEY, value: JSON.stringify({ version: 1, players }) },
		);
		await page.reload();
		await expectRosterListed(page, "中文頁（切換前）");
		const before = await readRosterRaw(page);
		expect(before, "切換前 LocalStorage 應有名單").not.toBeNull();

		await switcherIn(page).click();
		await expectUrlParts(
			page,
			{ pathname: "/en/matchmaker/players", search: "", hash: "" },
			"切到英文後的網址",
		);
		await expectRosterListed(page, "英文頁");
		expect(await readRosterRaw(page), "切到英文後名單的 LocalStorage 值應逐字相同").toBe(before);

		await switcherIn(page).click();
		await expectUrlParts(
			page,
			{ pathname: "/matchmaker/players", search: "", hash: "" },
			"切回中文後的網址",
		);
		await expectRosterListed(page, "中文頁（切回後）");
		expect(await readRosterRaw(page), "切回中文後名單的 LocalStorage 值應逐字相同").toBe(before);
	});

	test("英文 navbar 含語系切換鈕在各寬度皆單行且完整落在視口內", async ({ page }) => {
		// 8 種寬度 × 7 個元素、多為 soft 斷言；預設 30 秒在列出所有失敗寬度前可能先逾時。
		test.setTimeout(120_000);
		await routeGuestSession(page);

		const banner = page.getByRole("banner");
		const entry = banner.getByRole("link", { name: en.account.signIn, exact: true });
		const switcher = banner.locator("[data-locale-switcher]");
		const navLink = (name: string) =>
			banner.getByRole("navigation").getByRole("link", { name, exact: true });

		await page.setViewportSize({ width: 1280, height: HEIGHT });
		await page.goto("/en");
		await expect(entry).toBeVisible({ timeout: SESSION_TIMEOUT });
		await expect(switcher).toBeVisible();
		await fontsReady(page);

		const wideHeights: Record<string, number> = {};
		for (const label of EN_NAV_LABELS) {
			wideHeights[label] = await navLink(label).evaluate(
				(el) => el.getBoundingClientRect().height,
			);
		}

		for (const width of WIDTHS) {
			await test.step(`${width}px`, async () => {
				await page.setViewportSize({ width, height: HEIGHT });
				await fontsReady(page);

				await expect.soft(entry, `${width}px 帳號入口`).toBeInViewport({ ratio: 1 });
				await expect.soft(switcher, `${width}px 語系切換鈕`).toBeInViewport({ ratio: 1 });
				for (const label of EN_NAV_LABELS) {
					const link = navLink(label);
					await expect.soft(link, `${width}px「${label}」`).toBeInViewport({ ratio: 1 });
					const height = await link.evaluate((el) => el.getBoundingClientRect().height);
					expect
						.soft(height, `${width}px「${label}」高度（不換行）`)
						.toBeLessThanOrEqual(wideHeights[label] + WRAP_TOLERANCE_PX);
				}

				// 溢出時內容會先吃掉容器右內距，toBeInViewport 與 scrollWidth 都還看不出來，
				// 只有切換鈕右緣超出內容框才抓得到。
				const measured = await page.evaluate(() => {
					const container = document.querySelector("header > div");
					const target = document.querySelector("[data-locale-switcher]");
					if (container === null || target === null) return null;
					const containerRect = container.getBoundingClientRect();
					return {
						contentRight:
							containerRect.right - Number.parseFloat(getComputedStyle(container).paddingRight),
						switcherRight: target.getBoundingClientRect().right,
						containerScroll: container.scrollWidth,
						containerClient: container.clientWidth,
					};
				});
				expect.soft(measured, `${width}px 量測到 header 容器與切換鈕`).not.toBeNull();
				if (measured !== null) {
					expect
						.soft(measured.switcherRight, `${width}px 切換鈕右緣不超出容器內容框`)
						.toBeLessThanOrEqual(measured.contentRight + RIGHT_EDGE_TOLERANCE_PX);
					expect
						.soft(measured.containerScroll, `${width}px header 內層容器 scrollWidth`)
						.toBeLessThanOrEqual(measured.containerClient);
				}
			});
		}
	});
});

// test.use 會套用到所在 describe 的全部 test，停用 JavaScript 的情境因此獨立成一組
test.describe("停用 JavaScript 的語系切換鈕", () => {
	test.use({ javaScriptEnabled: false });

	test("關閉 JavaScript 時切換鈕仍指向另一語系的同一路徑", async ({ page }) => {
		const cases = [
			{ start: "/quiz", expectedHref: "/en/quiz" },
			{ start: "/en/matchmaker/players?x=1", expectedHref: "/matchmaker/players" },
			{ start: "/en/no-such-page", expectedHref: "/no-such-page" },
		];
		for (const { start, expectedHref } of cases) {
			await page.goto(start);
			await expect(switcherIn(page), `${start} 的切換鈕 href`).toHaveAttribute("href", expectedHref);
		}
	});
});
