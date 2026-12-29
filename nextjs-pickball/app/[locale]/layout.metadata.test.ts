import type { Metadata } from "next";
import { describe, it, expect, vi } from "vitest";

import { openGraphFor } from "@/i18n/seo";
import type { Locale } from "@/i18n/routing";
import { SITE_ORIGIN } from "@/lib/site-origin";
import messagesZh from "@/messages/zh-TW.json";
import messagesEn from "@/messages/en.json";

// 隔離字型與 CSS，只測 generateMetadata
vi.mock("../site-document", () => ({
	SiteDocument: () => null,
}));

import { generateMetadata } from "./layout";
import { generateMetadata as generateHomeMetadata } from "./page";
import { generateMetadata as generateLoginMetadata } from "./login/page";
import { generateMetadata as generateScoreboardMetadata } from "./scoreboard/page";
import { generateMetadata as generateTourMetadata } from "./tour/page";
import { generateMetadata as generateQuizMetadata } from "./quiz/page";
import { generateMetadata as generateDailyQuizMetadata } from "./quiz/daily/page";
import { generateMetadata as generatePlayerTypeQuizMetadata } from "./quiz/type/page";
import { generateMetadata as generatePlayerTypeMetadata } from "./quiz/type/[slug]/page";
import { generateMetadata as generateCheatsheetMetadata } from "./cheatsheet/page";
import { generateMetadata as generateRotationMetadata } from "./rotation/page";
import { generateMetadata as generateKingOfTheCourtMetadata } from "./king-of-the-court/page";
import { generateMetadata as generateDrillsMetadata } from "./drills/page";
import { generateMetadata as generateWarmupMetadata } from "./warmup/page";
import { generateMetadata as generateBingoMetadata } from "./bingo/page";
import { generateMetadata as generateOpenPlayMetadata } from "./open-play/page";
import { generateMetadata as generateFaqMetadata } from "./faq/page";
import { generateMetadata as generateFromOtherSportsMetadata } from "./from-other-sports/page";
import { generateMetadata as generateCourtSetupMetadata } from "./court-setup/page";
import { generateMetadata as generateCourtSignMetadata } from "./court-sign/page";
import { generateMetadata as generateGlossaryMetadata } from "./glossary/page";
import { generateMetadata as generatePaddleSizeMetadata } from "./paddle-size/page";
import { generateMetadata as generateToolsMetadata } from "./tools/page";
import { generateMetadata as generateRulingsMetadata } from "./rulings/page";
import { generateMetadata as generateRuleChangesMetadata } from "./rule-changes/page";
import { generateMetadata as generateTournamentDrawMetadata } from "./tournament/draw/page";
import { generateMetadata as generateTeamNamesMetadata } from "./team-names/page";
import { generateMetadata as generateAwardMetadata } from "./award/page";
import { generateMetadata as generateTournamentMetadata } from "./tournament/page";
import { generateMetadata as generateSignupPostMetadata } from "./signup-post/page";
import { generateMetadata as generateScoreCallMetadata } from "./quiz/score-call/page";
import { generateMetadata as generateHealthMetadata } from "./health/page";
import { generateMetadata as generateNotFoundMetadata } from "./not-found";
import { generateMetadata as generateMatchmakerMetadata } from "./matchmaker/layout";
import { generateMetadata as generateMatchmakerPlayersMetadata } from "./matchmaker/players/layout";
import { generateMetadata as generateMatchmakerHistoryMetadata } from "./matchmaker/history/page";
import { generateMetadata as generateMatchmakerStatsMetadata } from "./matchmaker/stats/layout";
import { generateMetadata as generateMatchmakerDataMetadata } from "./matchmaker/data/page";
import { generateMetadata as generateLiveBoardMetadata } from "./live/page";

type PageGenerateMetadata = (props: { params: Promise<{ locale: Locale }> }) => Promise<Metadata>;

const PAGE_GENERATORS: ReadonlyArray<readonly [string, PageGenerateMetadata]> = [
	["home", generateHomeMetadata],
	["login", generateLoginMetadata],
	["scoreboard", generateScoreboardMetadata],
	["tour", generateTourMetadata],
	["quiz", generateQuizMetadata],
	["quiz/daily", generateDailyQuizMetadata],
	["quiz/type", generatePlayerTypeQuizMetadata],
	[
		"quiz/type/[slug]",
		async ({ params }) =>
			generatePlayerTypeMetadata({ params: Promise.resolve({ ...(await params), slug: "slow-cooker" }) }),
	],
	["quiz/score-call", generateScoreCallMetadata],
	["cheatsheet", generateCheatsheetMetadata],
	["rulings", generateRulingsMetadata],
	["ruleChanges", generateRuleChangesMetadata],
	["drills", generateDrillsMetadata],
	["warmup", generateWarmupMetadata],
	["bingo", generateBingoMetadata],
	["openPlay", generateOpenPlayMetadata],
	["faq", generateFaqMetadata],
	["racketSwitch", generateFromOtherSportsMetadata],
	["courtSetup", generateCourtSetupMetadata],
	["courtSign", generateCourtSignMetadata],
	["glossary", generateGlossaryMetadata],
	["paddleSize", generatePaddleSizeMetadata],
	["tools", generateToolsMetadata],
	["rotation", generateRotationMetadata],
	["kingCourt", generateKingOfTheCourtMetadata],
	["tournament", generateTournamentMetadata],
	["tournamentDraw", generateTournamentDrawMetadata],
	["teamNames", generateTeamNamesMetadata],
	["award", generateAwardMetadata],
	["signupPost", generateSignupPostMetadata],
	["health", generateHealthMetadata],
	["not-found", generateNotFoundMetadata],
	["matchmaker", generateMatchmakerMetadata],
	["matchmaker/players", generateMatchmakerPlayersMetadata],
	["matchmaker/history", generateMatchmakerHistoryMetadata],
	["matchmaker/stats", generateMatchmakerStatsMetadata],
	["matchmaker/data", generateMatchmakerDataMetadata],
	["live", generateLiveBoardMetadata],
];

function paramsFor(locale: Locale) {
	return { params: Promise.resolve({ locale }) };
}

describe("全站預設 metadata", () => {
	it("全站預設 metadata 兩個語系皆不設定 robots 並依語系輸出 Open Graph 語系", async () => {
		const expectedSite = {
			"zh-TW": messagesZh.site,
			en: messagesEn.site,
		} as const;
		const expectedSiteName = {
			"zh-TW": messagesZh.navbar.brand,
			en: messagesEn.navbar.brand,
		} as const;
		for (const locale of ["zh-TW", "en"] as const) {
			const metadata = await generateMetadata(paramsFor(locale));
			expect("robots" in metadata, locale).toBe(false);
			expect(metadata.openGraph, locale).toEqual(
				openGraphFor(locale, {
					siteName: expectedSiteName[locale],
					imageAlt: expectedSite[locale].shareImageAlt,
				}),
			);
			expect(metadata.title, locale).toBe(expectedSite[locale].metaTitle);
			expect(metadata.description, locale).toBe(expectedSite[locale].metaDescription);
			expect(metadata.icons, locale).toMatchObject({ icon: "/icon.svg" });
		}
	});

	it("全站預設 metadata 提供主畫面圖示與名稱", async () => {
		for (const [locale, name] of [
			["zh-TW", messagesZh.site.homeScreenName],
			["en", messagesEn.site.homeScreenName],
		] as const) {
			const metadata = await generateMetadata(paramsFor(locale));
			expect(metadata.icons, locale).toEqual({ icon: "/icon.svg", apple: "/apple-touch-icon.png" });
			// Android 取 application-name，iPhone 取 appleWebApp.title
			expect(metadata.applicationName, locale).toBe(name);
			// 省略 capable 時 Next 預設為 true，會要求以網頁 App 開啟
			expect(metadata.appleWebApp, locale).toEqual({ title: name, capable: false });
		}
	});

	it("全站預設 metadata 以正式站網址為基準網址", async () => {
		for (const locale of ["zh-TW", "en"] as const) {
			const metadata = await generateMetadata(paramsFor(locale));
			expect(metadata.metadataBase?.toString(), locale).toBe(`${SITE_ORIGIN}/`);
		}
	});

	// Next 的 metadata 淺層合併：頁面一回傳 openGraph 就會整個取代 layout 的，
	// 所以要換預覽圖的頁面必須把 og:locale、網站名稱等欄位一起帶上
	it("各頁的 openGraph 只有預覽圖與 layout 不同", async () => {
		const pagesWithoutImage = new Set<string>();
		for (const locale of ["zh-TW", "en"] as const) {
			const { openGraph: siteOpenGraph } = await generateMetadata(paramsFor(locale));
			for (const [name, generate] of PAGE_GENERATORS) {
				const { openGraph } = await generate(paramsFor(locale));
				if (openGraph === undefined || openGraph === null) {
					pagesWithoutImage.add(name);
					continue;
				}
				const { images, ...rest } = openGraph;
				const { images: siteImages, ...siteRest } = siteOpenGraph!;
				expect(rest, `${name} ${locale}`).toEqual(siteRest);
				expect(images, `${name} ${locale}`).not.toEqual(siteImages);
			}
		}
		// 首頁用全站的圖；對戰分配的子頁沿用對戰分配的圖；其餘不開放索引
		expect([...pagesWithoutImage].sort()).toEqual(
			["home", "login", "health", "not-found", "matchmaker/players", "matchmaker/history", "matchmaker/stats", "matchmaker/data", "live"].sort(),
		);
	});
});
