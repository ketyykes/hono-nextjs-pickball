// 各頁自己的分享預覽圖：哪些頁有、圖上寫什麼。
// 由 scripts/build-share-images.mjs 直接執行，不能使用路徑別名。

/** 工具總覽已有每一頁的名稱與一句說明，圖上沿用。 */
const tool = <Slug extends string, Key extends string>(slug: Slug, key: Key) =>
	({ slug, title: `tools.${key}.name`, subtitle: `tools.${key}.text` }) as const;
const playerType = <Slug extends string, Key extends string>(slug: Slug, key: Key, background: string) =>
	({
		slug: `quiz-type-${slug}`,
		title: `playerTypes.${key}.name`,
		subtitle: `playerTypes.${key}.tagline`,
		// 只看圖也知道是測驗結果
		eyebrow: "typeQuiz.heading",
		// 六型各用一種底色，貼在同一個群組裡才分得出來
		background,
	}) as const;

/**
 * 以頁面 metadata 的 namespace 對應；slug 是檔名，title 與 subtitle 是翻譯檔的 key。
 * 沒有列出的頁面用全站的預覽圖。
 */
export const SHARE_PAGES = {
	tools: { slug: "tools", title: "tools.heading", subtitle: "tools.intro" },
	signupPost: tool("signup-post", "signupPost"),
	matchStage: tool("matchmaker", "matchmaker"),
	rotation: tool("rotation", "rotation"),
	kingCourt: tool("king-of-the-court", "kingCourt"),
	scoreboard: tool("scoreboard", "scoreboard"),
	courtSetup: tool("court-setup", "courtSetup"),
	courtSign: tool("court-sign", "courtSign"),
	bingo: tool("bingo", "bingo"),
	tournament: tool("tournament", "schedules"),
	tournamentDraw: tool("tournament-draw", "teamDraw"),
	teamNames: tool("team-names", "teamNames"),
	award: tool("award", "award"),
	cheatsheet: tool("cheatsheet", "cheatsheet"),
	rulings: tool("rulings", "rulings"),
	ruleChanges: tool("rule-changes", "ruleChanges"),
	glossary: tool("glossary", "glossary"),
	faq: tool("faq", "faq"),
	openPlay: tool("open-play", "openPlay"),
	racketSwitch: tool("from-other-sports", "racketSwitch"),
	paddleSize: tool("paddle-size", "paddleSize"),
	tour: tool("tour", "tour"),
	warmup: tool("warmup", "warmup"),
	drills: tool("drills", "drills"),
	"quiz.scoreCall": tool("quiz-score-call", "scoreCall"),
	quiz: tool("quiz", "quiz"),
	"quiz.daily": tool("quiz-daily", "daily"),
	typeQuiz: tool("quiz-type", "playerType"),
	"playerTypes.slowCooker": playerType("slow-cooker", "slowCooker", "#7c2d12"),
	"playerTypes.blowtorch": playerType("blowtorch", "blowtorch", "#881337"),
	"playerTypes.pizzaTosser": playerType("pizza-tosser", "pizzaTosser", "#1e3a8a"),
	"playerTypes.secretSauce": playerType("secret-sauce", "secretSauce", "#4c1d95"),
	"playerTypes.dishwasher": playerType("dishwasher", "dishwasher", "#134e4a"),
	"playerTypes.headChef": playerType("head-chef", "headChef", "#3f3f46"),
} as const;

/** 清單中一頁的文字來源，值為翻譯檔的 key */
interface SharePageKeys {
	title: string;
	subtitle: string;
	/** 標題上方的小字；沒有就不顯示 */
	eyebrow?: string;
}

/** 圖上實際的文字 */
export interface ShareImageText extends SharePageKeys {
	brand: string;
}

/** public/ 下的路徑，也是網址。 */
export function shareImageFile(slug: string, locale: string): string {
	return `/share/${slug}-${locale}.jpg`;
}

/** 以 `a.b.c` 讀出翻譯；key 不存在時丟出錯誤，避免產生空白的圖。 */
export function readMessage(messages: unknown, key: string): string {
	let value = messages;
	for (const part of key.split(".")) {
		value = typeof value === "object" && value !== null ? (value as Record<string, unknown>)[part] : undefined;
	}
	if (typeof value !== "string") throw new Error(`Missing message: ${key}`);
	return value;
}

export function shareImageText(messages: unknown, page: SharePageKeys): ShareImageText {
	return {
		brand: readMessage(messages, "navbar.brand"),
		title: readMessage(messages, page.title),
		subtitle: readMessage(messages, page.subtitle),
		...(page.eyebrow === undefined ? {} : { eyebrow: readMessage(messages, page.eyebrow) }),
	};
}
