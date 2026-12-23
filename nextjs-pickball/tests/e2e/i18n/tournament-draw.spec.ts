import { expect, test } from "@playwright/test";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";

const LOCALES = [
	{ path: "/tournament/draw", messages: zh },
	{ path: "/en/tournament/draw", messages: en },
] as const;
const TEAMS = ["A".repeat(60), ...Array.from({ length: 15 }, (_, index) => `Team ${index + 2}`)];

test("手機上抽十六隊單淘汰，複製並在重新整理後還原", async ({ page }) => {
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
	await page.setViewportSize({ width: 320, height: 640 });
	for (const { path, messages } of LOCALES) {
		const { tournamentDraw: text, tournament } = messages;
		await page.goto(path);
		await page.getByLabel(text.teams, { exact: true }).fill(TEAMS.join("\n"));
		await page.getByRole("radio", { name: tournament.knockout, exact: true }).check();
		await page.getByRole("button", { name: text.draw, exact: true }).click();

		const heading = page.getByRole("heading", { level: 2 });
		await expect(heading).toHaveText(text.resultTitle.replace("{count}", "1").replace("{teams}", "16"));
		await expect(heading).toBeFocused();
		const navbarBottom = await page.locator("header").first().evaluate((header) => header.getBoundingClientRect().bottom);
		await expect
			.poll(async () => {
				const box = (await heading.boundingBox())!;
				return box.y >= navbarBottom && box.y + box.height <= 640;
			}, path)
			.toBe(true);
		expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true);

		await page.getByRole("button", { name: text.share, exact: true }).click();
		await expect(page.locator("main").getByRole("status")).toHaveText(text.copied);
		const copied = (await page.locator("html").getAttribute("data-copied"))!;
		const matchLine = new RegExp(`^${text.match.replace("{match}", "\\d+").replace("{a}", ".+").replace("{b}", ".+")}$`, "gmu");
		expect(copied.match(matchLine), path).toHaveLength(15);
		for (const team of TEAMS) expect(copied).toContain(team);

		const lines = await page.locator("[data-draw-line]").allTextContents();
		await page.reload();
		await expect(heading).toHaveText(text.resultTitle.replace("{count}", "1").replace("{teams}", "16"));
		expect(await page.locator("[data-draw-line]").allTextContents(), path).toEqual(lines);
		await page.evaluate(() => localStorage.clear());
	}
});
