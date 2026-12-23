import type { MetadataRoute } from "next";

import { SITE_ORIGIN } from "@/lib/site-origin";

// 不用 Disallow 擋登入、健康檢查與即時看板：它們靠頁面上的 noindex 排除，
// 爬蟲被擋在外面就讀不到 noindex，網址反而可能被收錄。
export default function robots(): MetadataRoute.Robots {
	return {
		rules: { userAgent: "*", allow: "/" },
		sitemap: `${SITE_ORIGIN}/sitemap.xml`,
	};
}
