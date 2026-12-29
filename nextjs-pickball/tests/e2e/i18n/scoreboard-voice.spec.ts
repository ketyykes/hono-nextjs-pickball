import { expect, test } from "@playwright/test";
import { createInitialState } from "@pickball/core/scoreboard/reducer";
import type { ScoreboardState } from "@pickball/core/scoreboard/types";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { waitForHydration } from "../helpers/hydration";

// 計分板的語音報分：實際的語音由系統發出，測試只記錄交給瀏覽器的文字；另外確認按鈕不蓋到其他內容。

const LOCALES = [
	{ path: "/scoreboard", text: zh.scoreboard, lang: "zh-TW" },
	{ path: "/en/scoreboard", text: en.scoreboard, lang: "en-US" },
] as const;
const VIEWPORTS = [
	{ width: 320, height: 568 },
	{ width: 390, height: 664 },
	{ width: 667, height: 375 },
	{ width: 844, height: 390 },
	{ width: 768, height: 1024 },
	{ width: 1280, height: 720 },
];

/** 內容最多的畫面：綁定場次、兩位數的比分、每隊兩位球員的姓名 */
const badge = (name: string) => ({ name, colorFrom: "#4f46e5", colorTo: "#818cf8", foreground: "#ffffff" });
const BOUND_MATCH: ScoreboardState = {
	...createInitialState({ matchId: "voice", courtNumber: 3, targetScore: 21 }),
	status: "playing",
	scores: { us: 20, them: 19 },
	teamPlayers: { us: [badge("Alexandra Longname"), badge("Benjamin Longname")], them: [badge("Catherine Longname"), badge("Daniella Longname")] },
};

declare global {
	interface Window {
		spokenTexts: string[];
	}
}

test("開啟後每一球都念出比分", async ({ page }) => {
	await page.addInitScript(() => {
		window.spokenTexts = [];
		window.speechSynthesis.speak = (utterance) => {
			window.spokenTexts.push(`${utterance.lang} ${utterance.text}`);
		};
	});
	for (const { path, text, lang } of LOCALES) {
		await page.goto(path);
		await page.evaluate(() => localStorage.clear());
		await page.reload();
		const toggle = page.getByRole("button", { name: text.voice.toggle, exact: true });
		await waitForHydration(toggle);
		await toggle.click();
		await expect(toggle).toHaveAttribute("aria-pressed", "true");
		const rally = page.locator("[data-serving] button");
		await rally.click();
		await expect
			.poll(() => page.evaluate(() => window.spokenTexts))
			.toEqual([`${lang} 0, 0, 2`, `${lang} 1, 0, 2`]);
	}
});

test("按鈕夠大，一般與專注模式都不蓋到面板的內容", async ({ page }) => {
	test.setTimeout(120_000);
	await page.addInitScript(
		(slots) => localStorage.setItem("scoreboard:matches:v1", slots),
		JSON.stringify({ voice: BOUND_MATCH }),
	);
	const pages = LOCALES.flatMap(({ path, text }) => [
		{ path, text },
		{ path: `${path}?match=voice`, text },
	]);
	for (const { path, text } of pages) {
		for (const viewport of VIEWPORTS) {
			await page.setViewportSize(viewport);
			await page.goto(path);
			const toggle = page.getByRole("button", { name: text.voice.toggle, exact: true });
			await waitForHydration(toggle);
			if (path.includes("match=")) await expect(page.getByText("Alexandra Longname", { exact: true })).toBeVisible();
			for (const mode of ["一般", "專注"]) {
				if (mode === "專注") await page.getByRole("button", { name: text.focus.enter, exact: true }).click();
				const label = `${path} ${viewport.width}×${viewport.height} ${mode}`;
				await expect(toggle, label).toBeInViewport({ ratio: 1 });
				const box = (await toggle.boundingBox())!;
				expect(Math.min(box.width, box.height), label).toBeGreaterThanOrEqual(44);
				// 量實際的文字與按鈕，不量置中排版的整列容器
				const covered = await toggle.evaluate(
					(button, { left, top, right, bottom }) =>
						Array.from(document.querySelectorAll("header *, button, [aria-live], [role=status], span"))
							.filter((element) => !button.contains(element) && element.textContent?.trim())
							.filter((element) => {
								const range = document.createRange();
								range.selectNodeContents(element);
								const rect = element.tagName === "BUTTON" ? element.getBoundingClientRect() : range.getBoundingClientRect();
								return rect.width > 0 && rect.left < right && rect.right > left && rect.top < bottom && rect.bottom > top;
							})
							.map((element) => element.textContent),
					{ left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height },
				);
				expect(covered, label).toEqual([]);
			}
			// 專注模式同時進入全螢幕，離開後才能改視窗大小
			await page.getByRole("button", { name: text.focus.exit, exact: true }).click();
			await expect(page.getByRole("button", { name: text.focus.enter, exact: true })).toBeVisible();
		}
	}
});
