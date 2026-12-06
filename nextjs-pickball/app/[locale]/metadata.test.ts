import { describe, it, expect } from "vitest";
import type { Metadata } from "next";

import { CJK_PATTERN } from "@/tests/cjk";
import type { Locale } from "@/i18n/routing";

import { generateMetadata as generateLoginMetadata } from "./login/page";
import { generateMetadata as generateScoreboardMetadata } from "./scoreboard/page";
import { generateMetadata as generateTourMetadata } from "./tour/page";
import { generateMetadata as generateQuizMetadata } from "./quiz/page";
import { generateMetadata as generateHealthMetadata } from "./health/page";
import { generateMetadata as generateNotFoundMetadata } from "./not-found";
import { generateMetadata as generateMatchmakerMetadata } from "./matchmaker/layout";
import { generateMetadata as generateMatchmakerPlayersMetadata } from "./matchmaker/players/layout";
import { generateMetadata as generateMatchmakerHistoryMetadata } from "./matchmaker/history/page";
import { generateMetadata as generateMatchmakerStatsMetadata } from "./matchmaker/stats/layout";
import { generateMetadata as generateMatchmakerDataMetadata } from "./matchmaker/data/page";

type GenerateMetadata = (props: { params: Promise<{ locale: Locale }> }) => Promise<Metadata>;

interface PageCase {
	name: string;
	generate: GenerateMetadata;
	zhTitle: string;
	zhDescription: string | undefined;
	enTitle: string;
}

// 中文期望值寫死為變更前的字面值，英文標題為 spec 列出的值
const PAGE_CASES: readonly PageCase[] = [
	{
		name: "login",
		generate: generateLoginMetadata,
		zhTitle: "登入 | 匹克球指南",
		zhDescription: undefined,
		enTitle: "Sign In | Pickleball Guide",
	},
	{
		name: "scoreboard",
		generate: generateScoreboardMetadata,
		zhTitle: "計分板 | 匹克球指南",
		zhDescription: "支援單打與雙打的匹克球 Traditional 計分器",
		enTitle: "Scoreboard | Pickleball Guide",
	},
	{
		name: "tour",
		generate: generateTourMetadata,
		zhTitle: "匹克球新手完全入門 · 互動體驗 | 匹克球指南",
		zhDescription: "用捲動的方式快速看完匹克球規則與器材重點，6 個互動場景帶你 5 分鐘上手",
		enTitle: "Pickleball for Beginners · Interactive Tour | Pickleball Guide",
	},
	{
		name: "quiz",
		generate: generateQuizMetadata,
		zhTitle: "規則隨堂測驗 | 匹克球指南",
		zhDescription: "從 25 道題庫中隨機抽 10 題，測驗你對匹克球規則的掌握程度",
		enTitle: "Rules Quiz | Pickleball Guide",
	},
	{
		name: "health",
		generate: generateHealthMetadata,
		zhTitle: "API 連線狀態 | 匹克球指南",
		zhDescription: undefined,
		enTitle: "API Connection Status | Pickleball Guide",
	},
	{
		name: "not-found",
		generate: generateNotFoundMetadata,
		zhTitle: "找不到頁面 | 匹克球指南",
		zhDescription: undefined,
		enTitle: "Page Not Found | Pickleball Guide",
	},
];

interface MatchmakerPageCase {
	name: string;
	generate: GenerateMetadata;
	zhTitle: string;
	enTitle: string;
}

// 對戰分配五頁的標題為新定稿值，中英文皆寫死
const MATCHMAKER_PAGE_CASES: readonly MatchmakerPageCase[] = [
	{
		name: "matchmaker",
		generate: generateMatchmakerMetadata,
		zhTitle: "對戰分配 | 匹克球指南",
		enTitle: "Matchmaker | Pickleball Guide",
	},
	{
		name: "matchmaker/players",
		generate: generateMatchmakerPlayersMetadata,
		zhTitle: "參賽者名單 | 匹克球指南",
		enTitle: "Player Roster | Pickleball Guide",
	},
	{
		name: "matchmaker/history",
		generate: generateMatchmakerHistoryMetadata,
		zhTitle: "對戰歷史 | 匹克球指南",
		enTitle: "Match History | Pickleball Guide",
	},
	{
		name: "matchmaker/stats",
		generate: generateMatchmakerStatsMetadata,
		zhTitle: "球員統計 | 匹克球指南",
		enTitle: "Player Stats | Pickleball Guide",
	},
	{
		name: "matchmaker/data",
		generate: generateMatchmakerDataMetadata,
		zhTitle: "資料匯入匯出 | 匹克球指南",
		enTitle: "Data Import & Export | Pickleball Guide",
	},
];

function paramsFor(locale: Locale) {
	return { params: Promise.resolve({ locale }) };
}

describe("各頁 generateMetadata", () => {
	it("各頁 generateMetadata 在中文語系回傳原有的標題與描述", async () => {
		for (const pageCase of PAGE_CASES) {
			const metadata = await pageCase.generate(paramsFor("zh-TW"));
			expect(metadata.title, pageCase.name).toBe(pageCase.zhTitle);
			expect(metadata.description, pageCase.name).toBe(pageCase.zhDescription);
		}
	});

	it("各頁 generateMetadata 在英文語系回傳英文標題與描述", async () => {
		for (const pageCase of PAGE_CASES) {
			const metadata = await pageCase.generate(paramsFor("en"));
			expect(metadata.title, pageCase.name).toBe(pageCase.enTitle);
			expect(String(metadata.title), pageCase.name).not.toMatch(CJK_PATTERN);
			if (pageCase.zhDescription === undefined) {
				expect("description" in metadata, pageCase.name).toBe(false);
			} else {
				expect(typeof metadata.description, pageCase.name).toBe("string");
				expect(String(metadata.description), pageCase.name).not.toMatch(CJK_PATTERN);
			}
		}
	});

	// 公開內容頁不得回傳 robots key：兩個語系的公開頁都要可被索引（noindex 只給 login、health）；openGraph 只能由 layout 給。此條守的是邊界，屬 guard 性質。
	it("公開內容頁的 generateMetadata 不設定 robots", async () => {
		const publicPages = PAGE_CASES.filter((pageCase) =>
			["scoreboard", "tour", "quiz"].includes(pageCase.name),
		);
		const noindexPages = PAGE_CASES.filter((pageCase) =>
			["login", "health"].includes(pageCase.name),
		);

		expect(publicPages).toHaveLength(3);
		expect(noindexPages).toHaveLength(2);

		for (const locale of ["zh-TW", "en"] as const) {
			for (const pageCase of publicPages) {
				const metadata = await pageCase.generate(paramsFor(locale));
				expect("robots" in metadata, `${pageCase.name} ${locale}`).toBe(false);
			}
			for (const pageCase of noindexPages) {
				const metadata = await pageCase.generate(paramsFor(locale));
				expect(metadata.robots, `${pageCase.name} ${locale}`).toMatchObject({ index: false });
			}
		}
	});

	it("對戰分配五頁的 generateMetadata 依語系回傳頁面標題", async () => {
		for (const pageCase of MATCHMAKER_PAGE_CASES) {
			const zhMetadata = await pageCase.generate(paramsFor("zh-TW"));
			expect(zhMetadata.title, pageCase.name).toBe(pageCase.zhTitle);
			expect(Object.keys(zhMetadata), pageCase.name).toEqual(["title"]);

			const enMetadata = await pageCase.generate(paramsFor("en"));
			expect(enMetadata.title, pageCase.name).toBe(pageCase.enTitle);
			expect(String(enMetadata.title), pageCase.name).not.toMatch(CJK_PATTERN);
			expect(Object.keys(enMetadata), pageCase.name).toEqual(["title"]);
		}
	});
});
