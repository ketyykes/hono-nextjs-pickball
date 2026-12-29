import { describe, it, expect } from "vitest";

import sitemap from "./sitemap";

// 期望網址寫死完整字串：以 SITE_ORIGIN 或 absoluteUrlFor 組合的話，來源寫錯時測試也會跟著錯
const EXPECTED_URLS = [
	"https://nextjs-pickball.wedsatcoming.workers.dev/",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en",
	"https://nextjs-pickball.wedsatcoming.workers.dev/tour",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/tour",
	"https://nextjs-pickball.wedsatcoming.workers.dev/scoreboard",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/scoreboard",
	"https://nextjs-pickball.wedsatcoming.workers.dev/quiz",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz",
	"https://nextjs-pickball.wedsatcoming.workers.dev/quiz/daily",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/daily",
	"https://nextjs-pickball.wedsatcoming.workers.dev/quiz/type",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/type",
	"https://nextjs-pickball.wedsatcoming.workers.dev/quiz/type/slow-cooker",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/type/slow-cooker",
	"https://nextjs-pickball.wedsatcoming.workers.dev/quiz/type/blowtorch",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/type/blowtorch",
	"https://nextjs-pickball.wedsatcoming.workers.dev/quiz/type/pizza-tosser",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/type/pizza-tosser",
	"https://nextjs-pickball.wedsatcoming.workers.dev/quiz/type/secret-sauce",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/type/secret-sauce",
	"https://nextjs-pickball.wedsatcoming.workers.dev/quiz/type/dishwasher",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/type/dishwasher",
	"https://nextjs-pickball.wedsatcoming.workers.dev/quiz/type/head-chef",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/type/head-chef",
	"https://nextjs-pickball.wedsatcoming.workers.dev/quiz/score-call",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/score-call",
	"https://nextjs-pickball.wedsatcoming.workers.dev/cheatsheet",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/cheatsheet",
	"https://nextjs-pickball.wedsatcoming.workers.dev/rulings",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/rulings",
	"https://nextjs-pickball.wedsatcoming.workers.dev/rule-changes",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/rule-changes",
	"https://nextjs-pickball.wedsatcoming.workers.dev/drills",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/drills",
	"https://nextjs-pickball.wedsatcoming.workers.dev/warmup",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/warmup",
	"https://nextjs-pickball.wedsatcoming.workers.dev/bingo",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/bingo",
	"https://nextjs-pickball.wedsatcoming.workers.dev/open-play",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/open-play",
	"https://nextjs-pickball.wedsatcoming.workers.dev/faq",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/faq",
	"https://nextjs-pickball.wedsatcoming.workers.dev/from-other-sports",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/from-other-sports",
	"https://nextjs-pickball.wedsatcoming.workers.dev/court-setup",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/court-setup",
	"https://nextjs-pickball.wedsatcoming.workers.dev/court-sign",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/court-sign",
	"https://nextjs-pickball.wedsatcoming.workers.dev/glossary",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/glossary",
	"https://nextjs-pickball.wedsatcoming.workers.dev/paddle-size",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/paddle-size",
	"https://nextjs-pickball.wedsatcoming.workers.dev/tools",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/tools",
	"https://nextjs-pickball.wedsatcoming.workers.dev/rotation",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/rotation",
	"https://nextjs-pickball.wedsatcoming.workers.dev/king-of-the-court",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/king-of-the-court",
	"https://nextjs-pickball.wedsatcoming.workers.dev/tournament",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/tournament",
	"https://nextjs-pickball.wedsatcoming.workers.dev/tournament/draw",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/tournament/draw",
	"https://nextjs-pickball.wedsatcoming.workers.dev/team-names",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/team-names",
	"https://nextjs-pickball.wedsatcoming.workers.dev/award",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/award",
	"https://nextjs-pickball.wedsatcoming.workers.dev/signup-post",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/signup-post",
	"https://nextjs-pickball.wedsatcoming.workers.dev/matchmaker",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/matchmaker",
	"https://nextjs-pickball.wedsatcoming.workers.dev/matchmaker/players",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/matchmaker/players",
	"https://nextjs-pickball.wedsatcoming.workers.dev/matchmaker/history",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/matchmaker/history",
	"https://nextjs-pickball.wedsatcoming.workers.dev/matchmaker/stats",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/matchmaker/stats",
	"https://nextjs-pickball.wedsatcoming.workers.dev/matchmaker/data",
	"https://nextjs-pickball.wedsatcoming.workers.dev/en/matchmaker/data",
];

describe("網站地圖", () => {
	it("網站地圖恰為兩語系的公開頁", () => {
		const entries = sitemap();
		const urls = entries.map((entry) => entry.url);

		expect([...urls].sort()).toEqual([...EXPECTED_URLS].sort());
		expect(new Set(urls).size).toBe(78);
		for (const entry of entries) {
			expect(Object.keys(entry), entry.url).toEqual(["url"]);
		}
	});

	// 只檢查排除規則，公開頁清單日後增加時仍成立
	it("網站地圖不列出不索引的頁面與內部語系路徑", () => {
		for (const { url } of sitemap()) {
			expect(new URL(url).pathname, url).not.toMatch(/\/(login|health|live)$/);
			expect(url).not.toContain("/zh-TW");
		}
	});
});
