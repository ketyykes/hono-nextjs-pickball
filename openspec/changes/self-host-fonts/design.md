# Design: self-host-fonts

## Context

propose 時（2026-12-23，`pre-develop@c4d39881`）逐項查證的現況：

| 項目 | 查證結果 | 來源 |
|---|---|---|
| 目前的載入 | 三套字型都用 `next/font/google`；`site-document.tsx` 把三個 `.variable` class 附加到 `<html>`，一般頁面與 404 共用 | `nextjs-pickball/app/fonts.ts`、`app/site-document.tsx`、`app/global-not-found.tsx` |
| 目前的產物 | 樣式表兩份共 188,852 bytes（gzip 52,914）；Noto Sans TC 108 條／108 檔、Outfit 12 條／2 檔、Bebas Neue 2 條／2 檔；三個 Fallback 家族；每頁 preload 三個拉丁字集檔 | 2026-12-23 的建置產物（`~/pickball-e2e-resume/open-next-before-hero`），以下方 `font-selfhost-check.py` 實測 |
| 字型檔是否相同 | 以 unicode-range 對應套件與上述產物的 112 個 woff2：字元集、輪廓座標、字寬、字重變化（gvar）、行高數值、GSUB 特性清單**全部相同**，但檔案不是逐位元相同：套件的檔案多了 hinting 資料（`prep`；Bebas Neue 另有 `fpgm`、`cvt`） | `npm pack` 三個套件後以 fontTools 4.65.0 逐檔比對 |
| unicode-range | 只差 Outfit 與 Bebas Neue 的 latin-ext 少 `U+20C1`～`U+20C4` 四個罕見貨幣符號（字型本身也沒有這些字）；其餘 110 條相同 | 同上 |
| 家族名稱 | 套件為 `Noto Sans TC Variable`、`Outfit Variable`、`Bebas Neue` | 套件的 `wght.css`、`400.css`；Fontsource 文件（Context7） |
| 套件內容 | 5.3.2／5.3.1／5.3.1，OFL-1.1，無相依、無安裝腳本；`exports` 允許匯入 `*.css` 與 `files/*.woff2` | 套件 `package.json` |
| 匯入套件的樣式表 | App Router 可在 `app` 內任何檔案匯入套件樣式表 | Next.js 16.2.9 文件（Context7） |
| `new URL("<套件>/x.woff2", import.meta.url)` | server component 中編譯為 `/_next/static/media/<檔名>.<內容雜湊>.woff2` 這種相對網址；先試相對路徑、找不到再當套件名稱解析 | Next.js v16.2.9 原始碼：`turbopack-ecmascript/src/references/esm/url.rs`、`turbopack-core/src/resolve/mod.rs` 的 `url_resolve`、`next-core/src/next_server/context.rs`（RSC 為 `Relative`、`static_url_tag` 為 `client`）、已安裝版本的 `[turbopack]_runtime.js` 的 `relativeURL` |
| 上述網址與 CSS 的 `url()` 是否相同 | 兩者都經 `StaticOutputAsset`，檔名由原始檔名加內容雜湊決定，server 端以 `client` 標籤輸出到同一個 `static/media` | `turbopack-static/src/{ecma,css,output_asset}.rs`、`turbopack-nodejs`／`turbopack-browser` 的 `asset_path` |
| `next/font` 的 preload | 內部就是在 RSC 渲染時呼叫 `ReactDOM.preload(href, { as: "font", type })` | `next/dist/server/app-render/rsc/preloads.js` |
| 家族名稱被誰使用 | 匯出圖片讀 `getComputedStyle(document.body).fontFamily`，不寫死名稱；影片比分條用 `sans-serif`；測試沒有比對家族名稱 | `lib/matchmaker/scene-canvas.ts`、`lib/scoreboard/recording/overlay-compositor.ts`、`git grep` |
| 用到的 Outfit 字重 | 400、600、700、800，改前都已宣告；改為 100～900 後沒有任何一處外觀改變 | `git grep font-outfit` |

factCheck 仍成立（`fonts.ts` 已是可變字重，`_headers` 已存在）。建置與 dev server 失敗次數引用維運紀錄，propose 時沒有重跑。**`new URL` 與 CSS 網址相同是由原始碼推得，propose 時依守則不執行 build，沒有實際建置驗證**，由 C2 確認。

## Goals

- 建置與 dev server 不需要連線到字型服務。
- 字型、CSS 變數、後備字型度量與預先載入都與改前等效。
- 一般頁面與 404 頁仍共用同一組字型。

## Non-Goals

- 不換字型家族，不改字級、字重 class 或版面。
- 不改 `/_next/static` 的快取規則。
- 不改 `globals.css`、`next.config.ts` 與任何元件。
- 不縮減字型分片，也不調整要預先載入哪幾個檔案。
- 不處理 `add-share-preview-and-search-metadata` 的產圖腳本：它由人手動執行，不在建置流程內。

## Decisions

### Decision: D1 — 字型檔由 Fontsource 套件提供，釘住確切版本

**Choice**: 在 repo root 執行：

```bash
pnpm --filter ./nextjs-pickball add --save-exact \
  @fontsource-variable/noto-sans-tc@5.3.2 \
  @fontsource-variable/outfit@5.3.1 \
  @fontsource/bebas-neue@5.3.1
```

三者放 `dependencies`，版本號不帶 `^`。完成後 `git diff` 只能是 `nextjs-pickball/package.json` 三行與 `pnpm-lock.yaml` 對應的新增；lockfile 出現其他套件的版本變動時停下回報。

**Rationale**: 套件的字型檔與目前上線的內容等效，分片方式也相同，是唯一不改變外觀又不必自己維護 108 條 `@font-face` 的做法。部署環境本來就要從 npm 安裝套件，沒有多一個外部服務。釘住版本是因為字型更新會改變字寬與家族名稱，要由人確認後再升級。

**Alternatives considered**:
- `next/font/local`：`declarations`（含 `unicode-range`）由同一次呼叫的所有 `src` 共用，108 個分片要寫 108 次呼叫；只用它載入拉丁字集、中文分片用套件，則拉丁字集會有兩份宣告，可能重複下載。
- 把 woff2 放進 repo：git 多 4.3 MB 二進位檔，還要自行維護 `@font-face` 與授權檔，內容與套件相同。
- 保留 `next/font/google`，失敗時重試或快取 `.next/cache`：第一次建置與快取失效時仍會失敗，只降低機率。
- `NEXT_FONT_GOOGLE_MOCKED_RESPONSES`：Next.js 自家測試用的環境變數，不是公開 API。

### Decision: D2 — `app/fonts.ts` 匯入樣式表並提供 `preloadFonts()`

**Choice**: `nextjs-pickball/app/fonts.ts` 全文：

```ts
import { preload } from "react-dom";
import "@fontsource-variable/noto-sans-tc/wght.css";
import "@fontsource-variable/outfit/wght.css";
import "@fontsource/bebas-neue/400.css";
import "./fonts.css";

// 三套字型的檔案都由 npm 套件提供，建置與開發時不連線到字型服務；
// 一般頁面的文件外殼與 global-not-found 共用這個模組，兩邊的字型才會一致。
// CSS 變數與後備字型寫在 fonts.css。

// 首屏一定會用到的拉丁字集檔案。這裡寫的檔案要與套件 CSS 宣告的是同一個，
// 打包後網址才會相同，否則瀏覽器會下載兩次。
// new URL 的參數必須是字面量，打包工具才能換成帶雜湊的網址。
const LATIN_FONT_HREFS = [
  new URL("@fontsource-variable/noto-sans-tc/files/noto-sans-tc-latin-wght-normal.woff2", import.meta.url).href,
  new URL("@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2", import.meta.url).href,
  new URL("@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2", import.meta.url).href,
];

/** 在 server component 渲染時呼叫，讓瀏覽器不必等 CSS 解析完才開始下載拉丁字集。 */
export function preloadFonts(): void {
  for (const href of LATIN_FONT_HREFS) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
}
```

`nextjs-pickball/app/site-document.tsx` 改三處，其餘不動：

```tsx
import { preloadFonts } from "./fonts";               // 取代 import { bebasNeue, notoSansTc, outfit }

export async function SiteDocument({ locale, children }: SiteDocumentProps) {
  preloadFonts();
  const messages = await getMessages();
  // …
    <html lang={htmlLangOf(locale)} className="antialiased">
```

**Rationale**:
- 樣式表匯入放在 `fonts.ts`，維持「字型都在這個模組」的現況；`globals.css` 不必改。
- 預先載入維持與 `next/font` 相同的機制（`ReactDOM.preload`），HTML 輸出與 `Link` 回應標頭的行為不變。React 對 `as: "font"` 一律輸出空字串的 `crossorigin`，與改前相同。
- 保留預先載入：少了它，拉丁字集要等樣式表解析後才開始下載，換字會變晚。

**Alternatives considered**:
- 在 `<head>` 寫 `<link rel="preload">`：效果相同，但要另外處理 `<head>` 與重複輸出。
- `import href from "….woff2"`：Turbopack 也支援，但要為 `*.woff2` 新增型別宣告；`new URL` 不需要。C2 若顯示網址不一致，先回報，不自行改成這個寫法。
- 不預先載入：要量測證明沒有影響，而保留只需幾行。

### Decision: D3 — CSS 變數與後備字型寫在新的 `app/fonts.css`

**Choice**: 新增 `nextjs-pickball/app/fonts.css`（LF、縮排 2 空格，與 `globals.css` 一致），全文：

```css
/*
 * 三套字型的 CSS 變數與載入完成前的後備字型；字型檔由 fonts.ts 匯入的套件宣告。
 * 後備字型以 Arial 調整成與網頁字型相近的字寬與行高，換上網頁字型時版面才不會跳動。
 * 換字型或升級套件時，家族名稱與這些數值都要重新確認。
 */
@font-face {
  font-family: "Noto Sans TC Fallback";
  src: local("Arial");
  ascent-override: 110.73%;
  descent-override: 27.49%;
  line-gap-override: 0%;
  size-adjust: 104.76%;
}

@font-face {
  font-family: "Bebas Neue Fallback";
  src: local("Arial");
  ascent-override: 117.32%;
  descent-override: 39.11%;
  line-gap-override: 0%;
  size-adjust: 76.72%;
}

@font-face {
  font-family: "Outfit Fallback";
  src: local("Arial");
  ascent-override: 100.18%;
  descent-override: 26.05%;
  line-gap-override: 0%;
  size-adjust: 99.82%;
}

:root {
  --font-noto-sans-tc: "Noto Sans TC Variable", "Noto Sans TC Fallback";
  --font-bebas-neue: "Bebas Neue", "Bebas Neue Fallback";
  --font-outfit: "Outfit Variable", "Outfit Fallback";
}
```

**Rationale**:
- 後備字型的數值取自目前的建置產物。字型的度量逐檔相同，因此不必重算；`next/font/local` 會用另一套平均字寬公式，數值反而會不同。
- `globals.css` 的 `@theme inline` 會產生 `--font-outfit: var(--font-outfit), …`，但位於 `@layer theme`；這裡的 `:root` 不在任何 layer，優先權較高。改前由 `.variable` class 覆蓋，原理相同。
- `<html>` 不再需要三個 class，變數對整份文件生效，`document.body` 的計算後字型也一樣可用於匯出圖片。

**Alternatives considered**:
- 寫進 `globals.css`：能少一個檔，但字型設定會分散在兩處。
- 直接把 `@theme inline` 的值改成新的家族名稱：要改 `globals.css` 與 `body` 規則，變數名稱也會消失。

### Decision: D4 — 測試方式

**Choice**: 改寫 `nextjs-pickball/app/fonts.test.ts`（保留既有兩個 it 名稱，另加三個），新增 `nextjs-pickball/app/site-document.test.tsx`。縮排用 tab，與既有測試一致。

`nextjs-pickball/app/fonts.test.ts` 全文：

```ts
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { preload } = vi.hoisted(() => ({ preload: vi.fn() }));
vi.mock("react-dom", async (importOriginal) => ({
	...(await importOriginal<typeof import("react-dom")>()),
	preload,
}));

const WEB_ROOT = process.cwd();
const APP_DIR = join(WEB_ROOT, "app");
const SOURCE_DIRS = ["app", "components", "hooks", "i18n", "lib"];
const LATIN_RANGE_START = "U+0000-00FF";
const requireFromWeb = createRequire(join(WEB_ROOT, "package.json"));

interface FontFace {
	family: string;
	weight: string;
	display: string;
	file: string;
	unicodeRange: string;
	descriptors: Map<string, string>;
}

/** 讀出 @font-face 的各項描述；單元測試不經打包，直接解析樣式表文字。 */
function parseFontFaces(css: string): FontFace[] {
	return [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => {
		const descriptors = new Map(
			body
				.split(";")
				.filter((line) => line.includes(":"))
				.map((line) => {
					const separator = line.indexOf(":");
					return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()] as const;
				}),
		);
		return {
			family: (descriptors.get("font-family") ?? "").replace(/["']/g, ""),
			weight: descriptors.get("font-weight") ?? "",
			display: descriptors.get("font-display") ?? "",
			file: /url\(([^)]+)\)/.exec(descriptors.get("src") ?? "")?.[1] ?? "",
			unicodeRange: descriptors.get("unicode-range") ?? "",
			descriptors,
		};
	});
}

/** fonts.ts 從套件匯入的樣式表所宣告的 @font-face。 */
function readPackageFontFaces(): FontFace[] {
	const source = readFileSync(join(APP_DIR, "fonts.ts"), "utf-8");
	return [...source.matchAll(/^import "(@[^"]+\.css)";$/gm)].flatMap(([, specifier]) =>
		parseFontFaces(readFileSync(requireFromWeb.resolve(specifier), "utf-8")),
	);
}

function readFontsCss(): string {
	return readFileSync(join(APP_DIR, "fonts.css"), "utf-8");
}

describe("字型載入設定", () => {
	beforeEach(() => {
		preload.mockClear();
	});

	it("前端程式碼不從 Google 載入字型", () => {
		const offending = SOURCE_DIRS.flatMap((dir) =>
			readdirSync(join(WEB_ROOT, dir), { recursive: true, encoding: "utf-8" })
				.filter((file) => /\.(ts|tsx|css)$/.test(file) && !/\.test\.tsx?$/.test(file))
				.map((file) => join(dir, file)),
		).filter((file) =>
			/next\/font\/google|fonts\.(googleapis|gstatic)\.com/.test(readFileSync(join(WEB_ROOT, file), "utf-8")),
		);
		expect(offending).toEqual([]);
	});

	it("中文字型以單一可變字重載入", () => {
		const faces = readPackageFontFaces().filter((face) => face.family === "Noto Sans TC Variable");
		expect(faces.length).toBeGreaterThan(0);
		expect(new Set(faces.map((face) => face.file)).size).toBe(faces.length);
		expect([...new Set(faces.map((face) => face.weight))]).toEqual(["100 900"]);
	});

	it("三套字型的 CSS 變數名稱、字集與顯示方式不變", () => {
		// 少了這行匯入或變數不在 :root，<html> 就沒有這三個變數，全站會失去網頁字型
		expect(readFileSync(join(APP_DIR, "fonts.ts"), "utf-8")).toMatch(/^import "\.\/fonts\.css";$/m);
		const rootBlock = /:root\s*\{([^}]*)\}/.exec(readFontsCss())?.[1] ?? "";
		const variables = [...rootBlock.matchAll(/(--font-[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]);
		expect(Object.fromEntries(variables)).toEqual({
			"--font-noto-sans-tc": '"Noto Sans TC Variable", "Noto Sans TC Fallback"',
			"--font-bebas-neue": '"Bebas Neue", "Bebas Neue Fallback"',
			"--font-outfit": '"Outfit Variable", "Outfit Fallback"',
		});

		const faces = readPackageFontFaces();
		expect([...new Set(faces.map((face) => face.display))]).toEqual(["swap"]);
		// 家族名稱由套件決定，升級後改名會讓變數指向不存在的字型
		const latinFamilies = faces
			.filter((face) => face.unicodeRange.startsWith(LATIN_RANGE_START))
			.map((face) => face.family);
		expect(latinFamilies.sort()).toEqual(["Bebas Neue", "Noto Sans TC Variable", "Outfit Variable"]);
	});

	it("後備字型以 Arial 調整成網頁字型的度量", () => {
		const adjustments = parseFontFaces(readFontsCss()).map(({ family, descriptors }) => [
			family,
			...["src", "ascent-override", "descent-override", "line-gap-override", "size-adjust"].map((name) =>
				descriptors.get(name),
			),
		]);
		expect(adjustments).toEqual([
			["Noto Sans TC Fallback", 'local("Arial")', "110.73%", "27.49%", "0%", "104.76%"],
			["Bebas Neue Fallback", 'local("Arial")', "117.32%", "39.11%", "0%", "76.72%"],
			["Outfit Fallback", 'local("Arial")', "100.18%", "26.05%", "0%", "99.82%"],
		]);
	});

	it("預先載入三套字型宣告的拉丁字集檔案", async () => {
		const { preloadFonts } = await import("./fonts");
		preloadFonts();

		const latinFiles = readPackageFontFaces()
			.filter((face) => face.unicodeRange.startsWith(LATIN_RANGE_START))
			.map((face) => basename(face.file));
		expect(preload.mock.calls.map(([href]) => basename(href))).toEqual(latinFiles);
		expect(latinFiles).toHaveLength(3);
		for (const [, options] of preload.mock.calls) {
			expect(options).toEqual({ as: "font", type: "font/woff2", crossOrigin: "anonymous" });
		}
	});
});
```

`nextjs-pickball/app/site-document.test.tsx` 全文：

```tsx
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { preloadFonts } = vi.hoisted(() => ({ preloadFonts: vi.fn() }));
vi.mock("./fonts", () => ({ preloadFonts }));
vi.mock("./globals.css", () => ({}));
vi.mock("@/components/layout/SiteNavbar", () => ({ SiteNavbar: () => null }));
vi.mock("@/components/sync/LocalFallbackBanner", () => ({ LocalFallbackBanner: () => null }));

import { SiteDocument } from "./site-document";

describe("SiteDocument", () => {
	beforeEach(() => {
		preloadFonts.mockClear();
	});

	it("文件外殼預先載入字型且 html 不需要字型 class", async () => {
		const html = (await SiteDocument({ locale: "en", children: null })) as ReactElement<{ className: string }>;
		expect(preloadFonts).toHaveBeenCalledTimes(1);
		expect(html.props.className).toBe("antialiased");
	});
});
```

**Rationale**: 家族名稱與檔名由套件決定，測試直接讀安裝後的樣式表，升級時改名或拆檔會轉紅。propose 時已把 `fonts.test.ts` 的五個 it 以簡化的替身在 repo 外對真實套件檔案執行：新實作 5 項都通過，舊的 `fonts.ts` 5 項都失敗；兩個測試檔與 `fonts.ts` 以本專案的 tsconfig 檢查型別為 0 錯誤。**沒有以 vitest 執行過**；若因 vitest 環境差異失敗，修測試的讀取方式，不改斷言的內容。「三套字型的 CSS 變數名稱、字集與顯示方式不變」的前兩個斷言（匯入 `./fonts.css`、變數在 `:root`）是審查後補的 regression guard，見「審查處置」。

**Alternatives considered**:
- 新增 E2E 檢查字型請求：E2E 跑 dev server，preload 與雜湊檔名以 preview 驗收更接近正式站（C2）。
- 在單元測試攔截網路：建置行為不在單元測試範圍內，由 C1 確認。

### Decision: D5 — 文件與過時註解

**Choice**:

1. `nextjs-pickball/CLAUDE.md`「目錄約定」的 `app/` 一條：`` `fonts.ts`、 `` 改為 `` `fonts.ts`（字型套件與預先載入）、`fonts.css`（字型 CSS 變數與後備字型）、 ``。
2. `nextjs-pickball/CLAUDE.md`「專案規範提醒」中，以「新增字型時於 `app/fonts.ts` 透過 `next/font/google` 載入」開頭的那一條，整條改為下文。以這段開頭文字定位，不以位置定位：先合併的 `show-hero-before-hydration` 在它後面加了「減少動態：」一條，那一條與同節其他條都不動。這樣開頭的條目若不是恰好一條，停下回報。

   ```
   - 字型檔由 npm 套件（`@fontsource-variable/*`、`@fontsource/*`，`dependencies` 釘住確切版本）提供，在 `app/fonts.ts` 匯入樣式表，**不得**改回 `next/font/google`：它在建置與啟動 dev server 時即時下載約 110 個檔案，失敗就無法部署。新增字型時，CSS 變數與後備字型（Arial 加 `size-adjust` 等度量）寫在 `app/fonts.css`，並在 `app/globals.css` 的 `@theme inline` 註冊對應 `--font-*` 變數才能被 Tailwind `font-*` utility class 取用；首屏會用到的檔案加進 `fonts.ts` 的 `LATIN_FONT_HREFS`。中文字型只匯入可變字重的樣式表，不要匯入多個固定字重（字型 CSS 會變大數倍）。升級字型套件後跑 `app/fonts.test.ts`，並確認後備字型的度量仍相符
   ```
3. `nextjs-pickball/README.md` 專案結構的 `# Root Layout（含 next/font/google 三家族）` 改為 `# Root Layout（字型見 fonts.ts、fonts.css）`。
4. `nextjs-pickball/tests/e2e/i18n/navbar.spec.ts` 第 37 行註解的「Noto Sans 由 next/font 載入」與 `tests/e2e/specs/navbar-account-entry.spec.ts` 第 34 行的「Noto Sans TC 由 next/font 載入」，都改為「Noto Sans TC 以 font-display: swap 載入」；行內其餘文字與程式碼不動。

**Rationale**: 這幾處在本 change 後會變成錯誤敘述。

**Alternatives considered**:
- 一併修正 `.claude/agents/code-reviewer-readonly.md` 第 52 行：它要求在 `app/layout.tsx` 以 `next/font/google` 載入新增字型，改前就已過時，本 change 後與上述第 2 項直接衝突，日後派該 reviewer 會得到相反的意見。但它是 agent 設定，不在本 change 範圍內，由 tasks 4.10 告知使用者決定。`nextjs-expert.md` 只泛稱 `next/font` 的策略選擇，沒有衝突，不必處理。

## 指令驗收腳本

都不進 repo，由 coordinator 存到 `~/pickball-e2e-resume/`。

**`no-network.sb`（C1）**：macOS 沙箱設定，只允許連到 localhost。propose 時已確認：在其中 `curl https://fonts.googleapis.com/` 以 exit 7 失敗，連 `127.0.0.1` 正常。

```
(version 1)
(allow default)
(deny network-outbound)
(allow network-outbound (remote ip "localhost:*"))
(allow network-outbound (remote unix-socket))
```

**`font-selfhost-check.py`（C2）**：propose 時以改前產物架在本機測試過：指定舊家族名稱時全部 OK、exit 0；不指定時只有中文字型一項 FAIL。

```python
# 用法：python3 -I font-selfhost-check.py <preview 網址> [中文字型家族名稱]
import gzip, re, sys, urllib.error, urllib.parse, urllib.request
origin = sys.argv[1].rstrip("/")
noto = sys.argv[2] if len(sys.argv) > 2 else "Noto Sans TC Variable"
failed = False

def check(label, ok):
    global failed
    failed = failed or not ok
    print("OK  " if ok else "FAIL", label)

def get(url):
    try:
        response = urllib.request.urlopen(url)
    except urllib.error.HTTPError as error:
        response = error
    return response.status, dict((k.lower(), v) for k, v in response.headers.items()), response.read()

for path, status in (("/", 200), ("/en", 200), ("/no-such-page", 404)):
    code, _, body = get(origin + path)
    html = body.decode()
    links = [dict(re.findall(r'([\w-]+)="([^"]*)"', tag)) for tag in re.findall(r"<link [^>]*>", html)]
    preloads = [link["href"] for link in links if link.get("rel") == "preload" and link.get("as") == "font"]
    sheets = [link["href"] for link in links if link.get("rel") == "stylesheet"]
    css, size, zipped = "", 0, 0
    declared, faces = set(), []
    for href in sheets:
        sheet_url = urllib.parse.urljoin(origin, href)
        raw = get(sheet_url)[2]
        css, size, zipped = css + raw.decode(), size + len(raw), zipped + len(gzip.compress(raw, 9))
        for face in re.findall(r"@font-face\{(.*?)\}", raw.decode(), re.S):
            family = re.search(r"font-family:([^;]+)", face).group(1).strip("\"'")
            files = [urllib.parse.urlparse(urllib.parse.urljoin(sheet_url, url.strip("\"'"))).path for url in re.findall(r"url\(([^)]+)\)", face)]
            declared.update(files)
            faces.append((family, files[0] if files else None, re.search(r"font-weight:([^;]+)", face)))
    print(f"== {path} CSS {size} bytes, gzip {zipped}")
    check(f"狀態碼 {code}", code == status)
    # 404 頁逐次渲染，preload 只寫在 Link 標頭，在 preview 被中間件的 Link 標頭取代（改動前相同）
    if status == 200:
        check(f"字型 preload {len(preloads)} 個且不重複", len(preloads) == 3 == len(set(preloads)))
    check("preload 的網址都在 CSS 宣告的字型檔內", set(preloads) <= declared)
    check("HTML 與 CSS 不含 Google 字型網域", not re.search(r"fonts\.(googleapis|gstatic)\.com", html + css))
    rows = [face for face in faces if face[0] == noto]
    check(f"{noto} {len(rows)} 條 @font-face，每檔一條、字重 100 900", len(rows) > 0 and len({row[1] for row in rows}) == len(rows) and {row[2].group(1) for row in rows} == {"100 900"})
    check("三個後備字型都有宣告", {"Noto Sans TC Fallback", "Bebas Neue Fallback", "Outfit Fallback"} <= {face[0] for face in faces})
    for href in preloads:
        file_code, headers, _ = get(origin + href)
        check(f"{href} {file_code} {headers.get('cache-control')}", file_code == 200 and "immutable" in headers.get("cache-control", ""))
sys.exit(1 if failed else 0)
```

**C3** 沿用 `~/pickball-e2e-resume/font-weight-check.cjs`，只換家族名稱：

```bash
cd ~/pickball-e2e-resume
sed 's/Noto Sans TC\["/Noto Sans TC Variable["/' font-weight-check.cjs > font-weight-check-variable.cjs
grep -c 'Noto Sans TC Variable' font-weight-check-variable.cjs   # 必須為 1
```

## 使用者可見文案

無。不改 `messages/*.json`，無新增翻譯用語。

## 既有測試檔變動清單

| 檔案 | 變動 |
|---|---|
| `nextjs-pickball/app/fonts.test.ts` | 依 D4 全文改寫：原本檢查傳給 `next/font/google` 的選項，該 API 已不使用 |
| `nextjs-pickball/tests/e2e/i18n/navbar.spec.ts` | 只改第 37 行註解（D5） |
| `nextjs-pickball/tests/e2e/specs/navbar-account-entry.spec.ts` | 只改第 34 行註解（D5） |

其他既有測試因本 change 轉紅時停下回報，不得改測試遷就。

## Risks / Trade-offs

- [Risk] `new URL` 產生的網址與樣式表不同，同一個字型檔會下載兩次 → Mitigation: 原始碼顯示兩者由同一段邏輯命名；C2 逐頁確認 preload 網址都在樣式表內，不符就停下回報。
- [Risk] 套件的檔案多了 hinting，Windows 上小字的筆畫可能略有不同；macOS、iOS 忽略 hinting，Android 影響小 → Mitigation: 輪廓與字寬完全相同，不影響換行與版面；本機沒有 Windows 可驗證，列為未驗證。
- [Risk] `"Noto Sans TC"` 不再是網頁字型的名稱，`font-family` 清單中的同名項目會指向使用者裝置上安裝的字型 → Mitigation: 排在網頁字型之後，只在中文分片下載完成前或缺字時使用，與網頁字型同一家族，沒有壞處。
- [Risk] Bebas Neue 的樣式表同時列出 `.woff`，產物多兩個約 18 KB 的檔案 → Mitigation: 瀏覽器只下載第一個支援的 woff2，不影響訪客。
- [Risk] 樣式表變大 → Mitigation: 以改前產物模擬，中文字型 CSS 為 107,872 bytes（gzip 36,372，改前 104,699／37,389），Outfit 由 12 條減為 2 條；C2 記錄實測，合計 gzip 高於 55,000 時停下查明。
- [Risk] 沙箱建置因字型以外的連線而失敗 → Mitigation: 記錄失敗的目的地並查明；只有確認與字型無關才另外處理，不得直接視為通過。
- [Risk] 套件停止更新 → Mitigation: 版本已釘住，字型檔在 lockfile 內可重複安裝，不更新也能繼續使用。

## Migration Plan

- 部署：隨 `nextjs-pickball` 下一次部署生效，Workers Builds 依 lockfile 安裝新套件，不需 Dashboard 設定。push 由使用者執行。
- 回滾：`git revert` 對應 commit 後重新部署；字型檔名帶雜湊，不受長效快取影響。

## 審查處置

### 第 1 輪（2026-12-23）

| 級別 | 意見 | 查證 | 處置 |
|---|---|---|---|
| warning | 測試沒有驗證 `fonts.ts` 匯入 `fonts.css`，也沒有驗證變數定義在 `:root` | 成立：原測試直接讀 `fonts.css` 全文，兩者拿掉都不會失敗 | 採納：在同一個 it 補兩個斷言（regression guard，加入即綠），D4 定稿、delta spec、test-plan、tasks 2.4 同步。補上後暫時做這兩種改動，該 it 都會失敗。C2 腳本不另外檢查 `:root`，由單元測試守住即可 |
| suggestion | tasks 1.1 與 environment.md 的起點、基線記載與實際不符 | 成立：兩個前置分支都不是 `pre-develop` 的祖先；`git diff pre-develop` 列出 64 個檔案，本 change 為 21 個 | 採納：1.1 註明兩處偏離；environment.md 的 Base branch、起點條件、Setup commands 改為實際情況，並新增「比對範圍」；C4、C5 與 execution-plan 的比對指令改為 `git diff change/improve-quiz-answer-feedback-a11y...HEAD` |

### preview 驗收（2026-12-23）

C2 第 1 次只有「404 頁 preload 3 個」不符，實際為 0。以改動前的建置產物（`change/improve-quiz-answer-feedback-a11y`）重測，404 頁同樣是 0，不是本 change 造成：該頁逐次渲染，preload 走 `Link` 回應標頭，在 preview 只剩中間件的 hreflang `Link`。提案把 404 頁寫進要求是過度承諾，delta spec、test-plan 與檢查腳本改為只要求靜態預產的頁面；404 頁的字型仍由樣式表載入，只是晚一點開始下載。

## Open Questions

（無；apply 階段的阻礙記在此處）
