# Design: add-share-preview-and-search-metadata

## Context

撰寫時（2026-12-23，`pre-develop@a33a5dfc`）逐項查證。套件行為以 `node_modules` 原始碼為準：Next.js 16.2.9、next-intl 4.16.3、@opennextjs/cloudflare 1.19.11。

| 項目 | 查證結果 | 來源 |
|---|---|---|
| layout metadata | 只有 `title`、`description`、`icons`、`openGraph`；沒有 `metadataBase` | `app/[locale]/layout.tsx` |
| `openGraphFor(locale)` | 只回傳 `locale`、`alternateLocale`；使用處只有 layout 與兩個測試檔 | `i18n/seo.ts` |
| 首頁 | `app/[locale]/page.tsx` 沒有 `generateMetadata`，標題與描述沿用 layout | 該檔 |
| `metaDescription` | 只有 `site`、`scoreboard`、`tour`、`quiz` 有；對戰五頁與 `liveBoard` 沒有，因此輸出全站預設描述 | `messages/*.json` |
| sitemap、robots、canonical | 都不存在 | `app/`、全文搜尋 |
| 中間件 | matcher 排除含 `.` 的路徑，`/sitemap.xml`、`/robots.txt`、`.png` 不經語系路由 | `middleware.ts` |
| `[locale]` 與靜態路由 | `app/sitemap.ts`、`app/robots.ts` 是固定路由，優先於 `[locale]`；`dynamicParams = false` 不影響 | Next.js 路由規則；以 E2E 與 C3 確認 |
| metadata 合併 | 淺層合併：頁面沒有回傳的鍵沿用上層，回傳的鍵整個取代。子層沒有 `alternates` 時會繼承父層的主要網址 | `lib/metadata/resolve-metadata.js` |
| twitter 標籤 | 沒有設 `twitter` 時由 openGraph 與 title、description 自動補；有圖片時 card 為 `summary_large_image` | `resolve-metadata.js` 的 `postProcessMetadata`、`resolvers/resolve-opengraph.js` 的 `resolveTwitter` |
| `og:title`、`og:description` | openGraph 沒寫時取頁面的 `title`、`description` | 同上 `inheritFromMetadata` |
| 首頁主要網址的輸出 | 路徑為 `/` 時 Next 輸出不帶尾斜線的 origin | `resolvers/resolve-url.js` |
| 動態頁的 metadata | `/scoreboard` 讀 `searchParams`，是動態頁。一般瀏覽器的 metadata 可能串流到 `body`；`facebookexternalhit`、`Twitterbot`（含 TelegramBot 的「like TwitterBot」）、`WhatsApp`、`Discordbot`、`Slackbot` 等 User-Agent 則等 metadata 完成才輸出 `head`。`Googlebot/2.1` 不在這份名單，走一般瀏覽器的路徑 | `shared/lib/router/utils/html-bots.js`、`server/lib/streaming-metadata.js`、`lib/metadata/metadata.js` |
| OpenNext 的預產路由 | 帶 `.body` 的預產檔存為 `type: "route"`，快取攔截以原本的 `content-type` 回應 | `@opennextjs/aws` 的 `createAssets.js`、`cacheInterceptor.js` |
| `getPathname` | 同步函式；中文不加前綴，英文首頁為 `/en` | next-intl `createSharedNavigationFns.js` |
| 正式站網址 | `https://nextjs-pickball.wedsatcoming.workers.dev` | `README.md`「正式站上線步驟」 |

factCheck 全部仍成立。前三個先合併的 change 與 `add-next-step-and-live-share-entry` 都沒有規劃修改本 change 的 MODIFIED／REMOVED Requirement，也不動 `generateMetadata`（後者撰寫時仍在編寫，已看到的 delta 沒有重疊，apply 1.2 再核對）；`improve-quiz-answer-feedback-a11y` 會把 `quiz/page.tsx` 外層改成 `main`，與本 change 的改動位置不同。

## Goals

- 任何頁面的連結貼到聊天群組時，有對應語系的圖片、站名，以及該頁自己的標題與描述。
- 每個公開頁只有一個主要網址，搜尋引擎有網站地圖可讀。
- 日後換網域時程式碼只改一處；新增頁面漏了設定會由測試擋下。

## Non-Goals

- 每頁不同的預覽圖、執行期產圖、把看板內容放進預覽。
- 購買或更換網域、改 Cloudflare 設定。
- 提交 Search Console、追蹤碼、JSON-LD、`og:url`。
- 改動 hreflang（維持 `Link` 標頭），也不在網站地圖重複宣告。
- 改寫首頁、測驗、互動體驗的既有標題與描述。

## Decisions

### Decision: D1 — 正式站網址寫成常數

**Choice**: 新增 `nextjs-pickball/lib/site-origin.ts`：

```ts
// 正式站的 origin，用於分享預覽、主要網址與網站地圖。
// 這些網址要給站外的爬蟲使用，在本機與 preview 也一律指向正式站，才不會讓測試網址被收錄。
// 換網域時除了這裡，還要改的地方見 CLAUDE.md「分享預覽與搜尋」。
export const SITE_ORIGIN = "https://nextjs-pickball.wedsatcoming.workers.dev";
```

測試同時比對 `README.md` 要求填入 `BETTER_AUTH_URL` 的網址，避免兩處不同步。

**Alternatives considered**:
- 建置時的環境變數：要在 Cloudflare Dashboard 多設一個值，漏設時正式站會輸出 `localhost`，且 repo 內看不出目前的值。
- 由請求的 `Host` 推算：頁面會退化為動態，preview 網址也會被當成主要網址。

### Decision: D2 — 每語系一張靜態預覽圖，由 layout 統一輸出

**Choice**: `i18n/seo.ts` 改為下列內容（D3 的部分在同檔，§4 才加入）：

```ts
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
```

layout 的 `generateMetadata`：

```ts
const t = await getTranslations({ locale, namespace: "site" });
const tNavbar = await getTranslations({ locale, namespace: "navbar" });

return {
  // 只給相對路徑的分享預覽圖用；主要網址不能放在這裡，沒有自行宣告的頁面會繼承它
  metadataBase: new URL(SITE_ORIGIN),
  title: t("metaTitle"),
  description: t("metaDescription"),
  icons: {
    icon: "/icon.svg",
  },
  openGraph: openGraphFor(locale, {
    siteName: tNavbar("brand"),
    imageAlt: t("shareImageAlt"),
  }),
};
```

不設 `twitter`：Next 會由 openGraph 補齊，且有圖片時自動為大圖卡片。

新增翻譯 key `site.shareImageAlt`（放在 `site.metaDescription` 之後）：

| 語系 | 值 |
|---|---|
| zh-TW | `匹克球規則教學、計分板與對戰分配` |
| en | `Pickleball rules, scoreboard, and matchmaker` |

這個 key 同時是圖上的第二行文字與替代文字，兩者因此不會不一致；第一行用既有的 `navbar.brand`。圖上不放網址，日後換網域不必重做。

產圖腳本 `nextjs-pickball/scripts/build-share-images.mjs` 全文如下。字型取自網站使用的 npm 套件（`@fontsource-variable/noto-sans-tc`、`@fontsource-variable/outfit`）：腳本把套件樣式表內的 woff2 換成 data URL 內嵌，瀏覽器以離線模式開啟，不連線到任何字型服務。實際產圖並目視確認（中文 90,582 bytes、英文 82,301 bytes）：

```js
// 產生分享預覽圖 public/share-preview-<語系>.png（1200×630）。
// 用法：在 nextjs-pickball/ 執行 node scripts/build-share-images.mjs（不需要網路）。
// 產出的 PNG 要 commit，建置流程不會執行這支腳本。文字取自翻譯檔，改文案後重跑即可。
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const WORKSPACE_ROOT = path.resolve(import.meta.dirname, "..");
const VIEWPORT = { width: 1200, height: 630 };
// 球的左緣為 810px，文字右緣不得超過這條線
const TEXT_RIGHT_LIMIT = 800;

// 樣式表與 app/fonts.ts 匯入的相同，圖上的字型才會與網站一致
const VARIANTS = [
	{
		locale: "zh-TW",
		lang: "zh-Hant",
		stylesheet: "@fontsource-variable/noto-sans-tc/wght.css",
		family: "Noto Sans TC Variable",
		titlePx: 132,
		subtitlePx: 46,
	},
	{
		locale: "en",
		lang: "en",
		stylesheet: "@fontsource-variable/outfit/wght.css",
		family: "Outfit Variable",
		titlePx: 88,
		subtitlePx: 40,
	},
];

/** 讀出字型套件的樣式表，並把字型檔內嵌成 data URL，頁面才不必連線或讀取本機檔案。 */
async function readInlinedFontCss(stylesheet) {
	const cssUrl = new URL(import.meta.resolve(stylesheet));
	const css = await readFile(cssUrl, "utf-8");
	const files = [...new Set([...css.matchAll(/url\(([^)]+)\)/g)].map((match) => match[1]))];
	const dataUrls = new Map(
		await Promise.all(
			files.map(async (file) => {
				const font = await readFile(fileURLToPath(new URL(file, cssUrl)));
				return [file, `data:font/woff2;base64,${font.toString("base64")}`];
			}),
		),
	);
	return css.replace(/url\(([^)]+)\)/g, (_, file) => `url(${dataUrls.get(file)})`);
}

function pageHtml({ lang, family, titlePx, subtitlePx }, { fontCss, title, subtitle, icon }) {
	return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<style>${fontCss}</style>
<style>
* { box-sizing: border-box; margin: 0; }
body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: #0f172a; color: #fff; font-family: "${family}"; }
.court { position: absolute; top: -90px; right: -190px; width: 520px; height: 810px; border: 4px solid rgba(255,255,255,.14); transform: rotate(12deg); }
.court::before { content: ""; position: absolute; inset: 35% 0 auto; border-top: 4px solid rgba(255,255,255,.14); }
.court::after { content: ""; position: absolute; top: 35%; bottom: 0; left: 50%; border-left: 4px solid rgba(255,255,255,.14); }
.ball { position: absolute; top: 175px; right: 110px; width: 280px; height: 280px; }
.text { position: absolute; top: 0; bottom: 0; left: 80px; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; }
h1 { font-size: ${titlePx}px; font-weight: 900; line-height: 1.15; white-space: nowrap; }
p { margin-top: 28px; font-size: ${subtitlePx}px; font-weight: 500; line-height: 1.4; color: #a3e635; max-width: 700px; text-wrap: balance; }
</style>
</head>
<body><div class="court"></div><div class="ball">${icon}</div><div class="text"><h1>${title}</h1><p>${subtitle}</p></div></body>
</html>`;
}

const icon = await readFile(path.join(WORKSPACE_ROOT, "public/icon.svg"), "utf-8");
const browser = await chromium.launch();
const outputs = [];
try {
	const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1, offline: true });
	for (const variant of VARIANTS) {
		const messagesPath = path.join(WORKSPACE_ROOT, `messages/${variant.locale}.json`);
		const messages = JSON.parse(await readFile(messagesPath, "utf-8"));
		const title = messages.navbar.brand;
		const subtitle = messages.site.shareImageAlt;
		const fontCss = await readInlinedFontCss(variant.stylesheet);
		await page.setContent(pageHtml(variant, { fontCss, title, subtitle, icon }), { waitUntil: "load" });

		const { missingCharacters, textRight } = await page.evaluate(
			async ({ family, titleText, subtitleText }) => {
				// 字型依字元範圍分成許多檔案，沒有任何檔案涵蓋的字會以系統字型顯示而不丟錯。
				// document.fonts.check() 在這種情況也回傳 true，所以逐字確認有載入的字型
				const missing = [];
				for (const [font, text] of [
					[`900 100px "${family}"`, titleText],
					[`500 40px "${family}"`, subtitleText],
				]) {
					for (const character of new Set(text)) {
						const faces = await document.fonts.load(font, character);
						if (!faces.some((face) => face.status === "loaded")) {
							missing.push(character);
						}
					}
				}
				await document.fonts.ready;
				const rights = [...document.querySelectorAll("h1, p")].map(
					(element) => element.getBoundingClientRect().right,
				);
				return { missingCharacters: missing, textRight: Math.max(...rights) };
			},
			{ family: variant.family, titleText: title, subtitleText: subtitle },
		);
		if (missingCharacters.length > 0) {
			throw new Error(`${variant.family} 沒有載入這些字：${missingCharacters.join("")}`);
		}
		if (textRight > TEXT_RIGHT_LIMIT) {
			throw new Error(`${variant.locale} 的文字會與球重疊（右緣 ${textRight}px）`);
		}

		const file = path.join(WORKSPACE_ROOT, `public/share-preview-${variant.locale}.png`);
		outputs.push({ file, image: await page.screenshot() });
	}
} finally {
	await browser.close();
}

// 兩個語系都通過檢查才寫檔，任一語系失敗時不會只更新其中一張
for (const { file, image } of outputs) {
	await writeFile(file, image);
	console.log(file);
}
```

`public/_headers` 的長效快取只涵蓋 `/_next/static/*`，預覽圖不受影響。

**Rationale**: `/live` 的分享碼在 fragment，伺服器讀不到，本來就只能用同一張圖；全站共用一張能一次涵蓋所有頁面。300 KB 上限是自訂的預算，避免日後換成過大的圖拖慢爬蟲抓取，實際大小約 90 KB。

**Alternatives considered**:
- `app/[locale]/opengraph-image.tsx` 執行期產圖：中文要把數 MB 的字型打進 Worker，靜態圖已足夠。
- `app/[locale]/opengraph-image.png` 檔案慣例：兩個語系會共用同一張圖，且圖片網址帶 `[locale]` 內部路徑。
- `openGraphFor` 自行匯入翻譯檔：前端慣例禁止以值匯入整份翻譯檔。
- 把站名寫在 `seo.ts`：會被寫死漢字守門擋下。
- 產圖時從 Google 載入字型：專案已改用 npm 套件提供字型，產圖不應多一個外部相依。
- 以 `document.fonts.check()` 確認字型：沒有任何字型檔涵蓋該字、將以系統字型顯示時它也回傳 `true`（2026-12-23 實測），所以改為逐字 `document.fonts.load()` 並確認有已載入的字型。

### Decision: D3 — 主要網址由各頁明確宣告

**Choice**: `i18n/seo.ts` 加入：

```ts
import type { Metadata } from "next";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { SITE_ORIGIN } from "@/lib/site-origin";

/** 公開頁的唯一清單（不含語系前綴）。網站地圖與主要網址都由此產生；新增公開頁時加在這裡。 */
export const PUBLIC_PATHS = [
	"/",
	"/tour",
	"/scoreboard",
	"/quiz",
	"/matchmaker",
	"/matchmaker/players",
	"/matchmaker/history",
	"/matchmaker/stats",
	"/matchmaker/data",
] as const;

export type PublicPath = (typeof PUBLIC_PATHS)[number];

/** 公開頁在正式站的絕對網址；英文帶 /en，中文不帶前綴。 */
export function absoluteUrlFor(locale: Locale, path: PublicPath): string {
	return new URL(getPathname({ locale, href: path }), SITE_ORIGIN).href;
}

/** 公開頁的主要網址。固定由路徑產生，不含查詢字串，/scoreboard?match= 因此指回 /scoreboard。 */
export function canonicalFor(locale: Locale, path: PublicPath): { canonical: string } {
	return { canonical: absoluteUrlFor(locale, path) };
}
```

- `pageMetadata` 只把 `extra` 的型別由 `Pick<Metadata, "robots">` 改為 `Pick<Metadata, "robots" | "alternates">`，JSDoc 不變。
- 首頁新增（其餘不動）：

  ```ts
  export async function generateMetadata({ params }: HomePageProps): Promise<Metadata> {
    const { locale } = await params;
    // 標題與描述沿用 layout，這裡只補首頁自己的主要網址
    return { alternates: canonicalFor(locale, "/") };
  }
  ```

- 其餘八頁在既有呼叫加第三個參數，例如 `return pageMetadata(locale, "quiz", { alternates: canonicalFor(locale, "/quiz") });`。對照：

| 檔案（`app/[locale]/`） | namespace | path |
|---|---|---|
| `tour/page.tsx` | `tour` | `/tour` |
| `scoreboard/page.tsx` | `scoreboard` | `/scoreboard` |
| `quiz/page.tsx` | `quiz` | `/quiz` |
| `matchmaker/layout.tsx` | `matchStage` | `/matchmaker` |
| `matchmaker/players/layout.tsx` | `players` | `/matchmaker/players` |
| `matchmaker/history/page.tsx` | `matchmakerHistory` | `/matchmaker/history` |
| `matchmaker/stats/layout.tsx` | `matchmakerStats` | `/matchmaker/stats` |
| `matchmaker/data/page.tsx` | `matchmakerData` | `/matchmaker/data` |

`login`、`health`、`live`、`not-found.tsx`、`global-not-found.tsx` 不動。

**Rationale**: 主要網址與網站地圖共用 `absoluteUrlFor`，兩邊不會不一致。首頁的 HTML 會是不帶尾斜線的 origin（Next 的輸出方式），網站地圖則帶 `/`；依網址正規化規則兩者相同，E2E 以 `new URL().href` 比對。

`/matchmaker` 的宣告位於區段 layout，子頁若漏寫會繼承它；`canonical.test.ts` 以 `Record<PublicPath, …>` 強制每個公開頁都有一筆，並檢查所有 `page.tsx` 都已歸類。不索引的頁面放在 `/matchmaker` 之下同樣會繼承，因此同一測試也擋下這個位置。

**Alternatives considered**:
- 在 layout 設定：layout 不知道目前路徑，讀標頭會讓頁面退化為動態。
- `alternates.canonical: "./"`（以目前路徑計算）：中文頁的內部路徑帶 `/zh-TW`，會宣告到會被轉址的網址。
- `pageMetadata` 依 namespace 自動推算路徑：namespace 與路徑不是一對一，漏寫也不會報錯。

### Decision: D4 — 網站地圖與 robots

**Choice**:

```ts
// app/sitemap.ts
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
```

```ts
// app/robots.ts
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
```

**Alternatives considered**:
- `public/sitemap.xml` 靜態檔：新增頁面時容易漏改，與 `PUBLIC_PATHS` 重複。
- 只列五個主要頁面：對戰分配的子頁也是公開頁且沒有 noindex，另立一份清單會多一個要同步的地方。

### Decision: D5 — 各頁描述定稿

**Choice**: 兩個翻譯檔在各 namespace 的 `metaTitle` 之後加入（`scoreboard` 為改寫既有值）：

| key | zh-TW | en |
|---|---|---|
| `scoreboard.metaDescription` | 匹克球計分板，支援單打與雙打、發球得分與落地得分，還能用手機錄影並把比分顯示在影片上。 | Pickleball scoreboard for singles and doubles with side-out or rally scoring. Record matches on your phone with the score shown in the video. |
| `matchStage.metaDescription` | 安排匹克球球聚的場地與對戰：自動分配單打或雙打組合、記錄比分，登入後還能分享即時看板給球友。 | Arrange courts and matches for your pickleball session: generate singles or doubles pairings, record scores, and share a live board after signing in. |
| `players.metaDescription` | 管理匹克球球聚的參賽者名單：新增球員、設定強度分數與出場狀態，也能貼上接龍文字點名。 | Manage the roster for your pickleball session: add players, set ratings, choose who is sitting out, and run a roll call from a sign-up list. |
| `matchmakerHistory.metaDescription` | 查看已完成的匹克球對戰紀錄，包含比分、勝負與強度分數變化。 | Review completed pickleball matches with scores, results, and rating changes. |
| `matchmakerStats.metaDescription` | 依時間區間查看每位匹克球球員的出場數、勝負紀錄與強度分數變化。 | See matches played, win-loss records, and rating changes for each pickleball player by time period. |
| `matchmakerData.metaDescription` | 備份與還原匹克球對戰分配資料：匯出 JSON 或歷史賽果 CSV，也能從 CSV 匯入參賽者名單。 | Back up and restore pickleball Matchmaker data: export JSON or match history CSV, or import a player roster from CSV. |
| `liveBoard.metaDescription` | 用手機查看球聚本輪的場地、對戰與比分，每 10 秒自動更新，不需登入。 | See this round's courts, matches, and scores on your phone. Refreshes every 10 seconds, no sign-in needed. |

內容都對應既有功能，不含統計數字。這些 key 會隨所屬 namespace 送到前端，量小，與既有 `metaTitle` 的處理相同。

**Alternatives considered**:
- 沿用各頁 `page.description`：是寫給已在使用的人看的操作說明，例如資料頁的「不構成 round-trip」，不適合當分享說明。

### Decision: D6 — delta 的寫法

- `/tour` 的既有 Scenario「目前不提供 sitemap」必須刪除，但 `openspec` 不允許 MODIFIED 省略既有 Scenario，因此以 REMOVED 加上新名稱的 ADDED 表達。
- `live-board` 的既有條目在本 change 後仍全部成立，新規定以 ADDED 加入。
- `i18n` 三條 MODIFIED 是因為原文與新行為矛盾（回傳值「只含 `title`」、「中文值與變更前逐字相同」、`openGraph` 的完整值），無法只用 ADDED。原有 Scenario 全部保留。
- it 名稱「各頁 generateMetadata 在中文語系回傳原有的標題與描述」同時被 `quiz` 主 spec 引用，因此不改名。

### Decision: D7 — 測試寫法

新增檔案（縮排用 tab、雙引號、分號）：

1. `lib/site-origin.test.ts`（2 個 it）：`new URL(SITE_ORIGIN).protocol` 為 `https:` 且 `.origin === SITE_ORIGIN`；以 `join(process.cwd(), "..", "README.md")` 讀檔，內容含 `` `輸入 ${SITE_ORIGIN}（無尾端斜線）` ``。
2. `i18n/share-image.test.ts`（1 個 it）：對兩個語系取 `openGraphFor(locale, { siteName: "", imageAlt: "" }).images[0]`，讀 `join(process.cwd(), "public", image.url)`；前 8 bytes 為 PNG 簽章 `89504e470d0a1a0a`，`readUInt32BE(16)`、`readUInt32BE(20)` 等於 `image.width`、`image.height`（1200、630），`byteLength <= 300 * 1024`。
3. `app/[locale]/canonical.test.ts`（4 個 it）：
   - 以 `vi.mock("../site-document", () => ({ SiteDocument: () => null }))` 隔離字型。
   - `PUBLIC_CASES: Record<PublicPath, { generate; zh: string; en: string }>`，期望網址**寫死**完整字串，不用 `SITE_ORIGIN` 組合。第一個 it 先斷言 `Object.keys(PUBLIC_CASES).sort()` 等於 `[...PUBLIC_PATHS].sort()`，再逐頁比對 `metadata.alternates` 等於 `{ canonical: <期望網址> }`。
   - `NOINDEX_CASES: Record<string, GenerateMetadata>`（`/health`、`/live`、`/login`）是不索引頁面的唯一清單，下列三個 it 都由它取得頁面。
   - 第二個 it 對 layout、not-found 與 `NOINDEX_CASES` 每一頁斷言 `"alternates" in metadata` 為 `false`，且路徑不在 `/matchmaker/` 之下。
   - 第三個 it 對 `NOINDEX_CASES` 每一頁斷言 `robots` 的 `index` 為 `false`。
   - 第四個 it 以 `readdirSync(join(process.cwd(), "app/[locale]"), { recursive: true })` 找出 `page.tsx`，路徑先以 `split(sep).join("/")` 正規化再轉成路由，等於 `PUBLIC_PATHS` 加 `NOINDEX_CASES` 的 key（兩邊排序）。
4. `app/sitemap.test.ts`（2 個 it）：期望的 18 個網址寫死；`new Set(urls).size` 為 18；每項 `Object.keys(entry)` 為 `["url"]`。
5. `app/robots.test.ts`（1 個 it）：`toEqual` 完整物件，`sitemap` 寫死完整網址。

`getPathname` 在單元測試是全域替身；真實前綴由 E2E 確認。

E2E 加在既有 `tests/e2e/i18n/seo.spec.ts`，不新增檔案、不改既有三個 test：

```ts
import en from "@/messages/en.json";
import zh from "@/messages/zh-TW.json";
import { SITE_ORIGIN } from "@/lib/site-origin";

test.describe("主要網址與網站地圖", () => {
	test("公開頁的主要網址指向自己語系的正式網址且不帶參數", async ({ page }) => {
		test.setTimeout(120_000);
		const cases = [
			{ path: "/", canonical: "/" },
			{ path: "/en", canonical: "/en" },
			{ path: "/en/matchmaker/players", canonical: "/en/matchmaker/players" },
			{ path: "/scoreboard?match=m1", canonical: "/scoreboard" },
			{ path: "/en/scoreboard?match=m1", canonical: "/en/scoreboard" },
		];
		for (const { path, canonical } of cases) {
			const response = await page.goto(path);
			expect(response?.status(), `${path} 狀態碼`).toBe(200);
			const link = page.locator('link[rel="canonical"]');
			await expect(link, `${path} 的主要網址只有一個`).toHaveCount(1);
			const href = (await link.getAttribute("href")) ?? "";
			// Next 對首頁輸出不帶尾斜線的 origin，正規化後再比對
			expect(new URL(href).href, path).toBe(new URL(canonical, SITE_ORIGIN).href);
		}
		const login = await page.goto("/login");
		expect(login?.status()).toBe(200);
		await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
	});

	test("網站地圖與 robots 可直接取得且不經語系路由", async ({ request }) => {
		const sitemap = await request.get("/sitemap.xml", { maxRedirects: 0 });
		expect(sitemap.status()).toBe(200);
		expect(sitemap.headers()["content-type"]).toContain("xml");
		const locations = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
		// 完整清單由 app/sitemap.test.ts 守住，這裡只確認真的輸出且語系前綴正確
		expect(locations).toEqual(
			expect.arrayContaining(["/", "/en", "/scoreboard", "/en/scoreboard"].map((path) => new URL(path, SITE_ORIGIN).href)),
		);
		for (const url of locations) {
			expect(new URL(url).origin, url).toBe(SITE_ORIGIN);
			expect(new URL(url).pathname, url).not.toMatch(/\/(login|live|health)$|^\/zh-TW/);
		}

		const robots = await request.get("/robots.txt", { maxRedirects: 0 });
		expect(robots.status()).toBe(200);
		expect(robots.headers()["content-type"]).toContain("text/plain");
		const robotsText = await robots.text();
		expect(robotsText).toContain(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`);
		expect(robotsText).not.toContain("Disallow");
	});
});

test.describe("社群爬蟲", () => {
	// 關閉 JavaScript：動態頁的 metadata 若串流到 body，不會被 client 搬回 head，才測得出來
	test.use({
		javaScriptEnabled: false,
		userAgent: "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
	});

	test("社群爬蟲取得的 head 含完整的分享預覽標籤且圖片可下載", async ({ page, request }) => {
		test.setTimeout(120_000);
		const zhBase = { siteName: zh.navbar.brand, image: "/share-preview-zh-TW.png" };
		const enBase = { siteName: en.navbar.brand, image: "/share-preview-en.png" };
		const cases = [
			{ path: "/", ...zhBase, meta: zh.site },
			{ path: "/en", ...enBase, meta: en.site },
			{ path: "/scoreboard", ...zhBase, meta: zh.scoreboard },
			{ path: "/en/live", ...enBase, meta: en.liveBoard },
		];
		for (const { path, siteName, image, meta } of cases) {
			const response = await page.goto(path);
			expect(response?.status(), `${path} 狀態碼`).toBe(200);
			const expected: Array<[string, string]> = [
				['meta[property="og:type"]', "website"],
				['meta[property="og:site_name"]', siteName],
				['meta[property="og:title"]', meta.metaTitle],
				['meta[property="og:description"]', meta.metaDescription],
				['meta[property="og:image"]', `${SITE_ORIGIN}${image}`],
				['meta[name="twitter:card"]', "summary_large_image"],
				['meta[name="twitter:image"]', `${SITE_ORIGIN}${image}`],
			];
			for (const [selector, content] of expected) {
				await expect(page.locator(`head ${selector}`), `${path} 的 ${selector}`).toHaveAttribute("content", content);
			}
			const file = await request.get(image, { maxRedirects: 0 });
			expect(file.status(), image).toBe(200);
			expect(file.headers()["content-type"], image).toContain("image/png");
		}
	});
});
```

### Decision: D8 — `nextjs-pickball/CLAUDE.md` 的改動

只改下列五處：

1. 「目錄約定」`i18n/` 一條：`` `seo.ts`（`openGraphFor`，只由 `app/[locale]/layout.tsx` 使用） `` 改為 `` `seo.ts`（`openGraphFor` 只由 `app/[locale]/layout.tsx` 使用；`PUBLIC_PATHS`、`canonicalFor`、`absoluteUrlFor` 見「分享預覽與搜尋」） ``。
2. 「文件外殼」一條：``〔title、description、`openGraph` 的 `og:locale`；`` 改為 ``〔title、description、`metadataBase`、`openGraph`；``。
3. 「key 命名與 metadata」一條：
   - `` `extra` 只接受 `robots`（`login`、`health`、`live` 傳 `{ index: false, follow: false }`） `` 改為 `` `extra` 只接受 `robots`（`login`、`health`、`live` 傳 `{ index: false, follow: false }`）與 `alternates`（公開頁傳 `canonicalFor(locale, path)`） ``
   - `` （`extra` 只接受 `robots`，所以 `referrer` 在 `pageMetadata` 之外展開； `` 改為 `` （`extra` 不接受 `referrer`，所以在 `pageMetadata` 之外展開； ``
   - `` `openGraph`（`og:locale`）只能由 layout 提供 `` 改為 `` `openGraph`（語系、站名、預覽圖）只能由 layout 提供 ``
4. 在「key 命名與 metadata」之後新增一條：

   ```
   - **分享預覽與搜尋**：正式站網址只寫在 `lib/site-origin.ts` 的 `SITE_ORIGIN`（換網域時另需同步 root `README.md`、後端 secret `BETTER_AUTH_URL` 與 Google 用戶端的重新導向 URI）。公開頁清單只有 `i18n/seo.ts` 的 `PUBLIC_PATHS`，`/sitemap.xml` 與主要網址都由它產生：**新增公開頁**要加進 `PUBLIC_PATHS`，並在該頁 `generateMetadata` 傳 `{ alternates: canonicalFor(locale, path) }`；不索引的頁面設 noindex、不宣告主要網址、不放在 `/matchmaker` 之下（會繼承該區段 layout 的主要網址）。兩種頁面都要加進 `app/[locale]/canonical.test.ts` 的對照表（公開頁 `PUBLIC_CASES`、不索引的頁面 `NOINDEX_CASES`），漏了任一項該測試會轉紅。主要網址**不得放在 layout**，沒有自行宣告的頁面會繼承它；`app/robots.ts` 不得以 `Disallow` 擋 noindex 的頁面。分享預覽圖 `public/share-preview-<語系>.png` 以 `node scripts/build-share-images.mjs` 產生後 commit，圖上文字為 `navbar.brand` 與 `site.shareImageAlt`，改了任一個就要重跑；聊天軟體以網址快取圖片，換圖時一併改檔名
   ```

5. 「測試架構」列出單元測試的那一條，`` `app/[locale]/layout.metadata.test.ts`（layout 的 `og:locale`、不設 robots、 `` 改為 `` `app/[locale]/layout.metadata.test.ts`（layout 的 `openGraph`、`metadataBase`、不設 robots、 ``。

## 授權修改的既有測試

其他既有測試轉紅時停下回報。所有既有 it／test 名稱不變。

| 檔案 | 改動 | 時機 |
|---|---|---|
| `i18n/seo.test.ts` | 兩個既有 it 補第二個參數，`toEqual` 改 `toMatchObject`（多了欄位）；新增 1 個 it | 2.3 |
| `app/[locale]/layout.metadata.test.ts` | `openGraphFor(locale)` 補第二個參數（取兩語系 `navbar.brand`、`site.shareImageAlt`）；新增 1 個 it；§4 在 `PAGE_GENERATORS` 加 `["home", generateHomeMetadata]` | 2.3、4.1 |
| `app/[locale]/metadata.test.ts` | `scoreboard` 的 `zhDescription` 改為 D5 的值，檔內「中文期望值寫死為變更前的字面值」註解改為「中文期望值寫死為定稿值」；`MATCHMAKER_PAGE_CASES` 加 `zhDescription`、`enDescription`；兩處 `Object.keys(…)` 斷言先改為 `["description", "title"]`（§3），再改為 `["alternates", "description", "title"]`（§4），皆先 `.sort()`；新增 1 個 it | 3.1、4.1 |
| `app/[locale]/live/metadata.test.ts` | 只新增 1 個 it | 3.1 |
| `tests/e2e/i18n/metadata.spec.ts` | 對戰五頁的 `enDescription` 由 `undefined` 改為 `en.<namespace>.metaDescription` | 6.1 |
| `tests/e2e/i18n/seo.spec.ts` | 只新增匯入與 3 個 test | 6.1 |

## 新增翻譯用語

合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」：

| 中文 | 英文 | 備註 |
|---|---|---|
| 勝負紀錄（敘述用） | win-loss record | 頁面描述用；統計表頭仍為 W-L-D（add-share-preview-and-search-metadata） |
| 備份與還原 | back up and restore | 動詞；名詞備份仍為 backup（add-share-preview-and-search-metadata） |

## Risks / Trade-offs

- [Risk] 正式站目前是 workers.dev 子網域，日後換網域時已被收錄的網址會失效 → Mitigation：程式碼只改 `SITE_ORIGIN`，其餘步驟寫進 `CLAUDE.md`；換網域時需另外處理舊網址轉址。
- [Risk] 主要網址寫錯會讓整頁不被收錄 → Mitigation：單元測試寫死完整網址，E2E 與 preview 再查實際輸出。
- [Risk] 新增頁面時漏加清單，或不索引的頁面漏設 noindex → Mitigation：`canonical.test.ts` 比對所有 `page.tsx`，並逐頁檢查不索引的頁面。
- [Risk] 動態頁的標籤串流到 `body`，不在 Next 名單上的爬蟲讀不到 → Mitigation：只有 `/scoreboard` 與 `/health` 是動態頁；主要聊天軟體的爬蟲在名單上，E2E 以關閉 JavaScript 的方式守住。Googlebot 不在名單上，而 Google 只採用 `head` 內的主要網址，所以 C3 另以 Googlebot 的 User-Agent 確認 `/en/scoreboard?match=m1` 的主要網址在 `</head>` 之前（2026-12-23 以同一 User-Agent 讀正式站，`/scoreboard` 與 `/en/scoreboard?match=m1` 的 `<title>` 都在 `head` 內，目前沒有這個問題）。不自訂 `htmlLimitedBots`，它會取代內建名單。
- [Risk] 聊天軟體快取舊預覽 → Mitigation：告知使用者；日後換圖改檔名。
- [Risk] 部分聊天軟體把圖裁成方形，左側文字會被切掉 → Mitigation：標題與描述仍以文字顯示；球在畫面右側，不為此改版面。
- [Risk] 產圖時字型沒載入而以系統字型出圖 → Mitigation：腳本逐字確認由已載入的套件字型涵蓋，兩個語系都通過才寫檔，並目視兩張圖（C1）。
- [Risk] OpenNext 下 `/sitemap.xml`、`/robots.txt` 的回應與 dev server 不同 → Mitigation：C3 在 preview 確認。
- [Risk] Cloudflare 邊緣改寫 `/robots.txt`，E2E 與 preview 都看不到 → Mitigation：列入 tasks §9 的 push 後確認。正式站目前沒有這個檔案，`/robots.txt` 仍回應 200，內容是 Cloudflare 代填的 Content Signals 說明（只有註解）。依 [Cloudflare 文件](https://developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/)，代填只發生在網站沒有自己的檔案時；有檔案時原樣送出，除非在 Dashboard 開啟 Bot Preference Sync 並設了封鎖的政策，才會在前面附加內容。

## Migration Plan

沒有資料遷移。使用者 push 後自動部署，後端不變。還原時 revert 合併 commit 即可；搜尋引擎會在下次抓取時更新。

## Open Questions

- 採用現行正式站網址的前提是近期不換網域。若使用者打算換，建議先決定新網域再 push；程式碼只需改 `SITE_ORIGIN` 與 README。
- 部署後的實際呈現（LINE、Facebook）與是否提交 Search Console，由使用者決定並確認。
- 已處理（2026-12-23，實作 §2 時）：原稿的產圖腳本從 Google 字型服務載入字型，寫於字型改由 npm 套件提供之前。改為內嵌套件的 woff2，家族名稱改為 `Noto Sans TC Variable`、`Outfit Variable`，載入檢查由整段文字改為逐字。版面不變，兩張圖的檔案大小與原稿記載相同；規格不需修改。

## 審查處置

### 第 1 輪（2026-12-23；WARNING 1／SUGGESTION 2，全部採納）

- **不索引的頁面沒有守門，`CLAUDE.md` 卻寫漏了會轉紅**（warning，另一則 suggestion 為同一問題）：成立。兩份清單合成 `NOINDEX_CASES`，新增 it「不索引的頁面都設定 noindex」，既有三個 it 名稱不變；規格補上「不索引的頁面必須設定 noindex」。suggestion 提到的 `/matchmaker/*` 繼承問題，只檢查頁面本身的回傳值抓不到，另加路徑檢查。現有三頁本來就正確，所以是 regression guard，沒有紅燈。以暫時新增的探測頁確認守門有效（確認後已刪除）：漏設 noindex、誤宣告主要網址、放在 `/matchmaker` 之下，三種情況都有 1 個 it 失敗。
- **正式站的 `/robots.txt` 由 Cloudflare 代填**（suggestion）：成立。2026-12-23 以 `curl` 重現：`/robots.txt` 為 200、1248 bytes 的 Content Signals 說明，`/sitemap.xml` 為 404。查 Cloudflare 文件，部署自己的檔案後應不再代填，但只能在部署後證實，因此 tasks §9 加入確認指令，並補進 Risks。
