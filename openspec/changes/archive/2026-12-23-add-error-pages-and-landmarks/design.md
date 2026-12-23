# Design: add-error-pages-and-landmarks

路徑除另註明外皆在 `nextjs-pickball/` 下。

## Context

查證結果（2026-12-23，`change/fix-mobile-blocked-controls` 的程式碼）：

| # | 現況 | 影響 |
|---|---|---|
| 1 | `app/` 下沒有 `error.tsx`、`global-error.tsx` | 出錯時由 Next 內建畫面接手，內容固定為英文 |
| 2 | Next 16.2.9 的錯誤元件收到 `error`、`reset`、`unstable_retry`。`unstable_retry` 會重新向伺服器取得內容再繪製；`reset` 只清掉錯誤狀態（`error-boundary.js`） | 使用 `unstable_retry` |
| 3 | 錯誤邊界只在路徑改變時自動清除 | 首頁出錯時按站內 `Link` 回 `/`，路徑沒變，畫面不會恢復 |
| 4 | `global-error` 是 client 元件，隨每一頁送出 | 不可匯入 `messages/*.json`（兩檔共約 109KB） |
| 5 | `app/[locale]/page.tsx`、`live/page.tsx` 外層是 `div`；`scoreboard/page.tsx` 直接輸出 `<Scoreboard>`，元件內有三種畫面（一般、場次失效、資料等待），都沒有 `main` 與 `h1` | 包在 page 一次解決三種畫面 |
| 6 | `login/page.tsx` 有 `main`；`LoginForm` 載入中回傳 `null` | `h1` 放在 page，不放表單內 |
| 7 | `/live` 以網址錨點存放分享碼並監聽 `hashchange` | 跳到主要內容不可改變錨點 |
| 8 | `SiteNavbar` 的品牌文字在 `md`（英文 `lg`）以下是 `display: none`，連結只剩裝飾用的 16×16px 符號 | 連結沒有名稱 |
| 9 | 對戰分配的 `pt-14` 在 layout，不在 `main` 上；其他頁的上內距在 `main` 自己 | 捲到 `main` 開頭時要另外扣掉導覽列高度 |

## Goals / Non-Goals

**Goals**：出錯時看得懂、能重試、能離開；每頁有正確的 `main` 與 `h1`；鍵盤能跳過導覽列；標誌有名稱、好點。

**Non-Goals**：錯誤回報服務、`loading.tsx`、改 404、改首頁標題層級、改導覽列排版、`/health` 的 `h1`、對戰分配頁等待畫面的 `h1`。

## Decisions

### D1：兩個錯誤頁共用 `ErrorPanel`

**Choice**：新增 `components/layout/ErrorPanel.tsx`：

```tsx
"use client";

import { Button } from "@/components/ui/button";

interface ErrorPanelProps {
	title: string;
	description: string;
	retryLabel: string;
	backHomeLabel: string;
	/** 已含語系前綴的首頁網址 */
	homeHref: string;
	/** 一頁只能有一個 h1；全站錯誤頁的第二個語系用 h2 */
	heading?: "h1" | "h2";
	onRetry: () => void;
}

// 首頁連結刻意用原生 <a> 整頁載入：錯誤畫面只在路徑改變時清除，首頁自己出錯時，
// 站內換頁回到同一個路徑不會恢復；整頁載入也會重建壞掉的前端狀態。
export function ErrorPanel({
	title,
	description,
	retryLabel,
	backHomeLabel,
	homeHref,
	heading: Heading = "h1",
	onRetry,
}: ErrorPanelProps) {
	return (
		<>
			<Heading className="font-outfit text-3xl font-bold tracking-tight">{title}</Heading>
			<p className="mt-2 text-muted-foreground">{description}</p>
			<div className="mt-8 flex flex-wrap gap-3">
				<Button type="button" onClick={onRetry}>
					{retryLabel}
				</Button>
				<Button asChild variant="outline">
					<a href={homeHref}>{backHomeLabel}</a>
				</Button>
			</div>
		</>
	);
}
```

首頁網址由 `@/i18n/navigation` 的 `getPathname({ locale, href: "/" })` 產生，不寫死路徑，符合 `i18n`「站內導覽保留目前語系」，做法與語系切換鈕相同。

**Rationale**：同樣的標題、說明與兩顆按鈕會出現三次（頁面錯誤頁一次、全站錯誤頁兩次）。

**Alternatives considered**：用 `Link` 回首頁——首頁出錯時按了沒反應（Context 第 3 列）。

### D2：頁面錯誤頁 `app/[locale]/error.tsx`

**Choice**：

```tsx
"use client";

import { useLocale, useTranslations } from "next-intl";

import { ErrorPanel } from "@/components/layout/ErrorPanel";
import { getPathname } from "@/i18n/navigation";

interface PageErrorProps {
	/** 重新向伺服器取得這一頁並重繪；reset 只清掉錯誤狀態，資料造成的錯誤會立刻再發生 */
	unstable_retry: () => void;
}

// 渲染在 app/site-document.tsx 的 shell provider 之下、各頁自己的 provider 之外，文案因此登記在 shell。
export default function PageError({ unstable_retry }: PageErrorProps) {
	const t = useTranslations("errorPage");
	const locale = useLocale();

	return (
		<main className="min-h-screen bg-background pt-(--site-nav-h)">
			<div className="mx-auto max-w-[640px] px-6 py-12">
				<ErrorPanel
					title={t("title")}
					description={t("description")}
					retryLabel={t("retry")}
					backHomeLabel={t("backHome")}
					homeHref={getPathname({ locale, href: "/" })}
					onRetry={unstable_retry}
				/>
			</div>
		</main>
	);
}
```

`i18n/client-namespaces.ts` 的 `shell` 改為 `["navbar", "account", "localFallback", "errorPage"]`，上一行註解改為「文件外殼內的 client 元件，以及頁面錯誤頁」。

不讀 `error`：訊息對訪客沒有意義，也可能含內部資訊；React 與 Next 已把錯誤印到 console。分頁標題沿用原頁面，因為錯誤頁不支援 metadata。

**Alternatives considered**：每個區段各放一個 `error.tsx`——目前沒有區段需要不同的內容。

### D3：全站錯誤頁 `app/global-error.tsx`

**Choice**：

```tsx
"use client";

import "./fonts";
import "./globals.css";

import { ErrorPanel } from "@/components/layout/ErrorPanel";
import { htmlLangOf } from "@/i18n/html-lang";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import copies from "./global-error-messages.json";

interface GlobalErrorProps {
	unstable_retry: () => void;
}

// 文件外殼（含導覽列與翻譯 provider）自己出錯時的最後一道畫面，會取代整份文件。
// 此時拿不到翻譯與語系，所以兩個語系都列出；文案放在獨立的小檔，
// 因為這個元件隨每一頁送出，匯入整份翻譯檔會讓每一頁都多背兩份翻譯。
export default function GlobalError({ unstable_retry }: GlobalErrorProps) {
	return (
		<html lang={htmlLangOf(routing.defaultLocale)} className="antialiased">
			<body>
				<title>{`${copies["zh-TW"].title} | ${copies.en.title}`}</title>
				<main className="mx-auto flex min-h-screen max-w-[640px] flex-col justify-center gap-12 px-6 py-12">
					{routing.locales.map((locale, index) => (
						<section key={locale} lang={htmlLangOf(locale)}>
							<ErrorPanel
								title={copies[locale].title}
								description={copies[locale].description}
								retryLabel={copies[locale].retry}
								backHomeLabel={copies[locale].backHome}
								homeHref={getPathname({ locale, href: "/" })}
								heading={index === 0 ? "h1" : "h2"}
								onRetry={unstable_retry}
							/>
						</section>
					))}
				</main>
			</body>
		</html>
	);
}
```

`app/global-error-messages.json` 的頂層 key 為 `zh-TW`、`en`，值與兩個翻譯檔的 `errorPage` 逐字相同，由單元測試守住。匯入 `./fonts` 是為了字型的 CSS 變數：`globals.css` 的 `font-family` 用到它，變數不存在時整條宣告會失效。

**Rationale**：寫死漢字的守門只掃 `.ts`／`.tsx`，JSON 不必加進允許清單，`hardcoded-han-final.test.ts` 不變。

**Alternatives considered**：
- 匯入 `messages/*.json`：每一頁多約 109KB（壓縮前）。
- 以網址判斷語系：在最後一道畫面多放一段可能失敗的邏輯，換到的只是少顯示一個語系。

### D4：各頁的 `main` 與 `h1`

**Choice**：

| 檔案 | 修改 |
|---|---|
| `app/[locale]/page.tsx` | 最外層 `<div className="min-h-screen bg-background text-foreground">` 改為 `<main …>`，class 不變 |
| `app/[locale]/live/page.tsx` | 最外層 `<div className="min-h-screen bg-background pt-14">` 改為 `<main …>`，class 不變 |
| `app/[locale]/scoreboard/page.tsx` | provider 內以 `<main>` 包住 `<h1 className="sr-only">{t("links.scoreboard")}</h1>` 與既有的 `<Scoreboard …/>`；`const t = await getTranslations("navbar")` |
| `app/[locale]/login/page.tsx` | `<div className="mx-auto flex max-w-sm …">` 之前加 `<h1 className="sr-only">{t("signIn")}</h1>`；`const t = await getTranslations("account")` |
| `app/[locale]/tour/page.tsx` | `<TourShell>` 的第一個子元素加 `<h1 className="sr-only">{t("heading")}</h1>`；`const t = await getTranslations("tour")` |

計分板的 `main` 加一行註解：「main 不設高度與內距：Scoreboard 自己鎖高，任何額外高度都會產生捲軸。」

**Rationale**：`sr-only` 是絕對定位、1×1px，不占計分板的高度，也不影響 `/tour` 的停靠捲動。計分板與登入重用既有文字，和導覽列的說法一致。

首頁頁尾移進 `main` 後不再是獨立的地標：它只有一行免責說明，屬於頁面內容，刻意接受。

**Alternatives considered**：把六段的第一個 `h2` 升成 `h1`——它是第一段的標題，不是整頁的標題。

### D5：跳到主要內容

**Choice**：新增 `components/layout/SkipToContentLink.tsx`：

```tsx
"use client";

import type { MouseEvent } from "react";
import { useTranslations } from "next-intl";

/** JavaScript 停用時的跳轉目標；app/site-document.tsx 在頁面內容之前放這個錨點。 */
export const CONTENT_ANCHOR_ID = "main-content";

// 鍵盤使用者的第一個停留點。平時只供報讀器讀取，取得焦點才顯示，層級高於導覽列（z-110）、低於對話框（z-130）。
export function SkipToContentLink() {
	const t = useTranslations("navbar");

	const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
		const main = document.querySelector("main");
		if (!main) return;
		// 不讓瀏覽器改網址的錨點：/live 以錨點存放分享碼，改掉會變成「連結無法使用」。
		event.preventDefault();
		main.tabIndex = -1;
		main.focus({ preventScroll: true });
		main.scrollIntoView({ block: "start" });
	};

	return (
		<a
			href={`#${CONTENT_ANCHOR_ID}`}
			onClick={onClick}
			data-print="hide"
			className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[120] focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-foreground focus:shadow-md"
		>
			{t("skipToContent")}
		</a>
	);
}
```

審查後把 `CONTENT_ANCHOR_ID` 移到 `components/layout/content-anchor.ts`（沒有 `"use client"`）：由伺服器元件匯入 client 模組的常數，拿到的是參照而不是字串。

`app/site-document.tsx`：`<SkipToContentLink />` 放在 `<SiteNavbar />` 之前；`<LocalFallbackBanner />` 之後、`<ViewTransition>` 之前放 `<div id={CONTENT_ANCHOR_ID} />`。

`app/globals.css` 的 `@layer base` 內，接在 `:focus-visible` 規則之後：

```css
  /* 「跳到主要內容」把焦點移到 main：停在固定導覽列下方；main 不是可操作的元素，不畫焦點框。 */
  main {
    scroll-margin-top: var(--site-nav-h);
  }
  main[tabindex="-1"]:focus {
    outline: none;
  }
```

列印時以既有的 `data-print="hide"` 隱藏，符合 `visual-export`「列印樣式集中於 `globals.css` 並以 `data-print` 選取」。

**Rationale**：`main` 由各頁自己輸出，在按下時才找，不必每一頁都加 id。已以 Tailwind 4.3.0 編譯確認 `focus:fixed`、`focus:px-4` 排在 `focus:not-sr-only` 之後，會蓋過它的 `position: static` 與 `padding: 0`。

**Alternatives considered**：每個 `main` 加 `id` 並使用一般錨點連結——會改掉 `/live` 的分享碼，也要改 12 個檔案。

### D6：標誌連結

**Choice**：`components/layout/SiteNavbar.tsx` 的標誌 `Link`：

- 加 `aria-label={t("brand")}`
- class 在 `inline-flex` 之前加 `relative before:absolute before:-inset-y-3.5 before:-left-4 before:-right-1`
- 上方加註解：「窄螢幕只剩 16px 的符號：名稱改由 aria-label 提供；點擊範圍以偽元素外擴，左側到視窗邊緣、右側只到與導覽連結之間的 4px 間距，不影響排版。」

窄螢幕的範圍為寬 16＋16＋4＝36px、高 16＋28＝44px，都在 56px 高的導覽列內。

**Alternatives considered**：加 `padding`——375px 寬的英文導覽列沒有剩餘寬度，會把最後一個項目推出視窗。

### D7：文案

`messages/zh-TW.json`、`messages/en.json` 新增 6 個 key。新的頂層 namespace `errorPage` 放在 `notFound` 之後；`app/global-error-messages.json` 的內容相同。

| key | zh-TW | en |
|---|---|---|
| `errorPage.title` | 這個頁面出了點問題 | Something went wrong |
| `errorPage.description` | 內容沒有載入成功。請重試一次；如果還是不行，請回首頁再進來。 | This page didn't load. Try again, or go back to the home page if it keeps happening. |
| `errorPage.retry` | 重試 | Try again |
| `errorPage.backHome` | 回首頁 | Back to home |
| `navbar.skipToContent` | 跳到主要內容 | Skip to main content |
| `tour.heading` | 匹克球互動體驗 | Interactive pickleball tour |

**新增翻譯用語**（合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」）：

| 中文 | English | 備註 |
|---|---|---|
| 跳到主要內容 | Skip to main content | 鍵盤與報讀器用的連結 |
| 出了點問題 | Something went wrong | 錯誤頁標題 |
| 匹克球互動體驗 | Interactive pickleball tour | `/tour` 僅供報讀器的 h1；頁面標題仍為 Interactive Tour |

### D8：文件

`nextjs-pickball/CLAUDE.md` 改兩處：

- 「client namespace」一條的 `shell` 成員加入 `errorPage`。
- 「架構總覽」的路由清單之後加一條：「**頁面結構與錯誤頁**：每個公開頁恰有一個 `main` 與一個 `h1`，沒有可見大標題時用 `sr-only` 的 `h1`；由 `tests/e2e/i18n/page-structure.spec.ts` 對網站地圖的每一頁檢查，新增公開頁會自動納入。頁面出錯由 `app/[locale]/error.tsx` 處理，文件外殼出錯由 `app/global-error.tsx` 處理；後者的文案在 `app/global-error-messages.json`，改 `errorPage` 時兩邊一起改（單元測試會比對），不得在該檔匯入 `messages/*.json`。」

### D9：E2E 如何製造錯誤

**Choice**：`tests/e2e/i18n/error-pages.spec.ts` 以 `page.addInitScript` 覆寫瀏覽器 API，由 `window` 上的旗標控制是否丟錯。產品程式碼不加測試用的開關。

```ts
type BrokenWindow = Window & { __e2eBroken?: boolean };

// 計分板以這個查詢判斷橫直向（hooks/useOrientation.ts），只有該頁使用，丟錯會進入頁面錯誤頁
async function breakOrientationQuery(page: Page): Promise<void> {
	await page.addInitScript(() => {
		const target = window as BrokenWindow;
		target.__e2eBroken = true;
		const original = window.matchMedia.bind(window);
		window.matchMedia = (query: string) => {
			if (target.__e2eBroken && query === "(orientation: landscape)") {
				throw new Error("e2e: simulated page error");
			}
			return original(query);
		};
	});
}

// 導覽列以這個 API 讀取自己的高度（lib/navHeight.ts），丟錯會進入全站錯誤頁
async function breakRootComputedStyle(page: Page): Promise<void> {
	await page.addInitScript(() => {
		const target = window as BrokenWindow;
		target.__e2eBroken = true;
		const original = window.getComputedStyle.bind(window);
		window.getComputedStyle = (element: Element, pseudo?: string | null) => {
			if (target.__e2eBroken && element === document.documentElement) {
				throw new Error("e2e: simulated shell error");
			}
			return original(element, pseudo);
		};
	});
}
```

導覽列出錯的 test 開 `/en/quiz`，不用首頁：首頁的 `TocBar` 也呼叫同一個 API，會有兩個錯誤來源。

恢復：`page.evaluate(() => { (window as BrokenWindow).__e2eBroken = false; })`。開發模式的除錯視窗會蓋在頁面上，所以按鈕以 `dispatchEvent("click")` 觸發。這兩個 test 必然產生 console 錯誤，不收集 console。

**Rationale**：Next 15.2 起開發模式也會渲染 `global-error`，因此不必另起正式伺服器。真實畫面在 tasks 7.7 以 preview 目視。

### D10：`/foo.txt` 與不存在的類型代號在開發伺服器回 500，是複本放在 `/tmp` 造成的

**現象**：不經中間件的不存在網址（如 `/foo.txt`）與 `/quiz/type/<不存在的代號>`，`next dev` 回 500；`main` 也有，正式建置一律 404。受影響的是 `player-type-quiz.spec.ts`「不存在的型別代號顯示 404 頁」與 `routing.spec.ts`「不經語系路由的非法語系網址回 404，SSR HTML 為完整中文 404 頁」。起初以為是偶發，對照後發現在 `/tmp/pickball-gate` 幾乎必定發生（類型頁 18／18 次）。

**原因**：`[locale]/layout.tsx` 設 `dynamicParams = false`，參數不在清單時 Next 丟出 `NoFallbackError`，由 `router-server.js` 以 `instanceof` 接住後改走 `global-not-found`。記錄模組載入後看到：專案位於 `/private/tmp` 時，同一個 `no-fallback-error.external.js` 以 `node_modules/next/…` 與 `node_modules/.pnpm/next@…/…` 兩個路徑各載入一份，兩份類別不相等，錯誤沒有被接住。同一份程式放在家目錄時只載入一份，冷啟動 2 次都回 404；404 類 E2E 在家目錄的複本重跑，500 完全消失。Next 為何只在該位置以連結路徑解析，沒有再往下查。

**Choice**：不改產品、不放寬測試；E2E 複本不放在 `/tmp` 下。

**Alternatives considered**：
- 拿掉 `dynamicParams = false`：正式建置會改由 `[locale]` 處理非法語系，為了開發環境的問題改動正常的正式行為。
- 讓中間件也處理帶副檔名的網址：靜態檔會一起進入語系轉寫。

### 授權修改的既有測試

只能依下表修改；其他既有測試轉紅時停下回報。

| 檔案 | 修改 | 依據 |
|---|---|---|
| `components/layout/SiteNavbar.test.tsx` | 新增 1 個 it | D6 |
| `components/layout/SiteNavbar.en.test.tsx` | 新增 1 個 it | D6 |
| `app/site-document.test.tsx` | 新增 1 個 it | D5 |
| `app/[locale]/tour/__snapshots__/page.zh-text.test.tsx.snap` | 以 `-u` 更新：`text` 在「跳過 →」之後、`blocks` 在「跳過 →」項目之後，各多出「匹克球互動體驗」 | D4 |
| `tests/e2e/i18n/matchmaker-data.spec.ts` | 只改 `findOverflowingControls` 的量測方式：D6 的偽元素讓標誌的 `scrollWidth` 變成 20（16＋右側外擴 4），被誤判為文字溢出；量測時先移除標誌的偽元素，斷言不動 | D6 |

預期不改即綠：`app/[locale]/page.zh-text.test.tsx`（只看 `container.firstElementChild`，換標籤不影響）、`page.en.test.tsx`、`i18n/client-namespaces*.test.ts`、`messages/messages.test.ts`、寫死漢字與 emoji 守門、`components/tour/**`、`components/scoreboard/**`。

### TDD 分層與預期紅燈

| 檔案 | 新 it | 預期紅燈 |
|---|---|---|
| `app/[locale]/error.test.tsx`（新） | 3 | 整檔失敗（`./error` 不存在，0 個 it 執行） |
| `app/global-error.test.tsx`（新） | 3 | 整檔失敗（`./global-error` 不存在，0 個 it 執行） |
| `i18n/client-namespaces-shell.test.ts`（新） | 1 | 1 failed |
| `app/[locale]/page-structure.test.tsx`（新） | 6 | 6 failed |
| `components/layout/SkipToContentLink.test.tsx`（新） | 2 | 整檔失敗（元件不存在，0 個 it 執行） |
| `app/site-document.test.tsx` | 1 | 整檔失敗（匯入的元件不存在；既有 1 個 it 也不執行） |
| `components/layout/SiteNavbar.test.tsx` | 1 | 1 failed，既有全過 |
| `components/layout/SiteNavbar.en.test.tsx` | 1 | 1 failed，既有全過 |

共 18 個新 it，全部是真紅燈。`app/globals.css` 的規則與 class 屬樣式，由 E2E 驗收；E2E 不走紅燈流程（專案慣例），檔案在實作期間寫好、合併前才執行。

### D11：審查處置

2026-12-23 獨立審查：warning 2、suggestion 6，除 S6 外全部採納。

- W1：「回首頁」整頁載入沒有測試守住 → E2E 實際點擊並檢查 `window` 標記已消失，delta 補一個 Scenario。
- W2：E2E 可能只驗到伺服器輸出 → 先等 React 接管，`/live` 等「連結無法使用」，`main` 最後才數。
- S1：單元測試抓不到漏設 `tabindex` → 補斷言。
- S2：錨點常數放在 client 模組 → 移到 `content-anchor.ts`，E2E 另查伺服器 HTML 含 `id="main-content"`。
- S4：`main` 的焦點框與捲動位置沒有測試 → E2E 加 `/matchmaker/data` 先捲到底的情形，並檢查 `outline-style`。
- S5：E2E 網址手抄 → 改由 `/sitemap.xml` 取得，新增公開頁自動納入。
- S7：首頁頁尾不再是地標 → 刻意接受，見 D4。
- S6（不改）：開發模式若剛好在恢復與重試之間收到熱更新，全站錯誤頁的 E2E 會誤判失敗。機率低、只會假失敗；gate 遇到時單獨重跑，真的不穩再把狀態改記在 `sessionStorage`。

## Risks / Trade-offs

- [Risk] 開發模式下 `global-error` 的行為與正式建置不同 → Mitigation：E2E 只驗文字、連結與恢復；preview 目視真實畫面。若 dev 無法穩定觸發，依 execution-plan 的 Escalation 處理。
- [Risk] `unstable_retry` 是尚未穩定的 API，升級 Next 時可能改名 → Mitigation：只在兩個檔案使用；兩支單元測試與型別檢查會在改名時失敗。
- [Risk] 每一頁多送一份錯誤文案（約 0.3KB）與全站錯誤頁的程式 → 可接受。
- [Risk] 計分板外多一層 `main` 影響零捲動 → Mitigation：`main` 沒有任何樣式；既有零捲動 E2E 把關。
- [Risk] 以 `aria-label` 覆蓋連結文字 → 名稱與可見文字相同，語音操作仍可用。
- [Risk] 伺服器完全無法產生頁面時，訪客看到的仍是 Next 或 Cloudflare 的英文畫面 → 不處理；本 change 涵蓋的是頁面已送達或仍可渲染的錯誤。
- [Trade-off] 「跳到主要內容」在 Safari 預設不會被 Tab 選到（系統設定所致），與站內其他連結相同。

## Migration Plan

純前端，沒有資料變更。部署後即生效；回復時還原合併 commit 即可。

## Open Questions

無。
