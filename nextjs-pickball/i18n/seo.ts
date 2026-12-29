import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { SITE_ORIGIN } from "@/lib/site-origin";

/** 公開頁的唯一清單（不含語系前綴）。網站地圖與主要網址都由此產生；新增公開頁時加在這裡。 */
export const PUBLIC_PATHS = [
	"/",
	"/tools",
	"/tour",
	"/scoreboard",
	"/quiz",
	"/quiz/daily",
	"/quiz/type",
	"/quiz/type/slow-cooker",
	"/quiz/type/blowtorch",
	"/quiz/type/pizza-tosser",
	"/quiz/type/secret-sauce",
	"/quiz/type/dishwasher",
	"/quiz/type/head-chef",
	"/quiz/score-call",
	"/cheatsheet",
	"/rulings",
	"/rule-changes",
	"/drills",
	"/warmup",
	"/bingo",
	"/open-play",
	"/faq",
	"/from-other-sports",
	"/court-setup",
	"/court-sign",
	"/glossary",
	"/paddle-size",
	"/rotation",
	"/king-of-the-court",
	"/tournament",
	"/tournament/draw",
	"/team-names",
	"/award",
	"/signup-post",
	"/matchmaker",
	"/matchmaker/players",
	"/matchmaker/history",
	"/matchmaker/stats",
	"/matchmaker/data",
] as const;

export type PublicPath = (typeof PUBLIC_PATHS)[number];

export interface OpenGraphText {
	siteName: string;
	imageAlt: string;
}

export interface ShareImage {
	url: string;
	width: number;
	height: number;
	alt: string;
	type: "image/png" | "image/jpeg";
}

export interface LocaleOpenGraph {
	type: "website";
	siteName: string;
	locale: string;
	alternateLocale: string[];
	images: ShareImage[];
}

// Open Graph 的語系值格式為 language_TERRITORY，與網址用的 zh-TW 不同
const OPEN_GRAPH_LOCALES: Record<Locale, string> = {
	"zh-TW": "zh_TW",
	en: "en_US",
};

/** 圖片的網址與格式；省略時用全站的預覽圖。 */
type ShareImageSource = Pick<ShareImage, "url" | "type">;

/** 各語系共用的 Open Graph：網站名稱、語系與分享預覽圖。標題與描述由 Next 取各頁自己的值。 */
export function openGraphFor(
	locale: Locale,
	text: OpenGraphText,
	image: ShareImageSource = { url: `/share-preview-${locale}.png`, type: "image/png" },
): LocaleOpenGraph {
	const alternateLocale = Object.entries(OPEN_GRAPH_LOCALES)
		.filter(([key]) => key !== locale)
		.map(([, value]) => value);
	return {
		type: "website",
		siteName: text.siteName,
		locale: OPEN_GRAPH_LOCALES[locale],
		alternateLocale,
		images: [
			{ ...image, width: 1200, height: 630, alt: text.imageAlt },
		],
	};
}

/** 公開頁在正式站的絕對網址；英文帶 /en，中文不帶前綴。 */
export function absoluteUrlFor(locale: Locale, path: PublicPath): string {
	return new URL(getPathname({ locale, href: path }), SITE_ORIGIN).href;
}

/** 公開頁的主要網址。固定由路徑產生，不含查詢字串，/scoreboard?match= 因此指回 /scoreboard。 */
export function canonicalFor(locale: Locale, path: PublicPath): { canonical: string } {
	return { canonical: absoluteUrlFor(locale, path) };
}
