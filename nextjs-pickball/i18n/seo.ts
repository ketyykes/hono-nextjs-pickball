import type { Locale } from "@/i18n/routing";

export interface OpenGraphText {
	siteName: string;
	imageAlt: string;
}

export interface ShareImage {
	url: string;
	width: number;
	height: number;
	alt: string;
	type: "image/png";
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

/** 各語系共用的 Open Graph：網站名稱、語系與分享預覽圖。標題與描述由 Next 取各頁自己的值。 */
export function openGraphFor(locale: Locale, text: OpenGraphText): LocaleOpenGraph {
	const alternateLocale = Object.entries(OPEN_GRAPH_LOCALES)
		.filter(([key]) => key !== locale)
		.map(([, value]) => value);
	return {
		type: "website",
		siteName: text.siteName,
		locale: OPEN_GRAPH_LOCALES[locale],
		alternateLocale,
		images: [
			{
				url: `/share-preview-${locale}.png`,
				width: 1200,
				height: 630,
				alt: text.imageAlt,
				type: "image/png",
			},
		],
	};
}
