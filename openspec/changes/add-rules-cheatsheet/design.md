# Design: add-rules-cheatsheet

## Context

- 規則內容已在 `guide` namespace 與 `data/guide/shotTerms{,.en}.ts`，並由主 spec「指南的規則敘述與 2026 USA Pickleball 規則書一致」固定不得再出現的錯誤說法。
- 公開頁登記在 `i18n/seo.ts` 的 `PUBLIC_PATHS`，網站地圖與主要網址由它產生；`tests/e2e/i18n/page-structure.spec.ts` 取自網站地圖，自動檢查新頁恰有一個 `main` 與 `h1`。
- 列印樣式集中在 `app/globals.css`，以 `data-print` 屬性選取，不用 Tailwind 的 `print:`。`[data-print="hide"]` 列印時隱藏。
- `lib/matchmaker/print-guard.ts` 的 `requestPrint(printer)` 判定列印是否被擋；`lib/live-board/qr.ts` 的 `qrMatrix(text)` 接受任意文字。

## Goals / Non-Goals

**Goals**：一頁複習完主要規則；印成一張紙；瀏覽器端只多一顆按鈕的程式。

**Non-Goals**：見 proposal「不做」。

## Decisions

### D1：整頁由伺服器渲染，只有列印按鈕是 client 元件

`app/[locale]/cheatsheet/page.tsx`：

```tsx
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageQrCode } from "@/components/cheatsheet/PageQrCode";
import { PrintButton } from "@/components/cheatsheet/PrintButton";
import { getGuideData } from "@/data/guide/guide-data";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/i18n/page-metadata";
import type { Locale } from "@/i18n/routing";
import { absoluteUrlFor, canonicalFor } from "@/i18n/seo";

interface CheatsheetPageProps {
	params: Promise<{ locale: Locale }>;
}

// anchor 為首頁指南的段落 id；雙彈跳規則與常見犯規在指南中是同一段
const SECTIONS = [
	{ title: "courtTitle", anchor: "court", items: ["courtSize", "courtNet", "courtKitchen", "courtLines"] },
	{
		title: "serveTitle",
		anchor: "serve",
		items: ["serveTarget", "serveFeet", "serveVolley", "serveDrop", "serveRotation", "serveSides"],
	},
	{
		title: "scoringTitle",
		anchor: "scoring",
		items: ["scoringPoint", "scoringDoubles", "scoringSingles", "scoringRally"],
	},
	{ title: "bounceTitle", anchor: "fouls", items: ["bounceReturn", "bounceThird", "bounceAfter"] },
	{
		title: "kitchenTitle",
		anchor: "kitchen",
		items: ["kitchenEnter", "kitchenReach", "kitchenVolley", "kitchenMomentum", "kitchenExit"],
	},
	{ title: "faultsTitle", anchor: "fouls", items: ["faultsOut", "faultsTouch", "faultsCall", "faultsResult"] },
] as const;

export async function generateMetadata({ params }: CheatsheetPageProps): Promise<Metadata> {
	const { locale } = await params;
	return pageMetadata(locale, "cheatsheet", { alternates: canonicalFor(locale, "/cheatsheet") });
}

export default async function CheatsheetPage({ params }: CheatsheetPageProps) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "cheatsheet" });
	const { shotTerms } = getGuideData(locale);
	const url = absoluteUrlFor(locale, "/cheatsheet");

	const moreLink = (anchor: string, topic: string) => (
		<Link
			href={`/#${anchor}`}
			transitionTypes={["nav-back"]}
			data-print="hide"
			className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
		>
			{t("more", { topic })}
		</Link>
	);

	return (
		<main data-print="cheatsheet" className="min-h-screen bg-background pt-14">
			<div data-print="cheatsheet-body" className="mx-auto max-w-[960px] px-6 py-12">
				<div data-print="cheatsheet-header">
					<div>
						<h1 className="font-outfit text-3xl font-bold tracking-tight">{t("heading")}</h1>
						<p className="mt-2 text-muted-foreground">{t("intro")}</p>
						{/* 網址與 QR code 只在紙本出現：貼在球場時，掃描就能回到這一頁 */}
						<p data-print="cheatsheet-source">{url}</p>
						<PrintButton label={t("print")} blockedMessage={t("printBlocked")} />
					</div>
					<div data-print="cheatsheet-source">
						<PageQrCode url={url} label={t("qrLabel")} />
					</div>
				</div>

				<div data-print="cheatsheet-columns" className="mt-8 gap-10 leading-relaxed md:columns-2">
					{SECTIONS.map(({ title, anchor, items }) => (
						<section key={title} className="mb-6 break-inside-avoid">
							<h2 className="border-b pb-1 text-lg font-bold">{t(title)}</h2>
							<ul className="mt-2 list-disc space-y-1 pl-5">
								{items.map((item) => (
									<li key={item}>{t(item)}</li>
								))}
							</ul>
							{moreLink(anchor, t(title))}
						</section>
					))}
					{/* 術語較長，允許跨欄，兩欄才會等高 */}
					<section className="mb-6">
						<h2 className="border-b pb-1 text-lg font-bold">{t("shotsTitle")}</h2>
						<dl className="mt-2 space-y-1">
							{shotTerms.map((term) => (
								<div key={term.english} className="break-inside-avoid">
									<dt className="inline font-semibold">
										{term.english}
										{"chinese" in term && ` ${term.chinese}`}
									</dt>
									<dd className="ml-2 inline">{term.description}</dd>
								</div>
							))}
						</dl>
						{moreLink("shots", t("shotsTitle"))}
					</section>
				</div>
			</div>
		</main>
	);
}
```

按鈕的文字以 prop 傳入，不登記 client namespace。`components/cheatsheet/PrintButton.tsx`：

```tsx
"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requestPrint } from "@/lib/matchmaker/print-guard";

interface PrintButtonProps {
	label: string;
	blockedMessage: string;
	/** 列印函式；省略時使用瀏覽器的列印。 */
	printer?: unknown;
}

/** 文案由 server 元件傳入，這一頁就不必為一顆按鈕把翻譯送到瀏覽器。 */
export function PrintButton({ label, blockedMessage, printer }: PrintButtonProps) {
	const [isBlocked, setIsBlocked] = useState(false);

	function handleClick() {
		const print = printer === undefined ? window.print?.bind(window) : printer;
		setIsBlocked(!requestPrint(print).ok);
	}

	return (
		<div data-print="hide" className="mt-4">
			<Button variant="outline" className="h-11" onClick={handleClick}>
				<Printer aria-hidden="true" />
				{label}
			</Button>
			<p role="status" className="min-h-6 pt-1 text-sm text-destructive">
				{isBlocked && blockedMessage}
			</p>
		</div>
	);
}
```

**Alternatives considered**：沿用 `ExportActions`——它綁定對戰資料與匯出圖片。以 `<details>` 收合各區塊——列印時收合的內容印不出來，也多一次點擊。

### D2：QR code 在伺服器端產生

`components/cheatsheet/PageQrCode.tsx`：

```tsx
import { qrMatrix } from "@/lib/live-board/qr";

interface PageQrCodeProps {
	url: string;
	label: string;
}

/** 在伺服器端產生的 QR code，合成單一路徑以減少 HTML 大小；矩陣已含靜區。 */
export function PageQrCode({ url, label }: PageQrCodeProps) {
	const matrix = qrMatrix(url);
	const size = matrix.length;
	const path = matrix
		.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")))
		.join("");

	return (
		<svg role="img" aria-label={label} viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className="size-24">
			<rect width={size} height={size} fill="#ffffff" />
			<path d={path} fill="#000000" />
		</svg>
	);
}
```

內容為正式站網址（`absoluteUrlFor`），不取目前網址：靜態頁沒有請求網址，印出來的紙也應該指向正式站。

**Alternatives considered**：重用 `LiveShareQr`——它是 client 元件，標籤綁定即時看板，且每格一個 `<rect>`，放進靜態 HTML 會多出數百個元素。

### D3：列印為一張紙

`[data-print="cheatsheet-source"] { display: none; }` 放在 `[data-print="sheet"]` 的螢幕規則之後；`@media print` 區塊末尾加入：

```css
  /* 規則速查表：印成一張紙。欄數與字級固定，不受紙張寬度對應的斷點影響。 */
  body:has([data-print="cheatsheet"]) > header {
    display: none !important;
  }
  [data-print="cheatsheet"],
  [data-print="cheatsheet-body"] {
    min-height: 0;
    max-width: none;
    padding: 0;
  }
  [data-print="cheatsheet-columns"] {
    columns: 2;
    margin-top: 0.75rem;
    font-size: 0.75rem;
    /* 行高與間距以英文版在 Letter 也印成一頁為準；Letter 比 A4 矮約 18mm */
    line-height: 1.35;
  }
  [data-print="cheatsheet-columns"] > section {
    margin-bottom: 0.5rem;
  }
  [data-print="cheatsheet-columns"] :is(ul, dl) {
    margin-top: 0.25rem;
  }
  [data-print="cheatsheet-columns"] :is(li, dl > div) {
    margin-block: 0.125rem;
  }
  [data-print="cheatsheet-columns"] h2 {
    font-size: 0.875rem;
  }
  /* QR code 放在標題右側而不是頁尾：放在頁尾會多占一列，英文版因此變成兩張紙。 */
  [data-print="cheatsheet-header"] {
    display: flex;
    justify-content: space-between;
    gap: 1.5rem;
    font-size: 0.75rem;
  }
  [data-print="cheatsheet-source"] {
    display: block;
  }
```

字級 12px 在 A4 與 Letter、邊界 1cm 時都放得進一頁，由 E2E 以 `page.pdf` 實際計算頁數。QR code 若放在頁尾會多占一列，英文版因此變成兩張（審查實測），所以放在標題右側。使用者把字放大或邊界調寬時可能變成兩頁，內容仍完整。

### D4：公開頁登記與入口

- `i18n/seo.ts` 的 `PUBLIC_PATHS` 在 `"/quiz/score-call"` 之後加 `"/cheatsheet"`；`i18n/page-metadata.ts` 的 `PageNamespace` 加 `"cheatsheet"`。
- `app/[locale]/page.tsx`：`PartDivider num="01"` 之後的容器內、`<CourtSection />` 之前加：

```tsx
<p data-print="hide" className="pt-10">
	<Link
		href="/cheatsheet"
		transitionTypes={["nav-forward"]}
		className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
	>
		{tCheatsheet("entryLink")}
	</Link>
</p>
```

  `tCheatsheet` 為 `await getTranslations("cheatsheet")`。放在指南開頭而不是首屏：首屏在 375×667 已沒有多餘高度，再加一行會把主要按鈕往下推。

### D5：文件

`CLAUDE.md`「架構總覽」路由清單加一條：「`/cheatsheet` — **規則速查表**：伺服器渲染，文案在 `cheatsheet` namespace，擊球術語取自 `data/guide/shotTerms`。內容濃縮自首頁指南，**改指南的規則時要同步檢查這一頁**；列印要維持一張 A4／Letter（`tests/e2e/i18n/cheatsheet.spec.ts` 實際計算頁數），增加內容前先看還放不放得下」。

### D6：審查處置

- **英文版印成兩張**：QR code 移到標題右側，列印時區塊標題縮為 14px。
- **英文版在 Letter 仍印成兩張**（E2E 前實測發現）：縮小行高與條列間距，字級不變；中英 × A4／Letter 皆為一頁。同時修正 E2E：把媒體指定為 `screen` 後 `page.pdf()` 會改用螢幕樣式，須還原為 `null`。
- **四處容易誤讀**：落地發球的「上面三項限制」會被讀成上面三個條列，改為寫明免除哪些、保留哪些；補上 0-0-2 的原因；「球打到身體」改為「自己被球打到」；「換邊」改為「換對方發球」。
- **測試守不住內容**：逐區塊比對條列與術語、連結的列印隱藏與列印容器；列印按鈕補上實際使用的 `window.print` 路徑。
- **建議事項**：雙打輪轉與單打左右側移到「發球」（指南中也在該段）；制度名稱附英文，與指南對得起來；「截擊」第一次出現時解釋；補「擊球瞬間」與「自然落下」；註明細節以規則書為準；術語表已有「發球得分制」，不重複新增；樣式總說明與 E2E 網址比對一併修正。

## 文案

`cheatsheet` namespace 放在 `quiz` 之後：

| key | zh-TW | en |
|---|---|---|
| `metaTitle` | 匹克球規則速查表 | 匹克球指南 | Pickleball Rules Cheat Sheet | Pickleball Guide |
| `metaDescription` | 一頁看完匹克球規則：球場、發球、計分與報分、雙彈跳、廚房與常見犯規，可以印成一張 A4。 | Pickleball rules on one page: the court, serving, scoring, the Two-Bounce Rule, the Kitchen, and common faults. Prints on a single sheet. |
| `heading` | 匹克球規則速查表 | Pickleball Rules Cheat Sheet |
| `intro` | 上場前快速複習。依 2026 年 USA Pickleball 規則書簡化，細節以規則書為準；計分採發球得分制（Side-Out Scoring）。 | A quick review before you play. Simplified from the 2026 USA Pickleball rulebook, which has the final say. Uses side-out scoring. |
| `entryLink` | 規則速查表：上場前快速複習，可以印成一張 | Rules cheat sheet: a quick review that prints on one page |
| `print` | 列印 | Print |
| `printBlocked` | 無法開啟列印，請改用瀏覽器選單的「列印」。 | Couldn't open the print dialog. Use Print in your browser menu instead. |
| `more` | 完整說明：{topic} | Full guide: {topic} |
| `qrLabel` | 這一頁的 QR code | QR code for this page |
| `courtTitle` | 球場 | Court |
| `courtSize` | 長 44 英尺（13.41 公尺）、寬 20 英尺（6.10 公尺），單打與雙打相同 | 44 ft (13.41 m) long and 20 ft (6.10 m) wide, for both singles and doubles |
| `courtNet` | 網高：兩側 36 英吋（91 公分），中間 34 英吋（86 公分） | Net height: 36 in (91 cm) at the sidelines, 34 in (86 cm) at the center |
| `courtKitchen` | 廚房（非截擊區）：球網兩側各 7 英尺（2.13 公尺），包含廚房線 | Kitchen (Non-Volley Zone): 7 ft (2.13 m) on each side of the net, including the Kitchen line |
| `courtLines` | 球壓線算界內，只有發球壓到廚房線算犯規 | A ball on the line is in, except a serve that touches the Kitchen line |
| `serveTitle` | 發球 | Serving |
| `serveTarget` | 只有一次機會，要打進斜對角的發球區，不可碰到廚房或廚房線 | One attempt only, into the diagonally opposite service court, clear of the Kitchen and its line |
| `serveFeet` | 擊球瞬間至少一腳在底線後方著地，腳不可碰到底線、場內，或邊線與中線延長線以外 | At contact, keep at least one foot on the ground behind the baseline, and no foot on the baseline, in the court, or outside the extended sideline and centerline |
| `serveVolley` | 球不落地直接發：球拍由下往上揮，擊球瞬間球不高於腰部、拍頭不高於手腕 | Volley serve: swing upward; at contact, the ball is no higher than your waist and the paddle head no higher than your wrist |
| `serveDrop` | 落地發球：讓球自然落下，彈地後再打，沒有揮拍方向、腰部與手腕的限制；站位與落點規定相同 | Drop serve: let the ball drop, then hit it after it bounces. The upward-swing, waist, and wrist limits don't apply; the foot and target rules still do |
| `serveRotation` | 雙打輪到自己隊發球時，由站右側的人先發：得分就和隊友互換左右繼續發，輸球換隊友發，隊友再輸就換對方發球 | When your doubles team gets the serve, the player on the right serves first. Win the rally and swap sides with your partner; lose it and your partner serves; lose again and it's a side out |
| `serveSides` | 單打：自己的分數是偶數從右側發，奇數從左側發 | Singles: serve from the right when your score is even, from the left when it's odd |
| `scoringTitle` | 計分與報分 | Scoring |
| `scoringPoint` | 只有發球方能得分；打到 11 分，且要領先 2 分才獲勝 | Only the serving side scores. Play to 11, win by 2 |
| `scoringDoubles` | 雙打報三個數字：發球方分數、接球方分數、第幾位發球員；每局從 0-0-2 開始，因為先發球的隊伍第一輪只有一人發球 | Doubles calls three numbers: serving side's score, receiving side's score, server number. Every game starts at 0-0-2 because the team that serves first gets only one server on that turn |
| `scoringSingles` | 單打報兩個數字：發球方分數、接球方分數 | Singles calls two numbers: server's score, receiver's score |
| `scoringRally` | 落地得分制（Rally Scoring，選用）：每球贏的一方都得分，報兩個數字，發球方輸球就換對方發球 | Rally scoring (optional): whoever wins the rally scores, the call is two numbers, and the serving side loses the serve when it loses a rally |
| `bounceTitle` | 雙彈跳規則 | Two-Bounce Rule |
| `bounceReturn` | 發球要先落地，接球方才能打 | The receiving side must let the serve bounce |
| `bounceThird` | 接球方打回來的球也要先落地，發球方才能打 | The serving side must let the return bounce |
| `bounceAfter` | 從第四拍起，可以在空中截擊，也可以等球落地 | From the fourth shot on, you can volley or let the ball bounce |
| `kitchenTitle` | 廚房 | Kitchen |
| `kitchenEnter` | 可以：隨時走進廚房，打落地後彈起的球 | OK: step into the Kitchen any time and hit a ball that has bounced |
| `kitchenReach` | 可以：站在廚房外，把球拍伸到廚房上空截擊（球落地前就打） | OK: stand outside the Kitchen and reach over it to volley (hit the ball before it bounces) |
| `kitchenVolley` | 犯規：站在廚房裡或踩到廚房線時截擊 | Fault: volleying while you're in the Kitchen or touching its line |
| `kitchenMomentum` | 犯規：截擊後因衝力踏進廚房，就算這一球已經結束 | Fault: your momentum carries you into the Kitchen after a volley, even if the rally is over |
| `kitchenExit` | 進過廚房後，雙腳都踩回廚房外才能再截擊 | Once you've been in the Kitchen, get both feet on the ground outside it before you volley |
| `faultsTitle` | 常見犯規 | Common Faults |
| `faultsOut` | 球出界、掛網，或在自己這一側彈兩次 | Hitting the ball out or into the net, or letting it bounce twice on your side |
| `faultsTouch` | 身體或球拍碰到球網，或自己被球打到 | Touching the net with your body or paddle, or being hit by the ball |
| `faultsCall` | 沒有報分就發球 | Serving without calling the score |
| `faultsResult` | 發球方犯規，發球員失去發球權；接球方犯規，發球方得 1 分 | If the serving side faults, the server loses the serve; if the receiving side faults, the serving side scores a point |
| `shotsTitle` | 擊球術語 | Shot Terms |

## 新增翻譯用語

| 中文 | 英文 | 說明 |
|---|---|---|
| 規則速查表 | Rules cheat sheet（標題用 Pickleball Rules Cheat Sheet） | 頁名（來源 change `add-rules-cheatsheet`） |

## 授權修改的既有測試

| 檔案 | 允許的修改 |
|---|---|
| `app/[locale]/canonical.test.ts` | `PUBLIC_CASES` 加 `/cheatsheet` 一筆（期望網址寫死） |
| `app/sitemap.test.ts` | 期望網址加兩筆，總數 36 改為 38 |
| `app/[locale]/layout.metadata.test.ts` | `PAGE_GENERATORS` 加 `cheatsheet` 一筆 |
| `tests/e2e/i18n/no-cjk.spec.ts` | `ROUTES` 加 `/en/cheatsheet` |
| `app/[locale]/__snapshots__/page.zh-text.test.tsx.snap` | 以 `-u` 更新；差異只能是多出入口文字 |

其他既有測試轉紅時停下回報。

## TDD 分層與預期紅燈

| 檔案（皆為新檔） | 新 it | 預期紅燈 |
|---|---|---|
| `messages/cheatsheet-rules.test.ts` | 1 | 1 failed（沒有 `cheatsheet`） |
| `components/cheatsheet/PrintButton.test.tsx` | 2 | 整檔載入失敗 |
| `app/[locale]/cheatsheet/page.test.tsx` | 4 | 整檔載入失敗 |
| `app/globals.cheatsheet-print.test.ts` | 1 | 1 failed |
| `app/[locale]/page.cheatsheet-link.test.tsx` | 1 | 1 failed |

共 10 個新 it：9 個真紅燈，審查後補的「沒有指定列印函式時使用瀏覽器的列印」為 regression guard。`PageQrCode` 由頁面測試涵蓋。E2E 不走紅燈流程。

## Risks / Trade-offs

- [Risk] 濃縮讓規則失準 → 關鍵句以測試固定（揮拍三項限制只適用不落地發球、動量犯規不因球結束而免除、只有發球方得分、落地得分制為選用），審查時逐句對照指南與規則書。
- [Risk] 指南日後勘誤時漏改這一頁 → `CLAUDE.md` 註明。
- [Trade-off] 字級 12px 的紙本對遠看來說偏小；放大就會變成兩頁。

## Migration Plan

純前端新增，部署即生效；回退只需還原 commit。

## Open Questions

1. 請使用者推送前看過文案，並用自己的印表機印一張確認大小。
