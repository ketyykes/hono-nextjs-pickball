import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { isBrowserNoise } from "../helpers/browser-noise";

// 指南發球段落的「雙打發球輪轉互動」。期望文字取自翻譯檔。

const WINNERS = ["A", "B", "A"] as const;

/** 捲到發球段落並等它淡入完成；淡入由 hydration 後的程式觸發，完成即代表按鈕已可操作。 */
async function openDemo(page: Page, path: string, title: string): Promise<Locator> {
	await page.goto(path);
	const demo = page.locator("#serve").getByRole("group", { name: title, exact: true });
	await expect(async () => {
		await demo.scrollIntoViewIfNeeded();
		await expect(page.locator("#serve")).toHaveCSS("opacity", "1", { timeout: 1_000 });
	}).toPass();
	return demo;
}

test.describe("雙打發球輪轉互動", () => {
	test("在指南以鍵盤選哪隊贏球後更新報分", async ({ page }) => {
		const problems: string[] = [];
		page.on("console", (message) => {
			const isProblem = message.type() === "error" || message.type() === "warning";
			if (isProblem && !isBrowserNoise(message.text())) problems.push(message.text());
		});
		page.on("pageerror", (error) => problems.push(error.message));

		const text = zh.home.rotation;
		const demo = await openDemo(page, "/", text.title);
		const status = demo.getByRole("status");
		const winButton = (team: string) =>
			demo.getByRole("button", { name: text.teamWins.replace("{team}", team), exact: true });
		await expect(status).toContainText("0-0-2");

		// macOS 的 WebKit 預設不以 Tab 停在按鈕上，所以直接聚焦
		await winButton("A").press("Enter");
		await expect(status).toContainText("1-0-2");
		await winButton("B").press("Space");
		await expect(status).toContainText("0-1-1");
		expect(problems).toEqual([]);
	});

	test("手機寬度下互動區不溢出且按鈕不跳動", async ({ page }) => {
		// 英文說明最長，在最窄的螢幕最容易超過預留的四行
		const cases = [
			{ path: "/en", viewport: { width: 320, height: 568 }, text: en.home.rotation },
			{ path: "/", viewport: { width: 375, height: 667 }, text: zh.home.rotation },
		];
		for (const { path, viewport, text } of cases) {
			await page.setViewportSize(viewport);
			const demo = await openDemo(page, path, text.title);
			const overflow = await page.evaluate(() => {
				const root = document.documentElement;
				return root.scrollWidth - root.clientWidth;
			});
			expect(overflow, `${path} 的水平溢出`).toBeLessThanOrEqual(0);
			for (const button of await demo.getByRole("button").all()) {
				const box = await button.boundingBox();
				expect(box?.height ?? 0, `${path}「${await button.innerText()}」的觸控高度`).toBeGreaterThanOrEqual(44);
			}

			const aWins = demo.getByRole("button", { name: text.teamWins.replace("{team}", "A"), exact: true });
			const offsetInDemo = () =>
				aWins.evaluate(
					(button) =>
						button.getBoundingClientRect().top -
						button.closest('[role="group"]')!.getBoundingClientRect().top,
				);
			const initialOffset = await offsetInDemo();
			for (const [index, team] of WINNERS.entries()) {
				const before = await demo.getByRole("status").innerText();
				await demo.getByRole("button", { name: text.teamWins.replace("{team}", team), exact: true }).click();
				await expect.poll(() => demo.getByRole("status").innerText()).not.toBe(before);
				expect(
					Math.abs((await offsetInDemo()) - initialOffset),
					`${path} 第 ${index + 1} 次按下後的位移`,
				).toBeLessThanOrEqual(1);
			}
		}
	});
});
