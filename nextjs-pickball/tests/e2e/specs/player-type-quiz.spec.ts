import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { createTranslator } from "next-intl";

import zh from "@/messages/zh-TW.json";
import { isBrowserNoise } from "../helpers/browser-noise";

// 球友類型測驗：由測驗頁進入，作答 8 題後到該型別的公開結果頁，可分享、看搭檔型別、重新測驗。
// 文案一律取自 zh-TW.json；等待一律用 web-first 斷言，不使用 waitForTimeout。

const QUESTION_COUNT = 8;
const COPIED_TEXT_KEY = "__copiedText";

// 缺 key 或 ICU 參數時 createTranslator 預設回傳 key 路徑，頁面端斷言會空洞通過，所以遇錯一律拋出
const t = createTranslator({
	locale: "zh-TW",
	messages: zh,
	onError: (error) => {
		throw error;
	},
});

/** 收集 console error、page error 與 hydration 錯誤，寫法比照 i18n/quiz.spec.ts。 */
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

async function expectQuestion(page: Page, number: number): Promise<void> {
	const progress = t("quiz.progress", { current: number, total: QUESTION_COUNT });
	await expect(page.getByText(progress, { exact: true })).toBeVisible();
}

/** 等題號出現後再選第一個選項，避免點到上一題的按鈕。 */
async function chooseFirstOption(page: Page, number: number): Promise<void> {
	await expectQuestion(page, number);
	await page.locator("h2 + div").getByRole("button").first().click();
}

test.describe("球友類型測驗", () => {
	test("從測驗頁進入球友類型測驗，完成後看結果、分享並前往搭檔型別", async ({ page }) => {
		const { consoleErrors, pageErrors, hydrationErrors } = setupConsoleMonitor(page);
		const heading = page.getByRole("heading", { level: 1 });

		await stubShare(page);
		await page.goto("/quiz");
		// 規則測驗只在瀏覽器端渲染，題號出現代表 hydration 已完成；之後走站內換頁，第一題的點擊才不會遺失
		await expect(page.getByText(t("quiz.progress", { current: 1, total: 10 }), { exact: true })).toBeVisible();
		await page.getByRole("link", { name: zh.quiz.type.entryLink, exact: true }).click();
		await expect(page).toHaveURL(/\/quiz\/type$/);

		await chooseFirstOption(page, 1);
		await expectQuestion(page, 2);
		await page.getByRole("button", { name: zh.quiz.type.previous, exact: true }).click();
		for (let number = 1; number <= QUESTION_COUNT; number++) {
			await chooseFirstOption(page, number);
		}

		await expect(page).toHaveURL(/\/quiz\/type\/pizza-tosser$/);
		await expect(heading).toHaveText("甩餅師傅型");
		await page.getByRole("button", { name: zh.quiz.type.share, exact: true }).click();
		await expect(page.getByRole("status").filter({ hasText: zh.quiz.type.shareCopied })).toBeVisible();
		const shareText = t("typeQuiz.shareText", {
			name: zh.playerTypes.pizzaTosser.name,
			tagline: zh.playerTypes.pizzaTosser.tagline,
		});
		const origin = new URL(page.url()).origin;
		expect(await readCopiedText(page)).toBe(`${shareText}\n${origin}/quiz/type/pizza-tosser`);

		await page.getByRole("main").getByRole("link", { name: zh.playerTypes.dishwasher.name, exact: true }).click();
		await expect(page).toHaveURL(/\/quiz\/type\/dishwasher$/);
		await expect(heading).toHaveText("洗碗機型");

		await page.getByRole("link", { name: zh.quiz.type.takeQuiz, exact: true }).click();
		await expect(page).toHaveURL(/\/quiz\/type$/);
		await expectQuestion(page, 1);

		expect(hydrationErrors, `Hydration mismatch: ${hydrationErrors.join(", ")}`).toHaveLength(0);
		expect(consoleErrors, `Console errors: ${consoleErrors.join(", ")}`).toHaveLength(0);
		expect(pageErrors, `非 hydration 的 Page errors: ${pageErrors.join(", ")}`).toHaveLength(0);
	});

	// 不監看 console：瀏覽器會把主文件的 404 回應記成 console error
	test("不存在的型別代號顯示 404 頁", async ({ page }) => {
		const response = await page.goto("/quiz/type/no-such-type");
		expect(response?.status()).toBe(404);
		await expect(
			page.getByRole("main").getByRole("heading", { level: 1, name: zh.notFound.title, exact: true }),
		).toBeVisible();
	});
});
