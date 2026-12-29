import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { waitForHydration } from "../helpers/hydration";

// 比賽賽程表：各印一頁與單淘汰的版面。只在 i18n project（Chromium）執行，因為只有 Chromium 能輸出 PDF。

const LOCALES = [
	{ path: "/tournament", text: zh.tournament, rotation: zh.rotation },
	{ path: "/en/tournament", text: en.tournament, rotation: en.rotation },
] as const;
const MARGIN = { top: "1cm", right: "1cm", bottom: "1cm", left: "1cm" };
const HANDWRITTEN = '[data-print="tournament-standings"], [data-print="tournament-score"], [data-print="rotation-names"]';

/** 每一頁各有一個 /Type /Page 物件；/Type /Pages 是頁面樹，不算。 */
function pageCount(pdf: Buffer): number {
	return pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length ?? 0;
}

async function expectNoHorizontalScroll(page: Page, label: string): Promise<void> {
	const width = await page.evaluate(() => ({
		scroll: document.documentElement.scrollWidth,
		client: document.documentElement.clientWidth,
	}));
	expect(width.scroll, label).toBeLessThanOrEqual(width.client);
}

test("8 隊循環賽與 16 隊單淘汰各印成一頁", async ({ page }) => {
	for (const { path, text, rotation } of LOCALES) {
		for (const [section, title, marks] of [
			["#round-robin", text.roundRobin, ["tournament-standings", "tournament-score"]],
			["#knockout", text.knockout, ["rotation-names", "tournament-score"]],
		] as const) {
			await page.goto(path);
			const table = page.locator(`${section} details`).last();
			await table.locator("summary").click();
			await expect(table.locator("[data-round]").last()).toBeVisible();

			await page.emulateMedia({ media: "print" });
			await expect(page.locator("h2:visible")).toHaveText([title]);
			await expect(page.locator("details:visible")).toHaveCount(1);
			for (const mark of marks) {
				await expect(table.locator(`[data-print="${mark}"]`).first(), mark).toBeVisible();
			}
			for (const hidden of [
				page.locator("body > header"),
				page.getByRole("navigation", { name: text.jumpLabel }),
				page.getByText(rotation.printHint, { exact: true }),
				page.getByRole("button", { name: rotation.print, exact: true }),
				page.getByRole("status"),
				page.getByRole("link", { name: text.nextStepLink, exact: true }),
			]) {
				await expect(hidden).toBeHidden();
			}
			await page.emulateMedia({ media: null });
			for (const format of ["A4", "Letter"]) {
				expect(pageCount(await page.pdf({ format, margin: MARGIN })), `${path} ${title} ${format}`).toBe(1);
			}
		}
	}
});

test("兩種賽制各展開一張時分成兩頁", async ({ page }) => {
	for (const { path } of LOCALES) {
		await page.goto(path);
		for (const section of ["#round-robin", "#knockout"]) {
			const table = page.locator(`${section} details`).last();
			await table.locator("summary").click();
			await expect(table.locator("[data-round]").last()).toBeVisible();
		}
		for (const format of ["A4", "Letter"]) {
			expect(pageCount(await page.pdf({ format, margin: MARGIN })), `${path} ${format}`).toBe(2);
		}
	}
});

test("單淘汰在寬螢幕各輪並排、手機由上往下排且不溢出", async ({ page }) => {
	for (const { path } of LOCALES) {
		for (const width of [1280, 320]) {
			await page.setViewportSize({ width, height: 800 });
			await page.goto(path);
			await page.locator("details").evaluateAll((elements) => {
				for (const element of elements) (element as HTMLDetailsElement).open = true;
			});
			const bracket = page.locator("#knockout details").last();
			await expect(bracket.locator("[data-match]")).toHaveCount(15);
			await expect(page.locator(HANDWRITTEN).locator("visible=true")).toHaveCount(0);
			await expectNoHorizontalScroll(page, `${path} ${width}`);

			const rounds = await bracket.locator("[data-round]").evaluateAll((elements) =>
				elements.map((element) => {
					const box = element.getBoundingClientRect();
					return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
				}),
			);
			expect(rounds).toHaveLength(4);
			for (const [index, round] of rounds.slice(1).entries()) {
				if (width === 1280) expect(round.left, `${path} 第 ${index + 2} 輪在右側`).toBeGreaterThanOrEqual(rounds[index].right);
				else expect(round.top, `${path} 第 ${index + 2} 輪在下方`).toBeGreaterThanOrEqual(rounds[index].bottom);
			}
			if (width === 320) continue;

			// 16 隊沒有輪空：第 9 場起，每一場的來源依序是前面的兩場
			const centers = await bracket.locator("[data-match]").evaluateAll((elements) =>
				elements.map((element) => {
					const box = element.getBoundingClientRect();
					return (box.top + box.bottom) / 2;
				}),
			);
			for (let match = 9; match <= 15; match += 1) {
				const first = (match - 9) * 2;
				const middle = (centers[first] + centers[first + 1]) / 2;
				expect(Math.abs(centers[match - 1] - middle), `${path} 第 ${match} 場置中`).toBeLessThanOrEqual(1);
			}
		}
	}
});

test("估算要打多久，兩種寬度都不溢出", async ({ page }) => {
	for (const { path, duration, result } of [
		{ path: "/tournament", duration: zh.tournamentDuration, result: "共 7 場，大約要 1 小時 40 分鐘。" },
		{ path: "/en/tournament", duration: en.tournamentDuration, result: "7 matches, about 1 hour 40 minutes." },
	]) {
		for (const width of [320, 1280]) {
			await page.setViewportSize({ width, height: 800 });
			await page.goto(path);
			const format = page.getByLabel(duration.format, { exact: true });
			await waitForHydration(format);
			await format.selectOption("knockout");
			await page.getByLabel(duration.teams, { exact: true }).selectOption("8");
			await expect(page.getByRole("status").filter({ hasText: result })).toBeVisible();
			await expectNoHorizontalScroll(page, `${path} ${width}`);
			// 選單放不下時文字會被截斷，不會撐開版面，所以另外量文字寬度
			const clipped = await page.locator("main select").evaluateAll((selects) =>
				(selects as HTMLSelectElement[]).flatMap((select) => {
					const style = getComputedStyle(select);
					const context = document.createElement("canvas").getContext("2d")!;
					context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
					const arrow = 20;
					const room = select.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - arrow;
					return [...select.options].map(({ text }) => text).filter((text) => context.measureText(text).width > room);
				}),
			);
			expect(clipped, `${path} ${width}`).toEqual([]);
		}
	}
});
