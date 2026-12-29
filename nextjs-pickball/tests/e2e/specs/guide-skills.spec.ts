import { test, expect } from "@playwright/test";

// 首頁 Part 03「技術與實力進階」的 E2E：位置順序、該做／不該做圖示、實力分級文字呈現與窄螢幕版面。

test.describe("首頁 Part 03 技術與實力進階", () => {
	test("Part 03 位於 Part 02 之後、Conclusion 之前且三段依序排列", async ({ page }) => {
		await page.goto("/");

		const partHeading = page.getByRole("heading", { name: "技術與實力進階" });
		await expect(partHeading).toBeAttached();

		// 以文件順序斷言：#starter → Part 03 標題 → #shots → #habits → #levels → Conclusion
		const firstBrokenStep = await page.evaluate(() => {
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
			const chain = [
				["#starter", starter],
				["Part 03 標題", part],
				["#shots", shots],
				["#habits", habits],
				["#levels", levels],
				["Conclusion", conclusion],
			] as const;
			for (const [name, el] of chain) {
				if (el == null) return `找不到 ${name}`;
			}
			for (let i = 0; i < chain.length - 1; i++) {
				const position = chain[i][1]!.compareDocumentPosition(chain[i + 1][1]!);
				if (!(position & Node.DOCUMENT_POSITION_FOLLOWING)) {
					return `${chain[i + 1][0]} 未位於 ${chain[i][0]} 之後`;
				}
			}
			return null;
		});
		expect(firstBrokenStep).toBeNull();

		// 擊球術語段需有 10 張卡片，並抽查一組英中術語可見
		const shotsSection = page.locator("#shots");
		await shotsSection.scrollIntoViewIfNeeded();
		await expect(shotsSection.locator("ul > li")).toHaveCount(10);
		await expect(shotsSection.getByText("Third Shot Drop", { exact: true })).toBeVisible();
		await expect(shotsSection.getByText("第三拍放短", { exact: true })).toBeVisible();
	});

	test("該做與不該做各 10 條並以圖示標示", async ({ page }) => {
		await page.goto("/");
		const habits = page.locator("#habits");
		await habits.scrollIntoViewIfNeeded();

		await expect(habits.getByText("聰明打球。正確打球。掌握比賽。")).toBeVisible();
		await expect(habits.getByText("好習慣贏得分數。好態度贏得尊重。")).toBeVisible();

		for (const [groupTitle, iconClass] of [
			["該做", "lucide-check"],
			["不該做", "lucide-x"],
		] as const) {
			const heading = habits.getByRole("heading", { name: groupTitle, exact: true });
			await expect(heading).toBeVisible();
			const items = heading.locator("xpath=following-sibling::ul[1]/li");
			await expect(items).toHaveCount(10);
			for (let i = 0; i < 10; i++) {
				const icon = items.nth(i).locator('svg[aria-hidden="true"]');
				await expect(icon).toHaveCount(1);
				await expect(icon).toHaveClass(new RegExp(`\\b${iconClass}\\b`));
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

		// 不能只比 #levels 的 scrollWidth：列表容器有 overflow-hidden，內容超出會被裁掉而不影響 scrollWidth，
		// 所以改逐一量測每列與其子元素是否越過列表右緣。
		const layout = await levels.evaluate((el) => {
			const list = el.querySelector("ol")!;
			const listRight = list.getBoundingClientRect().right;
			const tolerance = 0.5;
			let overflowCount = 0;
			let notSecondLineCount = 0;
			let notFullWidthCount = 0;
			const rows = Array.from(list.querySelectorAll(":scope > li"));
			for (const row of rows) {
				const targets = [row, ...Array.from(row.children)];
				for (const target of targets) {
					if (target.getBoundingClientRect().right > listRight + tolerance) overflowCount++;
					// 子元素框沒越界、但文字不換行時仍會撐出自身框外並被列表裁掉，需另比自身的捲動寬度
					if (target.scrollWidth > target.clientWidth + 1) overflowCount++;
				}
				const level = row.children[0].getBoundingClientRect();
				const name = row.children[1].getBoundingClientRect();
				const description = row.children[2].getBoundingClientRect();
				// 級別與分類名稱須同在第一行，說明在其下
				if (name.top >= level.bottom || description.top < Math.max(level.bottom, name.bottom)) {
					notSecondLineCount++;
				}
				// 說明需占滿列的內容寬度，而非被塞進前兩欄
				const contentRight =
					row.getBoundingClientRect().right - parseFloat(getComputedStyle(row).paddingRight);
				if (description.right < contentRight - tolerance) notFullWidthCount++;
			}
			return { rowCount: rows.length, overflowCount, notSecondLineCount, notFullWidthCount };
		});
		expect(layout.rowCount).toBe(10);
		expect(layout.overflowCount).toBe(0);
		expect(layout.notSecondLineCount).toBe(0);
		expect(layout.notFullWidthCount).toBe(0);

		const pageOverflow = await page.evaluate(() => ({
			scrollWidth: document.documentElement.scrollWidth,
			clientWidth: document.documentElement.clientWidth,
		}));
		expect(pageOverflow.scrollWidth).toBeLessThanOrEqual(pageOverflow.clientWidth);
	});

	test("TocBar 列出 13 個錨點且 Part 03 三項位於最後", async ({ page }) => {
		await page.goto("/");

		const links = page.getByRole("navigation").filter({ hasText: "目錄" }).getByRole("link");
		await expect(links).toHaveCount(13);
		await expect(links.nth(10)).toHaveAttribute("href", "#shots");
		await expect(links.nth(11)).toHaveAttribute("href", "#habits");
		await expect(links.nth(12)).toHaveAttribute("href", "#levels");
	});

	for (const width of [375, 1280]) {
		test(`${width} 寬時讀到每一段，目錄列都標出該段並把連結帶到畫面內`, async ({ page }) => {
			await page.setViewportSize({ width, height: 760 });
			await page.goto("/");
			const toc = page.getByRole("navigation").filter({ hasText: "目錄" });
			const current = toc.locator('[aria-current="location"]');
			const ids = await toc
				.getByRole("link")
				.evaluateAll((links) => links.map((link) => link.getAttribute("href")!.slice(1)));
			expect(ids).toHaveLength(13);

			// 往下讀完再往回讀；每段都比視窗高，只露出一部分也要認得出來
			for (const id of [...ids, ...ids.toReversed()]) {
				// 直接改變捲動位置，模擬讀者滑到這一段；不點目錄，避免瀏覽器自己把連結捲進來
				const scrollY = await page.evaluate((sectionId) => {
					const { top, height } = document.getElementById(sectionId)!.getBoundingClientRect();
					window.scrollTo({ top: window.scrollY + top + height / 2 - window.innerHeight * 0.4, behavior: "instant" });
					return window.scrollY;
				}, id);
				await expect(current).toHaveAttribute("href", `#${id}`);
				await expect
					.poll(async () => {
						const box = (await current.boundingBox())!;
						return box.x >= 0 && box.x + box.width <= width;
					}, id)
					.toBe(true);
				// 只捲目錄列，不能動到頁面
				expect(await page.evaluate(() => window.scrollY), id).toBe(scrollY);
			}

			// 直接跳到頁尾時標示最後一段；回到首屏時不標示，目錄列也回到開頭
			await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
			await expect(current).toHaveAttribute("href", `#${ids.at(-1)}`);
			await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
			await expect(current).toHaveCount(0);
			await expect.poll(async () => (await toc.getByRole("link").first().boundingBox())!.x).toBeGreaterThanOrEqual(0);
		});
	}
});
