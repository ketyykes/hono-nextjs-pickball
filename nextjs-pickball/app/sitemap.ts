import type { MetadataRoute } from "next";

import { routing } from "@/i18n/routing";
import { PUBLIC_PATHS, absoluteUrlFor } from "@/i18n/seo";

// 只列網址：Google 不採用 priority 與 changeFrequency，而 lastModified 沒有可靠來源，
// 填建置時間會讓每次部署都像是全站更新。語系對應由中間件的 Link 標頭提供，不在這裡重複。
export default function sitemap(): MetadataRoute.Sitemap {
	return PUBLIC_PATHS.flatMap((path) =>
		routing.locales.map((locale) => ({ url: absoluteUrlFor(locale, path) })),
	);
}
