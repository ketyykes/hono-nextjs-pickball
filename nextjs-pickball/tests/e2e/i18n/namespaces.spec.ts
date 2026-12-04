import { test, expect } from "@playwright/test";

import en from "@/messages/en.json";
import zhTW from "@/messages/zh-TW.json";

// client namespace 的裁切：首頁的 HTML 不應帶登入頁與同步提示的文案。
// 一律用 request.get() 取回原始 HTML；/en/login 的檢查確認登入頁範圍確實送出，避免上面的否定檢查空轉。

test.describe("client namespace 範圍", () => {
	test("首頁 HTML 不含登入頁與同步提示的翻譯文案，登入頁含登入文案", async ({ request }) => {
		const absentTexts = [
			zhTW.login.googleSignIn,
			en.login.googleSignIn,
			zhTW.sync.loading,
			en.sync.loading,
		];

		for (const path of ["/", "/en"]) {
			const response = await request.get(path);
			expect(response.status(), `${path} 應回應 200`).toBe(200);
			const html = await response.text();
			for (const text of absentTexts) {
				expect(html, `${path} 的 HTML 不應含「${text}」`).not.toContain(text);
			}
		}

		const login = await request.get("/en/login");
		expect(login.status()).toBe(200);
		expect(await login.text()).toContain(en.login.googleSignIn);
	});
});
