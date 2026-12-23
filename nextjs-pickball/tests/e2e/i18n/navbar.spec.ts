import { test, expect } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";

// 英文 navbar 與帳號入口。/api/session 以 page.route 回固定快照，不依賴後端的登入設定；
// 連結一律限定在 banner 內查找，因為頁面本文有同名文字。

interface SessionBody {
	authEnabled: boolean;
	user: { id: string; email: string; name: string } | null;
}

const GUEST: SessionBody = { authEnabled: true, user: null };
const USER: SessionBody = {
	authEnabled: true,
	user: { id: "e2e-user", email: "e2e@example.com", name: "E2E Tester" },
};

const SESSION_TIMEOUT = 15_000;

const EN_LINKS = [
	{ name: en.navbar.links.home, href: "/en" },
	{ name: en.navbar.links.tour, href: "/en/tour" },
	{ name: en.navbar.links.scoreboard, href: "/en/scoreboard" },
	{ name: en.navbar.links.quiz, href: "/en/quiz" },
	{ name: en.navbar.links.matchmaker, href: "/en/matchmaker" },
];

async function routeSession(page: Page, getBody: () => SessionBody): Promise<void> {
	await page.route("**/api/session", async (route: Route) => {
		await route.fulfill({ json: getBody() });
	});
}

// Noto Sans TC 以 font-display: swap 載入；字型換上前後字寬不同，量測前先等字型就緒。
async function fontsReady(page: Page): Promise<void> {
	await page.evaluate(async () => {
		await document.fonts.ready;
		return true;
	});
}

test.describe("英文 navbar", () => {
	test("英文語系的 navbar 與帳號入口為英文且不含中日韓字元", async ({ page }) => {
		let body: SessionBody = GUEST;
		await routeSession(page, () => body);
		const banner = page.getByRole("banner");
		// 語系切換鈕上的「繁體中文」是各語言以自己的文字書寫的名稱；暫時隱藏它再取 innerText，取完還原
		const readBannerTextWithoutSwitcher = () =>
			banner.evaluate((element: HTMLElement) => {
				const switcher = element.querySelector<HTMLElement>("[data-locale-switcher]");
				const previousDisplay = switcher?.style.display ?? "";
				if (switcher) switcher.style.display = "none";
				const text = element.innerText;
				if (switcher) switcher.style.display = previousDisplay;
				return text;
			});

		for (const path of ["/en", "/en/matchmaker"]) {
			await page.setViewportSize({ width: 1280, height: 800 });

			body = GUEST;
			await page.goto(path);
			await expect(banner.getByRole("link", { name: "Sign in", exact: true })).toBeVisible({
				timeout: SESSION_TIMEOUT,
			});
			await expect(banner.getByText(en.navbar.brand)).toBeVisible();
			for (const link of EN_LINKS) {
				const navLink = banner.getByRole("navigation").getByRole("link", {
					name: link.name,
					exact: true,
				});
				await expect(navLink, `${path} 的「${link.name}」`).toHaveAttribute("href", link.href);
			}
			expect(await readBannerTextWithoutSwitcher(), `${path} 未登入`).not.toMatch(CJK_PATTERN);

			body = USER;
			await page.goto(path);
			await expect(banner.getByRole("button", { name: "Sign out", exact: true })).toBeVisible({
				timeout: SESSION_TIMEOUT,
			});
			expect(await readBannerTextWithoutSwitcher(), `${path} 已登入`).not.toMatch(CJK_PATTERN);
		}
	});

	test("英文語系的 navbar 在 320px、375px、390px 皆單行且完整落在視口內", async ({
		page,
	}) => {
		// 3 種寬度 × 6 個元素、全為 soft 斷言；預設 30 秒在列出所有失敗寬度前可能先逾時。
		test.setTimeout(90_000);
		// 換行會讓高度倍增；容許 4px 以吸收字型度量差異。
		const WRAP_TOLERANCE_PX = 4;
		await routeSession(page, () => GUEST);

		const banner = page.getByRole("banner");
		const entry = banner.getByRole("link", { name: "Sign in", exact: true });
		const navLink = (name: string) =>
			banner.getByRole("navigation").getByRole("link", { name, exact: true });

		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/en");
		await expect(entry).toBeVisible({ timeout: SESSION_TIMEOUT });
		await fontsReady(page);

		const wideHeights: Record<string, number> = {};
		for (const link of EN_LINKS) {
			wideHeights[link.name] = await navLink(link.name).evaluate(
				(el) => el.getBoundingClientRect().height,
			);
		}

		for (const width of [320, 375, 390]) {
			await test.step(`${width}px`, async () => {
				await page.setViewportSize({ width, height: 700 });
				await fontsReady(page);

				await expect.soft(entry, "帳號入口").toBeInViewport({ ratio: 1 });
				for (const link of EN_LINKS) {
					const target = navLink(link.name);
					await expect.soft(target, `「${link.name}」`).toBeInViewport({ ratio: 1 });
					const height = await target.evaluate((el) => el.getBoundingClientRect().height);
					expect
						.soft(height, `「${link.name}」高度（不換行）`)
						.toBeLessThanOrEqual(wideHeights[link.name] + WRAP_TOLERANCE_PX);
				}
			});
		}
	});
});
