import { test, expect } from "@playwright/test";

import en from "@/messages/en.json";
import { CJK_PATTERN } from "@/tests/cjk";

// 語系路由與英文介面的 E2E。SSR 內容一律用 request.get() 取回原始 HTML（不執行
// JavaScript），確認伺服器回應本身就完整；轉址用 maxRedirects: 0 才看得到 Location。
// 站內導覽、連結一律限定在 banner／main 內查找，因為 navbar 與頁面有同名文字。

const ZH_META_TITLE = "匹克球新手完全入門：規則與球拍選購一次搞懂";
const ZH_META_DESCRIPTION = "規則與球拍選購一次搞懂的匹克球新手完整指南";

const EN_LANG_PATTERN = /<html[^>]*\blang="en"/;
const ZH_LANG_PATTERN = /<html[^>]*\blang="zh-Hant"/;
const KEY_PATH_FALLBACK_PATTERN = /\bhealth\.[a-zA-Z]/;

test.describe("語系路由", () => {
	test("英文首頁回應 200 且 html lang 為 en，中文首頁維持 zh-Hant", async ({ page }) => {
		const zhResponse = await page.goto("/");
		expect(zhResponse?.status()).toBe(200);
		await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant");
		await expect(page.getByRole("heading", { level: 1 })).toContainText("匹克球");

		const enResponse = await page.goto("/en");
		expect(enResponse?.status()).toBe(200);
		await expect(page.locator("html")).toHaveAttribute("lang", "en");
	});

	test("/zh-TW 前綴的網址轉址到不帶前綴的中文網址", async ({ request }) => {
		const home = await request.get("/zh-TW", { maxRedirects: 0 });
		expect(home.status()).toBeGreaterThanOrEqual(300);
		expect(home.status()).toBeLessThan(400);
		expect(new URL(home.headers()["location"], "http://localhost:3005").pathname).toBe("/");

		const withQuery = await request.get("/zh-TW/matchmaker?tab=x", { maxRedirects: 0 });
		expect(withQuery.status()).toBeGreaterThanOrEqual(300);
		expect(withQuery.status()).toBeLessThan(400);
		const location = new URL(withQuery.headers()["location"], "http://localhost:3005");
		expect(`${location.pathname}${location.search}`).toBe("/matchmaker?tab=x");
	});

	test.describe("瀏覽器語言為英文", () => {
		test.use({ locale: "en-US" });

		test("瀏覽器語言為英文時造訪 / 仍顯示中文且不轉址", async ({ page }) => {
			const response = await page.goto("/");
			expect(response?.status()).toBe(200);
			expect(new URL(page.url()).pathname).toBe("/");
			await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant");
		});
	});

	test("語系路由不寫入 cookie", async ({ request }) => {
		for (const path of ["/", "/en", "/en/matchmaker"]) {
			const response = await request.get(path);
			expect(response.headers()["set-cookie"], `${path} 不應設定 cookie`).toBeUndefined();
		}
	});

	test("API 與靜態檔不經語系路由", async ({ request }) => {
		const api = await request.get("/api/health", { maxRedirects: 0 });
		expect(api.status()).toBe(200);
		const body = await api.json();
		expect(body.service).toBe("hono-pickball");

		const icon = await request.get("/icon.svg", { maxRedirects: 0 });
		expect(icon.status()).toBe(200);
		expect(icon.headers()["content-type"]).toContain("image/svg+xml");
	});
});

test.describe("依語系產生的文件內容", () => {
	test("英文首頁的標題與描述為英文，中文首頁維持原文", async ({ page }) => {
		await page.goto("/");
		await expect(page).toHaveTitle(ZH_META_TITLE);
		await expect(page.locator('meta[name="description"]')).toHaveAttribute(
			"content",
			ZH_META_DESCRIPTION,
		);

		await page.goto("/en");
		await expect(page).toHaveTitle(en.site.metaTitle);
		await expect(page.locator('meta[name="description"]')).toHaveAttribute(
			"content",
			en.site.metaDescription,
		);
		expect(en.site.metaTitle).not.toMatch(CJK_PATTERN);
		expect(en.site.metaDescription).not.toMatch(CJK_PATTERN);
		expect(await page.title()).not.toMatch(CJK_PATTERN);
	});

	test("頁面 HTML 不含其他路由的翻譯文案", async ({ request }) => {
		// 只檢查 health 的文案：layout 的 not-found boundary 會內嵌在每頁的 RSC payload，
		// 404 文案出現在 HTML 是框架行為，並非 messages 被整包序列化
		const forbidden = ["API 連線狀態", "API connection status"];
		for (const path of ["/", "/en"]) {
			const html = await (await request.get(path)).text();
			for (const text of forbidden) {
				expect(html, `${path} 不應含「${text}」`).not.toContain(text);
			}
		}
	});

	test("英文版頁面帶 noindex，中文版公開頁不帶", async ({ page }) => {
		for (const path of ["/en", "/en/quiz", "/en/tour", "/en/scoreboard", "/en/matchmaker"]) {
			// Next 會替 404 回應自動加 noindex，沒有先確認頁面存在就會誤判通過
			const response = await page.goto(path);
			expect(response?.status(), `${path} 狀態碼`).toBe(200);
			await expect(
				page.locator('meta[name="robots"]'),
				`${path} 應帶 noindex`,
			).toHaveAttribute("content", /noindex/);
		}
		for (const path of ["/", "/quiz", "/tour", "/scoreboard", "/matchmaker"]) {
			await page.goto(path);
			await expect(
				page.locator('meta[name="robots"][content*="noindex"]'),
				`${path} 不應帶 noindex`,
			).toHaveCount(0);
		}
	});
});

test.describe("英文語系的站內導覽", () => {
	test("英文語系下 navbar 導覽維持 /en 前綴且 active 判定正確", async ({ page }) => {
		await page.goto("/en");
		// navbar 文案在 L1 仍為中文（翻譯屬後續 change），以 href 定位連結，避免綁定文案語言。
		await page.getByRole("banner").locator('a[href="/en/scoreboard"]').click();
		await expect(page).toHaveURL(/\/en\/scoreboard$/);
		await expect(page.locator("html")).toHaveAttribute("lang", "en");

		await page.goto("/en/matchmaker/players");
		const matchmakerLink = page.getByRole("banner").locator('a[href^="/en/matchmaker"]').first();
		await expect(matchmakerLink).toHaveAttribute("aria-current", "page");
		await expect(matchmakerLink).toHaveAttribute("href", "/en/matchmaker");
	});

	test("英文語系的實力分級表連結帶 /en 前綴", async ({ page }) => {
		await page.goto("/en/matchmaker/players");
		await page.getByRole("button", { name: en.players.page.add, exact: true }).click();
		const dialog = page.getByRole("dialog", { name: en.players.dialog.addTitle });
		await expect(dialog).toBeVisible();

		// levelsHint 是含 <link> 標籤的 rich text，連結文字取標籤內、srOnly 之前的部分
		const levelsLinkText = /<link>(.*?)<srOnly>/.exec(en.players.form.levelsHint)?.[1];
		expect(levelsLinkText, "levelsHint 應含 link 文字").toBeTruthy();
		const levelsLink = dialog.getByRole("link", { name: levelsLinkText as string });
		await expect(levelsLink).toHaveAttribute("href", /^\/en\/?#levels$/);
		await expect(levelsLink).toHaveAttribute("target", "_blank");
	});
});

test.describe("404 頁", () => {
	test("英文未知路徑回 404，SSR HTML 帶 lang en、英文 h1 與英文標題", async ({ request, page }) => {
		for (const path of ["/en/no-such-page", "/en/matchmaker/xyz"]) {
			const response = await request.get(path);
			expect(response.status(), `${path} 狀態碼`).toBe(404);
			const html = await response.text();
			expect(html).toMatch(EN_LANG_PATTERN);
			expect(html).toContain("<title>Page Not Found | Pickleball Guide</title>");
			expect(html).toMatch(/<h1[^>]*>Page not found<\/h1>/);
			expect(html).not.toContain("__next_error__");
			// 只看 main：navbar 也有 /en/matchmaker 連結，整份 HTML 比對守不住 404 頁本身的導回連結
			const mainStart = html.indexOf("<main");
			const mainEnd = html.indexOf("</main>");
			expect(mainStart, `${path} 有 main`).toBeGreaterThanOrEqual(0);
			const mainHtml = html.slice(mainStart, mainEnd);
			expect(mainHtml, `${path} main 內導回對戰分配`).toContain('href="/en/matchmaker"');
			expect(mainHtml, `${path} main 內導回首頁`).toContain('href="/en"');

			// 回應 404 是預期；主內容不得殘留中日韓字元
			await page.goto(path);
			expect(await page.getByRole("main").innerText(), `${path} main 文字`).not.toMatch(CJK_PATTERN);
		}
	});

	test("英文 404 頁的導回連結帶 /en 前綴", async ({ page }) => {
		await page.goto("/en/no-such-page");
		await page.getByRole("main").getByRole("link", { name: "Back to home", exact: true }).click();
		await expect(page).toHaveURL(/\/en$/);
		await expect(page.locator("html")).toHaveAttribute("lang", "en");
	});

	test("直接開啟或站內導覽進入 404 頁時正常渲染且不出現 Slot 錯誤", async ({ page }) => {
		// Slot 錯誤出在 404 文件載入後的 hydration，而且是機率性的，所以每個語系都多次載入同一個 404 網址；
		// 站內導覽到未匹配路徑時 Next 一律整頁載入，因此「站內導覽」實際上也是再多一次文件載入；
		// push 前必須等 history.state.__NA：window.next.router 早在 hydration commit 之前就存在，
		// 太早 push 的狀態更新會被 React 丟棄、網址停在原地；
		// 只斷言 Slot 錯誤：其他 console error（後端未啟動的 503、404 頁本身的 404 回應）是預期的
		const errors: string[] = [];
		page.on("pageerror", (error) => errors.push(error.message));
		page.on("console", (message) => {
			if (message.type() === "error") {
				errors.push(message.text());
			}
		});

		const cases = [
			{ start: "/", target: "/nope", heading: "找不到這個頁面" },
			{ start: "/en", target: "/en/nope", heading: en.notFound.title },
		];
		for (const { start, target, heading } of cases) {
			const headingLocator = page
				.getByRole("main")
				.getByRole("heading", { level: 1, name: heading, exact: true });

			for (let attempt = 1; attempt <= 3; attempt += 1) {
				await page.goto(target);
				expect(new URL(page.url()).pathname, `${target} 第 ${attempt} 次直接開啟的網址`).toBe(target);
				await expect(headingLocator, `${target} 第 ${attempt} 次直接開啟的 h1；errors: ${errors.join(" | ")}`).toBeVisible();
			}

			await page.goto(start);
			await page.waitForFunction(() => {
				const historyState = window.history.state as { __NA?: boolean } | null;
				return historyState?.__NA === true;
			});
			await page.evaluate((href) => {
				const nextWindow = window as unknown as { next: { router: { push(href: string): void } } };
				nextWindow.next.router.push(href);
			}, target);

			await expect
				.poll(() => new URL(page.url()).pathname, `${start} 導覽後網址；errors: ${errors.join(" | ")}`)
				.toBe(target);
			await expect(headingLocator, `${target} 站內導覽後的 h1`).toBeVisible();
		}

		expect(errors.filter((message) => message.includes("Slot failed"))).toEqual([]);
	});

	test("中文未知路徑回 404，SSR HTML 帶 lang zh-Hant、中文 h1 與中文標題", async ({ request }) => {
		for (const path of ["/no-such-page", "/matchmaker/xyz"]) {
			const response = await request.get(path);
			expect(response.status(), `${path} 狀態碼`).toBe(404);
			const html = await response.text();
			expect(html).toMatch(ZH_LANG_PATTERN);
			expect(html).toContain("<title>找不到頁面 | 匹克球指南</title>");
			expect(html).toMatch(/<h1[^>]*>找不到這個頁面<\/h1>/);
			expect(html).not.toContain("__next_error__");
		}
	});

	test("不經語系路由的非法語系網址回 404，SSR HTML 為完整中文 404 頁", async ({ request }) => {
		// 帶副檔名的網址不經中間件，foo.txt 會直接成為 [locale] 參數
		const response = await request.get("/foo.txt");
		expect(response.status()).toBe(404);
		const html = await response.text();
		expect(html).toMatch(ZH_LANG_PATTERN);
		expect(html).toContain("<title>找不到頁面 | 匹克球指南</title>");
		expect(html).toMatch(/<h1[^>]*>找不到這個頁面<\/h1>/);
		expect(html).not.toContain("__next_error__");
	});
});

test.describe("health 頁", () => {
	test("英文 health 頁主內容為英文且不含中日韓字元", async ({ page }) => {
		const response = await page.goto("/en/health");
		expect(response?.status()).toBe(200);
		await expect(page.locator("html")).toHaveAttribute("lang", "en");
		const status = page.getByTestId("health-status");
		await expect(status).toHaveAttribute("data-status", "ok");
		await expect(status).toContainText("API connection status");
		const mainText = await page.getByRole("main").innerText();
		expect(mainText).not.toMatch(CJK_PATTERN);
		// ICU 參數名稱不符時 next-intl 退回顯示 key 路徑（如 health.timestamp），不含中日韓字元，需另外擋
		expect(mainText).not.toMatch(KEY_PATH_FALLBACK_PATTERN);
	});

	test("中文 health 頁的標題與欄位標籤維持原文", async ({ page }) => {
		await page.goto("/health");
		await expect(page.getByTestId("health-status")).toContainText("API 連線狀態");
		await expect(page.getByRole("main")).toContainText("service：");
		expect(await page.getByRole("main").innerText()).not.toMatch(KEY_PATH_FALLBACK_PATTERN);
	});
});
