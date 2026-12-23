import { describe, it, expect } from "vitest";

import robots from "./robots";

describe("robots", () => {
	// 加上 Disallow 會讓爬蟲讀不到登入、健康檢查與看板頁的 noindex
	it("允許所有爬蟲抓取並指向網站地圖", () => {
		expect(robots()).toEqual({
			rules: { userAgent: "*", allow: "/" },
			sitemap: "https://nextjs-pickball.wedsatcoming.workers.dev/sitemap.xml",
		});
	});
});
