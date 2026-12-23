import { expect, test } from "@playwright/test";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { waitForHydration } from "../helpers/hydration";

// 常見爭議頁：群組裡的連結會直接開到某一條，所以從錨點進入檢查。

const ANCHOR = "stray-ball";
const LOCALES = [
	{ path: "/rulings", text: zh.rulings },
	{ path: "/en/rulings", text: en.rulings },
] as const;

test("由錨點開啟單條爭議並複製", async ({ page }) => {
	test.setTimeout(120_000);
	await page.addInitScript(() => {
		// 固定走複製的路徑，內容才讀得到
		Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
		Object.defineProperty(navigator, "clipboard", {
			configurable: true,
			value: {
				writeText: async (value: string) => {
					document.documentElement.dataset.copied = value;
				},
			},
		});
	});
	for (const { path, text } of LOCALES) {
		for (const width of [320, 1280]) {
			const label = `${path} ${width}`;
			await page.setViewportSize({ width, height: 700 });
			// 只換 fragment 不會重新載入，先離開再開啟
			await page.goto("about:blank");
			await page.goto(`${path}#${ANCHOR}`);
			const article = page.locator(`article#${ANCHOR}`);
			const button = article.getByRole("button", {
				name: text.shareLabel.replace("{question}", text.strayBall.question),
				exact: true,
			});
			await waitForHydration(button);

			const navbarBottom = await page.locator("header").first().evaluate((header) => header.getBoundingClientRect().bottom);
			await expect
				.poll(async () => {
					const box = (await article.boundingBox())!;
					return box.y >= navbarBottom && box.y + box.height <= 700;
				}, label)
				.toBe(true);
			expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), label).toBe(true);
			expect((await button.boundingBox())!.height, label).toBeGreaterThanOrEqual(44);

			await button.click();
			await expect(article.getByRole("status")).toHaveText(text.shareCopied);
			const lines = (await page.locator("html").getAttribute("data-copied"))!.split("\n");
			expect(lines.slice(0, 2), label).toEqual([text.strayBall.question, text.strayBall.answer]);
			expect(lines.at(-1), label).toMatch(new RegExp(`^https://.*${path}#${ANCHOR}$`));
		}
	}
});
