import { test, expect } from "@playwright/test";
import type { Locator, Page, Route } from "@playwright/test";

import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";
import { isBrowserNoise } from "../helpers/browser-noise";

// 英文球友類型測驗：作答中與六個結果頁皆為英文，手機寬度不水平捲動，分享的網址帶 /en。

const QUESTION_COUNT = 8;
const COPIED_TEXT_KEY = "__copiedText";
const SESSION_TIMEOUT = 15_000;

const RESULTS = [
	{ slug: "slow-cooker", name: en.playerTypes.slowCooker.name },
	{ slug: "blowtorch", name: en.playerTypes.blowtorch.name },
	{ slug: "pizza-tosser", name: en.playerTypes.pizzaTosser.name },
	{ slug: "secret-sauce", name: en.playerTypes.secretSauce.name },
	{ slug: "dishwasher", name: en.playerTypes.dishwasher.name },
	{ slug: "head-chef", name: en.playerTypes.headChef.name },
] as const;

/** 收集 console error、page error 與 hydration 錯誤，寫法比照 quiz.spec.ts。 */
function setupConsoleMonitor(page: Page) {
	const consoleErrors: string[] = [];
	const pageErrors: string[] = [];
	const hydrationErrors: string[] = [];

	page.on("console", (msg) => {
		if (msg.type() === "error") {
			const text = msg.text();
			if (isBrowserNoise(text)) return;
			// 忽略 dev mode 常見 React 警告
			if (text.includes("Warning:") || text.includes("act(")) return;
			consoleErrors.push(text);
		}
	});

	page.on("pageerror", (error) => {
		const message = error.message;
		if (message.includes("Hydration failed") || message.includes("hydration")) {
			hydrationErrors.push(message.slice(0, 200));
		} else {
			pageErrors.push(message);
		}
	});

	return { consoleErrors, pageErrors, hydrationErrors };
}

/** 系統分享設為不支援，剪貼簿換成把內容存到 window 的替身：各瀏覽器讀剪貼簿的權限不一。 */
async function stubShare(page: Page): Promise<void> {
	await page.addInitScript((key: string) => {
		Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
		Object.defineProperty(navigator, "clipboard", {
			configurable: true,
			value: {
				writeText: async (text: string) => {
					(window as unknown as Record<string, string>)[key] = text;
				},
			},
		});
	}, COPIED_TEXT_KEY);
}

async function readCopiedText(page: Page): Promise<string> {
	return page.evaluate(
		(key) => (window as unknown as Record<string, string | undefined>)[key] ?? "",
		COPIED_TEXT_KEY,
	);
}

/** 訪客：/api/session 回啟用且未登入，登入連結因此會在 hydration 後出現。 */
async function routeGuestSession(page: Page): Promise<void> {
	await page.route("**/api/session", async (route: Route) => {
		await route.fulfill({
			json: { authEnabled: true, user: null, signInMethods: { google: true, emailPassword: true } },
		});
	});
}

/** 第一題在伺服器端就渲染，hydration 前的點擊會遺失；登入連結出現代表 hydration 已完成。 */
async function waitForHydration(page: Page): Promise<void> {
	await expect(
		page.getByRole("banner").getByRole("link", { name: en.account.signIn, exact: true }),
	).toBeVisible({ timeout: SESSION_TIMEOUT });
}

/** 取 body 內 header 以外的文字：複製後移除 navbar 與不可見的 script、style、noscript。 */
async function readBodyTextWithoutHeader(page: Page): Promise<string> {
	return page.evaluate(() => {
		const clone = document.body.cloneNode(true) as HTMLElement;
		clone
			.querySelectorAll("header, [role='banner'], script, style, noscript")
			.forEach((element) => element.remove());
		return clone.textContent ?? "";
	});
}

async function hasHorizontalScroll(page: Page): Promise<boolean> {
	return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
}

async function expectEnglishWithoutOverflow(page: Page, label: string): Promise<void> {
	expect(await readBodyTextWithoutHeader(page), `${label}不應有中日韓字元`).not.toMatch(CJK_PATTERN);
	expect(await hasHorizontalScroll(page), `${label}不應出現水平捲動`).toBe(false);
}

async function expectTouchHeight(control: Locator): Promise<void> {
	const box = await control.boundingBox();
	expect(box?.height ?? 0, `${await control.innerText()} 的觸控高度`).toBeGreaterThanOrEqual(44);
}

test.describe("英文球友類型測驗（手機寬度）", () => {
	test.use({ viewport: { width: 375, height: 667 } });

	test("英文球友類型測驗與六個結果頁皆為英文且手機寬度不溢出", async ({ page }) => {
		// 作答 8 題後另外整頁載入六個結果頁，可能超過預設逾時
		test.slow();
		const { consoleErrors, pageErrors, hydrationErrors } = setupConsoleMonitor(page);
		const heading = page.getByRole("heading", { level: 1 });

		await routeGuestSession(page);
		await stubShare(page);
		await page.goto("/en/quiz/type");
		await expect(heading).toHaveText(en.typeQuiz.heading);
		await waitForHydration(page);

		for (let number = 1; number <= QUESTION_COUNT; number++) {
			await expect(page.getByText(`Question ${number} of ${QUESTION_COUNT}`, { exact: true })).toBeVisible();
			await expectEnglishWithoutOverflow(page, `第 ${number} 題`);
			if (number === 2) await expectTouchHeight(page.getByRole("button", { name: en.quiz.type.previous, exact: true }));
			await page.locator("h2 + div").getByRole("button").nth(2).click();
		}

		await expect(page).toHaveURL(/\/en\/quiz\/type\/dishwasher$/);
		await expect(heading).toHaveText(en.playerTypes.dishwasher.name);
		await expectTouchHeight(page.getByRole("button", { name: en.quiz.type.share, exact: true }));
		await expectTouchHeight(page.getByRole("link", { name: en.quiz.type.takeQuiz, exact: true }));
		await expectTouchHeight(page.getByRole("link", { name: en.typeQuiz.guideHabits, exact: true }));
		await page.getByRole("button", { name: en.quiz.type.share, exact: true }).click();
		await expect(page.getByRole("status").filter({ hasText: en.quiz.type.shareCopied })).toBeVisible();
		expect(await readCopiedText(page)).toMatch(/\n\S+\/en\/quiz\/type\/dishwasher$/);

		for (const { slug, name } of RESULTS) {
			await page.goto(`/en/quiz/type/${slug}`);
			await expect(heading).toHaveText(name);
			await waitForHydration(page);
			await expectEnglishWithoutOverflow(page, `${slug} 結果頁`);
		}

		expect(hydrationErrors, `Hydration mismatch: ${hydrationErrors.join(", ")}`).toHaveLength(0);
		expect(consoleErrors, `Console errors: ${consoleErrors.join(", ")}`).toHaveLength(0);
		expect(pageErrors, `非 hydration 的 Page errors: ${pageErrors.join(", ")}`).toHaveLength(0);
	});
});
