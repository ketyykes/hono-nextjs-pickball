import { test, expect } from "@playwright/test";

// 首頁 Part 03「技術與實力進階」的 E2E：位置順序、該做／不該做圖示、實力分級文字呈現與窄螢幕版面。

test.describe("首頁 Part 03 技術與實力進階", () => {
	test("Part 03 位於 Part 02 之後、Conclusion 之前且三段依序排列", async ({ page }) => {
		await page.goto("/");

		const partHeading = page.getByRole("heading", { name: "技術與實力進階" });
		await expect(partHeading).toBeAttached();

		// 以文件順序斷言：#starter → Part 03 標題 → #shots → #habits → #levels → Conclusion
		const orderedOk = await page.evaluate(() => {
			const starter = document.querySelector("#starter");
			const part = Array.from(document.querySelectorAll("h2")).find(
				(el) => el.textContent?.trim() === "技術與實力進階",
			);
			const shots = document.querySelector("#shots");
			const habits = document.querySelector("#habits");
			const levels = document.querySelector("#levels");
			const conclusion = Array.from(document.querySelectorAll("h2")).find((el) =>
				el.textContent?.includes("結論：從規則到裝備的關鍵決策"),
			);
			const chain = [starter, part, shots, habits, levels, conclusion];
			if (chain.some((el) => el == null)) return false;
			for (let i = 0; i < chain.length - 1; i++) {
				const position = chain[i]!.compareDocumentPosition(chain[i + 1]!);
				if (!(position & Node.DOCUMENT_POSITION_FOLLOWING)) return false;
			}
			return true;
		});
		expect(orderedOk).toBe(true);
	});

	test("該做與不該做各 10 條並以圖示標示", async ({ page }) => {
		await page.goto("/");
		const habits = page.locator("#habits");
		await habits.scrollIntoViewIfNeeded();

		await expect(habits.getByText("聰明打球。正確打球。掌握比賽。")).toBeVisible();
		await expect(habits.getByText("好習慣贏得分數。好態度贏得尊重。")).toBeVisible();

		for (const groupTitle of ["該做", "不該做"]) {
			const heading = habits.getByRole("heading", { name: groupTitle, exact: true });
			await expect(heading).toBeVisible();
			const items = heading.locator("xpath=following-sibling::ul[1]/li");
			await expect(items).toHaveCount(10);
			for (let i = 0; i < 10; i++) {
				await expect(items.nth(i).locator('svg[aria-hidden="true"]')).toHaveCount(1);
			}
		}
	});

	test("實力分級以文字呈現 10 級並附 DUPR 說明", async ({ page }) => {
		await page.goto("/");
		const levels = page.locator("#levels");
		await levels.scrollIntoViewIfNeeded();

		await expect(
			levels.getByRole("heading", { name: "實力分級參考（自評用）" }),
		).toBeVisible();

		const rows = levels.locator("ol > li");
		await expect(rows).toHaveCount(10);
		for (const level of ["1.0", "1.5", "2.0", "2.5", "3.0", "3.5", "4.0", "4.5", "5.0", "5.5+"]) {
			await expect(levels.getByText(level, { exact: true })).toBeVisible();
		}
		for (const name of ["初學者", "入門級", "初中階", "中階", "進階", "菁英", "半職業", "職業選手"]) {
			await expect(levels.getByText(name, { exact: true }).first()).toBeVisible();
		}

		await expect(levels.getByText("DUPR", { exact: false }).first()).toBeVisible();
		await expect(levels.locator("img")).toHaveCount(0);
	});

	test("375px 寬時實力分級不需水平捲動", async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 800 });
		await page.goto("/");
		const levels = page.locator("#levels");
		await levels.scrollIntoViewIfNeeded();
		await expect(levels).toBeVisible();

		const overflow = await levels.evaluate((el) => ({
			scrollWidth: el.scrollWidth,
			clientWidth: el.clientWidth,
		}));
		expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);
	});

	test("TocBar 列出 13 個錨點且 Part 03 三項位於最後", async ({ page }) => {
		await page.goto("/");

		const links = page.getByRole("navigation").filter({ hasText: "目錄" }).getByRole("link");
		await expect(links).toHaveCount(13);
		await expect(links.nth(10)).toHaveAttribute("href", "#shots");
		await expect(links.nth(11)).toHaveAttribute("href", "#habits");
		await expect(links.nth(12)).toHaveAttribute("href", "#levels");
	});
});
