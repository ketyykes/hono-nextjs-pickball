import { test, expect } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

import { LOCALE_NATIVE_NAMES } from "@/i18n/locale-names";
import zh from "@/messages/zh-TW.json";

// 中文頁的語系切換鈕：各寬度的版面，以及點擊後前往英文版同一路徑。
// 版面與瀏覽器引擎有關（webkit 曾有 navbar 寬度競態），所以放在 specs/，由五個瀏覽器 project 執行。
// /api/session 以 page.route 回「啟用且未登入」，讓帳號入口固定為登入連結。

const SESSION_TIMEOUT = 15_000;
const WIDTHS = [320, 375, 390, 640, 700, 768, 1024, 1280] as const;
const HEIGHT = 700;
// 換行會讓高度倍增；容許 4px 以吸收字型度量差異。
const WRAP_TOLERANCE_PX = 4;
const RIGHT_EDGE_TOLERANCE_PX = 1;

const NAV_LABELS = [
	zh.navbar.links.home,
	zh.navbar.links.tour,
	zh.navbar.links.scoreboard,
	zh.navbar.links.quiz,
	zh.navbar.links.matchmaker,
];

// 字型換上前後字寬不同，量測前先等字型就緒。
async function fontsReady(page: Page): Promise<void> {
	await page.evaluate(async () => {
		await document.fonts.ready;
		return true;
	});
}

test.describe("中文頁的語系切換鈕", () => {
	test("語系切換鈕在各寬度完整落在視口內且導航列不溢出", async ({ page }) => {
		// 8 種寬度 × 7 個元素、多為 soft 斷言；預設 30 秒在列出所有失敗寬度前可能先逾時。
		test.setTimeout(120_000);
		await page.route("**/api/session", async (route: Route) => {
			await route.fulfill({ json: { authEnabled: true, user: null } });
		});

		const banner = page.getByRole("banner");
		const entry = banner.getByRole("link", { name: zh.account.signIn, exact: true });
		const switcher = banner.locator("[data-locale-switcher]");
		const navLink = (name: string) =>
			banner.getByRole("navigation").getByRole("link", { name, exact: true });

		await page.setViewportSize({ width: 1280, height: HEIGHT });
		await page.goto("/");
		await expect(entry).toBeVisible({ timeout: SESSION_TIMEOUT });
		await expect(switcher).toBeVisible();
		await fontsReady(page);

		const wideHeights: Record<string, number> = {};
		for (const label of NAV_LABELS) {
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
				for (const label of NAV_LABELS) {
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

	test("中文頁的語系切換鈕前往英文版同一路徑並保留查詢字串與錨點", async ({ page }) => {
		await page.route("**/api/session", async (route: Route) => {
			await route.fulfill({ json: { authEnabled: true, user: null } });
		});
		await page.goto("/quiz?x=1#top");
		await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant");
		// 帳號入口出現代表 hydration 與 session 都已完成，之後點擊才不會落在尚未掛上事件的 DOM
		await expect(
			page.getByRole("banner").getByRole("link", { name: zh.account.signIn, exact: true }),
		).toBeVisible({ timeout: SESSION_TIMEOUT });

		await page.getByRole("banner").getByRole("link", { name: LOCALE_NATIVE_NAMES.en }).click();

		await expect
			.poll(
				() => {
					const url = new URL(page.url());
					return { pathname: url.pathname, search: url.search, hash: url.hash };
				},
				{ message: "切換後的網址（路徑、查詢字串、錨點）" },
			)
			.toEqual({ pathname: "/en/quiz", search: "?x=1", hash: "#top" });
		await expect(page.locator("html")).toHaveAttribute("lang", "en");
	});
});
