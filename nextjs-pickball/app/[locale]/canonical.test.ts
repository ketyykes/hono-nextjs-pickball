import { readdirSync } from "node:fs";
import { join, sep } from "node:path";
import type { Metadata } from "next";
import { describe, it, expect, vi } from "vitest";

import type { Locale } from "@/i18n/routing";
import { PUBLIC_PATHS, type PublicPath } from "@/i18n/seo";

// 隔離字型與 CSS，只測 generateMetadata
vi.mock("../site-document", () => ({
	SiteDocument: () => null,
}));

import { generateMetadata as generateLayoutMetadata } from "./layout";
import { generateMetadata as generateHomeMetadata } from "./page";
import { generateMetadata as generateTourMetadata } from "./tour/page";
import { generateMetadata as generateScoreboardMetadata } from "./scoreboard/page";
import { generateMetadata as generateQuizMetadata } from "./quiz/page";
import { generateMetadata as generateDailyQuizMetadata } from "./quiz/daily/page";
import { generateMetadata as generatePlayerTypeQuizMetadata } from "./quiz/type/page";
import { generateMetadata as generatePlayerTypeMetadata, generateStaticParams as playerTypeParams } from "./quiz/type/[slug]/page";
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
import { generateMetadata as generateMatchmakerMetadata } from "./matchmaker/layout";
import { generateMetadata as generateMatchmakerPlayersMetadata } from "./matchmaker/players/layout";
import { generateMetadata as generateMatchmakerHistoryMetadata } from "./matchmaker/history/page";
import { generateMetadata as generateMatchmakerStatsMetadata } from "./matchmaker/stats/layout";
import { generateMetadata as generateMatchmakerDataMetadata } from "./matchmaker/data/page";
import { generateMetadata as generateLoginMetadata } from "./login/page";
import { generateMetadata as generateHealthMetadata } from "./health/page";
import { generateMetadata as generateLiveBoardMetadata } from "./live/page";
import { generateMetadata as generateNotFoundMetadata } from "./not-found";

type GenerateMetadata = (props: { params: Promise<{ locale: Locale }> }) => Promise<Metadata>;

/** 結果頁的路由參數多一個 slug，包成與其他頁相同的簽名 */
function playerTypeMetadata(slug: string): GenerateMetadata {
	return async ({ params }) => generatePlayerTypeMetadata({ params: Promise.resolve({ ...(await params), slug }) });
}

interface PublicCase {
	generate: GenerateMetadata;
	zh: string;
	en: string;
}

// 期望網址寫死完整字串：以 SITE_ORIGIN 或 canonicalFor 組合的話，來源寫錯時測試也會跟著錯
const PUBLIC_CASES: Record<PublicPath, PublicCase> = {
	"/": {
		generate: generateHomeMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en",
	},
	"/tour": {
		generate: generateTourMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/tour",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/tour",
	},
	"/scoreboard": {
		generate: generateScoreboardMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/scoreboard",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/scoreboard",
	},
	"/quiz": {
		generate: generateQuizMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/quiz",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz",
	},
	"/quiz/daily": {
		generate: generateDailyQuizMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/quiz/daily",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/daily",
	},
	"/quiz/type": {
		generate: generatePlayerTypeQuizMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/quiz/type",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/type",
	},
	"/quiz/type/slow-cooker": {
		generate: playerTypeMetadata("slow-cooker"),
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/quiz/type/slow-cooker",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/type/slow-cooker",
	},
	"/quiz/type/blowtorch": {
		generate: playerTypeMetadata("blowtorch"),
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/quiz/type/blowtorch",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/type/blowtorch",
	},
	"/quiz/type/pizza-tosser": {
		generate: playerTypeMetadata("pizza-tosser"),
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/quiz/type/pizza-tosser",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/type/pizza-tosser",
	},
	"/quiz/type/secret-sauce": {
		generate: playerTypeMetadata("secret-sauce"),
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/quiz/type/secret-sauce",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/type/secret-sauce",
	},
	"/quiz/type/dishwasher": {
		generate: playerTypeMetadata("dishwasher"),
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/quiz/type/dishwasher",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/type/dishwasher",
	},
	"/quiz/type/head-chef": {
		generate: playerTypeMetadata("head-chef"),
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/quiz/type/head-chef",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/type/head-chef",
	},
	"/quiz/score-call": {
		generate: generateScoreCallMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/quiz/score-call",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/quiz/score-call",
	},
	"/cheatsheet": {
		generate: generateCheatsheetMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/cheatsheet",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/cheatsheet",
	},
	"/rulings": {
		generate: generateRulingsMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/rulings",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/rulings",
	},
	"/rule-changes": {
		generate: generateRuleChangesMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/rule-changes",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/rule-changes",
	},
	"/drills": {
		generate: generateDrillsMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/drills",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/drills",
	},
	"/warmup": {
		generate: generateWarmupMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/warmup",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/warmup",
	},
	"/bingo": {
		generate: generateBingoMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/bingo",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/bingo",
	},
	"/open-play": {
		generate: generateOpenPlayMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/open-play",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/open-play",
	},
	"/faq": {
		generate: generateFaqMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/faq",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/faq",
	},
	"/from-other-sports": {
		generate: generateFromOtherSportsMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/from-other-sports",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/from-other-sports",
	},
	"/court-setup": {
		generate: generateCourtSetupMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/court-setup",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/court-setup",
	},
	"/court-sign": {
		generate: generateCourtSignMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/court-sign",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/court-sign",
	},
	"/glossary": {
		generate: generateGlossaryMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/glossary",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/glossary",
	},
	"/paddle-size": {
		generate: generatePaddleSizeMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/paddle-size",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/paddle-size",
	},
	"/tools": {
		generate: generateToolsMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/tools",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/tools",
	},
	"/rotation": {
		generate: generateRotationMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/rotation",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/rotation",
	},
	"/king-of-the-court": {
		generate: generateKingOfTheCourtMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/king-of-the-court",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/king-of-the-court",
	},
	"/tournament/draw": {
		generate: generateTournamentDrawMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/tournament/draw",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/tournament/draw",
	},
	"/team-names": {
		generate: generateTeamNamesMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/team-names",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/team-names",
	},
	"/award": {
		generate: generateAwardMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/award",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/award",
	},
	"/tournament": {
		generate: generateTournamentMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/tournament",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/tournament",
	},
	"/signup-post": {
		generate: generateSignupPostMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/signup-post",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/signup-post",
	},
	"/matchmaker": {
		generate: generateMatchmakerMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/matchmaker",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/matchmaker",
	},
	"/matchmaker/players": {
		generate: generateMatchmakerPlayersMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/matchmaker/players",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/matchmaker/players",
	},
	"/matchmaker/history": {
		generate: generateMatchmakerHistoryMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/matchmaker/history",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/matchmaker/history",
	},
	"/matchmaker/stats": {
		generate: generateMatchmakerStatsMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/matchmaker/stats",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/matchmaker/stats",
	},
	"/matchmaker/data": {
		generate: generateMatchmakerDataMetadata,
		zh: "https://nextjs-pickball.wedsatcoming.workers.dev/matchmaker/data",
		en: "https://nextjs-pickball.wedsatcoming.workers.dev/en/matchmaker/data",
	},
};

// 不索引的頁面；新增頁面時要歸入這裡或 PUBLIC_CASES
const NOINDEX_CASES: Record<string, GenerateMetadata> = {
	"/health": generateHealthMetadata,
	"/live": generateLiveBoardMetadata,
	"/login": generateLoginMetadata,
};

const WITHOUT_CANONICAL: ReadonlyArray<readonly [string, GenerateMetadata]> = [
	["layout", generateLayoutMetadata],
	["not-found", generateNotFoundMetadata],
	...Object.entries(NOINDEX_CASES),
];

function paramsFor(locale: Locale) {
	return { params: Promise.resolve({ locale }) };
}

describe("主要網址", () => {
	it("公開頁的主要網址指向同語系的正式網址", async () => {
		expect(Object.keys(PUBLIC_CASES).sort()).toEqual([...PUBLIC_PATHS].sort());

		for (const [path, { generate, zh, en }] of Object.entries(PUBLIC_CASES)) {
			const zhMetadata = await generate(paramsFor("zh-TW"));
			expect(zhMetadata.alternates, `${path} zh-TW`).toEqual({ canonical: zh });

			const enMetadata = await generate(paramsFor("en"));
			expect(enMetadata.alternates, `${path} en`).toEqual({ canonical: en });
		}
	});

	// layout 一設主要網址，沒有自行宣告的頁面就會繼承到錯誤的網址
	it("不公開的頁面、找不到頁面與 layout 不宣告主要網址", async () => {
		for (const [name, generate] of WITHOUT_CANONICAL) {
			for (const locale of ["zh-TW", "en"] as const) {
				const metadata = await generate(paramsFor(locale));
				expect("alternates" in metadata, `${name} ${locale}`).toBe(false);
			}
			// /matchmaker 的主要網址宣告在區段 layout，底下的頁面不寫也會繼承
			expect(name.startsWith("/matchmaker/"), `${name} 會繼承 /matchmaker 的主要網址`).toBe(false);
		}
	});

	it("不索引的頁面都設定 noindex", async () => {
		for (const [path, generate] of Object.entries(NOINDEX_CASES)) {
			for (const locale of ["zh-TW", "en"] as const) {
				const metadata = await generate(paramsFor(locale));
				expect(metadata.robots, `${path} ${locale}`).toMatchObject({ index: false });
			}
		}
	});

	it("每個頁面檔都列為公開頁或不索引的頁面", () => {
		const routes = readdirSync(join(process.cwd(), "app/[locale]"), { recursive: true })
			// Windows 以 \ 分隔，統一成 / 才能轉成路由
			.map((file) => String(file).split(sep).join("/"))
			.filter((file) => file === "page.tsx" || file.endsWith("/page.tsx"))
			.map((file) => `/${file.slice(0, -"page.tsx".length)}`)
			.map((route) => (route === "/" ? route : route.slice(0, -1)))
			// 動態路由以頁面自己宣告的代號展開
			.flatMap((route) =>
				route === "/quiz/type/[slug]" ? playerTypeParams().map(({ slug }) => `/quiz/type/${slug}`) : [route],
			);

		expect(routes.sort()).toEqual([...PUBLIC_PATHS, ...Object.keys(NOINDEX_CASES)].sort());
	});
});
