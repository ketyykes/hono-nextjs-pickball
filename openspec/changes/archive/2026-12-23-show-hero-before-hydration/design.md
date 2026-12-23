# Design: show-hero-before-hydration

## Context

以 `pre-develop`（`a33a5dfc`）的程式碼與既有建置產物查證：

| 項目 | 現況 | 來源 |
|---|---|---|
| 首屏進場 | `heroItemVariants.hidden` 為 `{ opacity: 0, y: 20 }`，沒有任何減少動態處理 | `components/guide/Hero.tsx` |
| 首屏 HTML | `/` 與 `/en` 的 `h1` 皆為 `style="opacity:0;transform:translateY(20px)"`；整頁 21 處 `opacity:0`（Hero 5、PartDivider 3、Section 13） | `.open-next/cache/*/{zh-TW,en}.cache` |
| 章節分隔 | `initial={{ opacity: 0, y: 24 }}`、`whileInView`，沒有減少動態處理 | `components/guide/PartDivider.tsx` |
| 指南段落 | `initial={reduced ? false : …}`、`whileInView={reduced ? undefined : …}`，`reduced` 來自 `useReducedMotion`。減少動態下整頁載入後，13 段都停在 `opacity: 0`、下移 24px，捲動到 `#court` 後仍是 0 | `components/guide/shared/Section.tsx`；2026-12-23 以 Playwright 開正式站 `/`，Chromium 161、Firefox 162、WebKit 27.2 結果相同 |
| 裝飾動畫 | `.animate-*` 在 `@layer utilities`；減少動態區塊不在任何 layer，只涵蓋 `::view-transition-*` | `app/globals.css` |
| 換發提示 | class 為 `left-1/2`，沒有 `-translate-x-1/2`；水平置中完全靠 keyframe 的 `translate(-50%, …)`。顯示後不卸載，靠 `forwards` 停在 `opacity: 0` | `components/scoreboard/Scoreboard.tsx` |
| E2E 等待條件 | `waitForHydratedHero` 等 `h1` 的 `opacity` 為 1，被兩個 test 使用 | `tests/e2e/i18n/guide.spec.ts` |

factCheck 逐項仍成立，但 scope 建議的「比照 Section 使用 `useReducedMotion`」查證後不可行，見 D2。

## Goals

- 伺服器輸出的首屏在 JavaScript 載入前可見。
- 減少動態時，首屏、章節分隔、指南段落從第一次繪製起就在終點狀態且看得到；浮球與向下箭頭不動；換發提示只改透明度。
- 未啟用減少動態時，除首屏不再淡入外，畫面與動畫不變。

## Non-Goals

- 不改 `Section` 在一般情況下的捲入淡入，也不改其既有三個 it（只加減少動態的 class 與一個新 it）。
- 不移除 motion、不重新設計首屏、不改位移距離與時間。
- 不處理 `/tour` 內各 stage 的動畫。
- 不修正向下箭頭在一般情況下的既有偏移（見 Open Questions）。

## Decisions

### D1：首屏只刪除透明度，保留 motion 的依序位移

**Choice**：`Hero.tsx` 的 `heroItemVariants` 改為下列內容，`heroContainerVariants`、`initial="hidden"`、`animate="show"` 不動。

```tsx
// 子層進場：只做短距位移、不改變透明度，伺服器輸出的 HTML 在 JavaScript 載入前就看得到。
const heroItemVariants: Variants = {
	hidden: { y: 20 },
	show: {
		y: 0,
		transition: { duration: 0.4, ease: "easeOut" },
	},
};
```

總時長為 0.05 + 0.08 × 4 + 0.4 = 0.77 秒，符合 1 秒內。前面的項目先往上移，間距只會變大，不會重疊。

**Rationale**：主 spec 要求 `staggerChildren`，且禁止用 CSS keyframe 做首屏進場；只拿掉透明度是最小改動。`transform` 不影響版面配置，不產生版面位移。

**Alternatives considered**：
- 完全移除首屏動畫：違反主 spec 的 `staggerChildren`，也改變視覺設計。
- CSS keyframe 進場（不等 hydration 就播放）：違反主 spec「避免同一效果存在兩套機制」。
- hydration 後才把內容設為透明再淡入：內容會先出現、消失、再出現。

### D2：減少動態以 `motion-reduce:` 變體覆寫，不用 `useReducedMotion`

**Choice**：

- `Hero.tsx` 五個 `variants={heroItemVariants}` 的元素，在 `className` 最後各加 `motion-reduce:transform-none!`；CTA 外層原本沒有 `className`，新增 `className="motion-reduce:transform-none!"`。不抽常數，直接寫在各元素上，方便搜尋。
- `PartDivider.tsx` 的 `motion.div` 在 `className` 最後加 `motion-reduce:transform-none! motion-reduce:opacity-100!`；`initial`、`whileInView`、`viewport`、`transition` 不動。
- 上述兩檔的元件註解各補一句：減少動態以 CSS 覆寫行內樣式，因為 motion 的 `initial` 只在掛載時讀取一次。
- `Section.tsx` 的 `className` 改為 `cn("py-16 scroll-mt-[70px] motion-reduce:transform-none! motion-reduce:opacity-100!", className)`；`useReducedMotion` 與四個動畫參數不動。`reduced` 上方兩行註解已不成立，改為：

```tsx
	// 減少動態的降級靠 className 的 motion-reduce: 覆寫行內樣式：initial 只在掛載時讀取一次，而 reduced 在
	// hydration 的第一次 render 固定為 false，只靠它切換，整頁載入後會停在透明。reduced 只用來省去 client 端掛載時的動畫。
```

**Rationale**：以 repo 內的 motion 12.40.0、React 19.2.4 與 happy-dom 寫一次性探針（stdin 執行、未寫入檔案），模擬減少動態下的「伺服器渲染 → hydration」：

| 寫法 | 整頁載入（hydration）後 1 秒 | client 端掛載 |
|---|---|---|
| `Section` 現行寫法：`initial={reduced ? false : …}`、`whileInView={reduced ? undefined : …}` | **停在 `opacity: 0; translateY(24px)`** | 正常 |
| Hero 用 `initial={reduced ? false : "hidden"}` | 仍播放 0.4 秒位移 | 正常 |

原因：`useReducedMotion` 的 server snapshot 固定為 `false`，hydration 的第一次 render 也是 `false`，而 motion 只在建立 visual element 時讀取 `initial`。之後 hook 變成 `true`，`whileInView` 又被拿掉，內容就沒有機會變成可見。

CSS 寫法沒有這個時間差：Tailwind 4.3.0 實際編譯結果為 `@media (prefers-reduced-motion: reduce) { transform: none !important; }` 與 `opacity: 100% !important`。作者樣式的 `!important` 優先於行內樣式，也優先於 CSS 動畫與 Web Animations 的效果，所以伺服器輸出、hydration 前後與捲入動畫期間都固定在終點。

真實瀏覽器的結果與探針一致（見 Context「指南段落」）。在正式站頁面注入等效的 `!important` 規則後，三個瀏覽器的 13 段都變為 `opacity: 1`、`transform: none`。另在 Chromium 與 WebKit 確認：開著頁面關閉減少動態後，看過的段落仍可見，其餘段落捲到時照常淡入，不會消失。

**為何納入 `Section`**：原 scope 的 nonGoal 是「不改 Section 的捲入淡入與其既有測試」，依據是 factCheck 認為 `Section` 已處理減少動態，查證後並非如此。若不修，減少動態的首頁只剩首屏與三個章節分隔，13 段內容全部空白。修法與 `PartDivider` 相同，且沒有違反該 nonGoal 的字面範圍（一般情況的淡入與既有三個 it 都不動）。

**Alternatives considered**：
- 比照 `Section` 用 `useReducedMotion`：見上表，會讓章節分隔變成看不見，比現況更糟。
- 同時移除 `Section` 的 `useReducedMotion`：三個元件的寫法會一致，但既有 it「prefers-reduced-motion 啟用時不套用 initial 位移」必須改寫，超出範圍；保留它沒有副作用。
- `Section` 另開 change 處理：缺陷會多留一段時間，而且本 change 的 spec 與 CLAUDE.md 會和 `Section` 的現況互相矛盾。
- `<MotionConfig reducedMotion="user">`：只停用 hydration 之後的位移，伺服器輸出仍偏移 20px，`PartDivider` 仍從透明開始。
- 規則寫進 `globals.css` 以 `data-*` 選取：多一組選擇器要維護，沒有好處。

### D3：`globals.css` 既有的減少動態區塊加入三個 class

**Choice**：在既有 `@media (prefers-reduced-motion: reduce)` 區塊內、`::view-transition-*` 規則之後加入以下內容；區塊上方註解改為「尊重使用者的 reduced motion 偏好：換頁瞬間切換、裝飾動畫停止、換發提示只淡入淡出。」

```css
  .animate-float-ball,
  .animate-bounce-down {
    animation: none;
  }

  /* rallyFeedbackFade 只改透明度，水平置中的位移必須在這裡補回 */
  .animate-rally-feedback {
    animation-name: rallyFeedbackFade;
    transform: translate(-50%, 0);
  }
```

`@keyframes rallyFeedback` 之後新增：

```css
/* 減少動態時的提示：時間點與 rallyFeedback 相同，只淡入淡出 */
@keyframes rallyFeedbackFade {
  0% {
    opacity: 0;
  }
  15%,
  75% {
    opacity: 1;
  }
  100% {
    opacity: 0;
  }
}
```

同時更正 `rallyFeedback` 上方註解的最後一點為「水平置中靠 keyframe 內的 translate(-50%)，元素本身沒有 -translate-x-1/2」（現行說明與程式碼不符，會誤導改寫）。`rallyFeedback` 本身不動。

**Rationale**：該區塊不在 cascade layer 內，優先於 `@layer utilities` 的 `.animate-*`，不需要 `!important`。`animation-name` 以外的 1.6s、`ease-out`、`forwards` 沿用。浮球停在 keyframe 0% 的位置；向下箭頭的置中來自 `-translate-x-1/2`（Tailwind v4 用 `translate` 屬性，不是 `transform`），停止動畫後正好水平置中。

**Alternatives considered**：
- 新 keyframes 各時間點重複寫 `transform: translate(-50%, 0)`：可行，但不能一眼看出「只改透明度」。
- 提示完全不做動畫：元素不卸載，只靠動畫結束時 `opacity: 0` 隱藏，拿掉動畫就會一直留在畫面上。

### D4：E2E 等待條件改為「進場位移播完」

**Choice**：`tests/e2e/i18n/guide.spec.ts` 的 `waitForHydratedHero` 改為：

```ts
// h1 的進場位移由 motion 在 hydration 後才播放，播完 transform 為 none，用它確認頁面已 hydrate、h1 已回到原位；
// 後面的副標、統計、CTA 依序延後進場，此時可能仍在位移，不可接著量垂直位置。
// 不能用可見性或 opacity，伺服器輸出的首屏本來就可見
async function waitForHydratedHero(page: Page): Promise<void> {
	// gate 以多個 worker 同時打 dev server，首次編譯與 hydration 可能超過預設 5 秒
	await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("transform", "none", { timeout: 15_000 });
}
```

**Rationale**：伺服器輸出為 `translateY(20px)`，計算值是矩陣；只有 hydration 後播完才是 `none`。改動前後的 Hero 都成立，可以先改。條件只保證 h1 到位：五個項目以 `staggerChildren` 0.08 秒依序進場，後三項最晚約 0.24 秒後才停。三個呼叫處之後只讀文字、水平座標與目錄連結高度，不受影響；要量垂直位置時須改等最後一項（CTA 外層）。該檔三個呼叫處（兩個 test）都沒有啟用減少動態，條件不會提早成立。

**Alternatives considered**：
- 等 `history.state.__NA`（`view-transition-probe.ts` 的做法）：只代表 App Router 已 hydrate，不保證首屏位移播完，且依賴 Next.js 內部旗標。新 spec 的減少動態情境沒有位移可等，才用它。

### D5：測試寫法

**單元測試**（vitest，沿用 `tests/setup.ts` 的翻譯替身，匯入 `describe`／`it`／`expect`）：

- `Hero.test.tsx`、`PartDivider.test.tsx`：以 `react-dom/server` 的 `renderToString` 取得 HTML，放進 `document.createElement("div")` 的 `innerHTML` 後查詢。輸出由真正的 motion 產生，才測得到伺服器輸出；`PartDivider.test.tsx` 另在 `motion.div` 外包一層記錄 props，用來檢查捲入後的終點與 `viewport.once`。Hero 的進場項目以 `[style*="translateY"]` 選取。
- `Section.test.tsx` 新增的 it 沿用該檔既有的 mock，以 `setReducedMotion(false)` 渲染（等同 hydration 的第一次 render），檢查 `#court` 的 `classList`。該檔 mock 了 motion，驗不到實際效果，由 E2E 補上。
- `opacity:0` 的比對為 `/opacity:\s*0(?![.\d])/`，套用在各元素的 `style` 屬性，不比對整份 HTML（class 內有 `opacity-30`）。
- `globals.reduced-motion.test.ts`：讀檔方式比照 `app/globals.print.test.ts`（`join(process.cwd(), "app", "globals.css")`）。先移除 `/* … */` 註解，再以大括號配對取出區塊：

```ts
// 取出 header 之後第一組成對大括號的內容；找不到就拋錯，避免靜默通過
function readBlock(source: string, header: string): string {
	const headerIndex = source.indexOf(header);
	if (headerIndex === -1) throw new Error(`找不到 ${header}`);
	const start = source.indexOf("{", headerIndex);
	let depth = 0;
	for (let index = start; index < source.length; index += 1) {
		if (source[index] === "{") depth += 1;
		if (source[index] === "}") depth -= 1;
		if (depth === 0) return source.slice(start + 1, index);
	}
	throw new Error(`${header} 的大括號不成對`);
}
```

**E2E**：新檔 `tests/e2e/specs/home-motion.spec.ts`（五個瀏覽器 project 都跑，因為要驗的是 CSS 優先順序），文案取自 `@/messages/zh-TW.json`。

- 進場項目：`page.getByRole("heading", { level: 1 }).locator("xpath=../*")`，先斷言數量為 5。
- 章節分隔：以 `zh.guide.part01Title`、`part02Title`、`part03Title` 找 `h2`（`exact: true`），取 `xpath=..`。
- 指南段落：以 `@/data/guide/tocItems` 的 13 個 `id` 逐一取 `#<id>`，先斷言清單長度為 13，避免零比對就通過。既有 `tocItems.test.ts` 已確保每個 id 都有對應段落。
- 不透明度：以 `evaluate` 把元素到 `<html>` 的 `opacity` 相乘。Playwright 把 `opacity: 0` 視為可見，不能只用 `toBeVisible`。
- 裝飾元素：Hero section 內的 `.animate-float-ball`、`.animate-bounce-down`，斷言 `element.getAnimations().length` 為 0；箭頭與 section 的 `boundingBox` 水平中心相差 1px 內。
- 減少動態的三個 test 都以迴圈跑 `javaScriptEnabled` 為 `false`、`true` 兩種 `browser.newContext({ reducedMotion: "reduce", javaScriptEnabled })`；為 `true` 時先等 `history.state.__NA === true`（逾時 15 秒）。context 在 `finally` 關閉。
- `scoreboard.spec.ts` 新 test 放在同一個 `describe` 末尾，用 `page.emulateMedia({ reducedMotion: "reduce" })`，點擊 `/對方贏這一球/`（我方先發，接發方贏球必出現提示），再取樣：

```ts
const sample = await page.locator(".animate-rally-feedback").evaluate((element) => {
	const animation = element.getAnimations()[0];
	animation.pause();
	const frames = [0, 800, 1600].map((time) => {
		animation.currentTime = time;
		const box = element.getBoundingClientRect();
		return { top: box.top, centerX: box.left + box.width / 2, opacity: Number(getComputedStyle(element).opacity) };
	});
	return { frames, viewportCenter: document.documentElement.clientWidth / 2 };
});
```

斷言三個 `top` 相差 1px 內、`centerX` 與 `viewportCenter` 相差 1px 內、`opacity` 依序為 0、1、0（`toBeCloseTo`）。暫停後指定時間點，不依賴執行快慢，也不使用固定等待。

### D6：LCP 前後對照只記錄，不作為門檻

**Choice**：coordinator 在實作前（分支起點）與實作後各跑一次 preview，用同一支腳本量 `/`：Chromium、390×844、每次全新 context、下載 1.6 Mbps／上傳 750 Kbps／延遲 150ms、CPU 降速 4 倍、各 5 次取中位數，記入 tasks。腳本放 `~/pickball-e2e-resume/lcp.cjs`，不進 repo：

```js
// 用法：node lcp.cjs <前端目錄> <網址>
const [, , web, url] = process.argv;
const { chromium } = require(web + "/node_modules/@playwright/test");
(async () => {
  const browser = await chromium.launch();
  const runs = [];
  for (let i = 0; i < 5; i += 1) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false, latency: 150, downloadThroughput: (1.6e6 / 8), uploadThroughput: (750e3 / 8),
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.addInitScript(() => {
      window.__lcp = [];
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) window.__lcp.push({ t: Math.round(e.startTime), tag: e.element?.tagName });
      }).observe({ type: "largest-contentful-paint", buffered: true });
    });
    await page.goto(url, { waitUntil: "load", timeout: 120000 });
    await page.waitForTimeout(3000);
    runs.push(await page.evaluate(() => ({
      fcp: Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? -1),
      lcp: window.__lcp.at(-1),
    })));
    await context.close();
  }
  await browser.close();
  const median = (values) => [...values].sort((a, b) => a - b)[2];
  console.log(JSON.stringify(runs), "FCP 中位數", median(runs.map((r) => r.fcp)), "LCP 中位數", median(runs.map((r) => r.lcp?.t ?? -1)));
})();
```

**Rationale**：本機數字受負載影響，拿來當門檻會不穩定；是否達成目標由「關閉 JavaScript 時首屏可見」這個確定性的測試判定。

**Alternatives considered**：設定 LCP 改善百分比為驗收條件——沒有基準資料，訂出來的數字沒有依據。

## 使用者可見文案

無新增或修改（兩語系皆是）。`messages/*.json`、`CLIENT_NAMESPACES`、術語表與寫死漢字清單都不動。

## 既有檔案變動清單（授權範圍）

| 檔案 | 允許的改動 |
|---|---|
| `tests/e2e/i18n/guide.spec.ts` | 只改 `waitForHydratedHero` 的斷言與其註解（D4） |
| `tests/e2e/specs/scoreboard.spec.ts` | 只新增一個 test（D5），既有 test 不動 |
| `components/guide/shared/Section.tsx` | 只加兩個 class 與改寫 `reduced` 上方的註解（D2） |
| `components/guide/shared/Section.test.tsx` | 只新增一個 it（D5），既有三個 it 與 mock 不動 |
| `nextjs-pickball/CLAUDE.md` | 只加一條（tasks 6.1） |

其他既有測試一律不得修改；若因本 change 轉紅，停下回報。

## Risks / Trade-offs

- [hydration 較晚時，使用者會先看到文字、再看到它上移 20px] → 接受；這是 scope 指定的「保留短距位移」，內容可讀比沒有位移重要。
- [`!important` 日後會蓋掉同元素的其他 `transform`] → 只在減少動態下生效，且五個項目、章節分隔與指南段落的外層目前沒有其他 `transform`。
- [漏掉置中位移會讓換發提示偏右] → 單元測試檢查 CSS，E2E 量實際中心。
- [happy-dom 不計算 media query，單元測試只能檢查 class 與 CSS 文字] → 實際效果由 E2E 在五個瀏覽器驗收。
- [`change/site-editorial-redesign` 日後合併會衝突] → 記在 proposal；合併時以本 change 的兩條規則為準：首屏不得從透明開始、減少動態不得只靠 `initial` 切換。

## Migration Plan

純前端改動，無資料遷移。回復方式為 revert 合併 commit。

## Open Questions

1. **向下箭頭在一般情況下偏左 14px（既有缺陷，未改）**：`-translate-x-1/2`（`translate` 屬性）與 `bounceDown` 內的 `translateX(-50%)`（`transform`）疊加，元素寬 28px，多移了一半。修法是刪掉 keyframe 內的 `translateX(-50%)`。不在 scope，也不阻擋本 change；是否另開 change 由 coordinator 決定。

`Section` 的缺陷已納入本 change（D2），範圍比原 scope 多一個元件，開工前由 coordinator 確認（tasks 1.1）。若裁決不納入，須移除 tasks 3.3～3.4 與對應的 spec、測試，另開 change 並排在最前面，且 tasks 6.1 要註明 `Section` 是尚未修正的例外。

## 審查處置

### 第 1 輪（2026-12-23；WARNING 2／SUGGESTION 1）

- **W1**（章節分隔的 `whileInView` 與 `once` 沒有測試）：成立，採 (a)。`PartDivider.test.tsx` 新增 it「一般情況下章節分隔以 whileInView 淡入到終點且 viewport.once 為 true」，加入即綠，標為 regression guard。做法是包一層真正的 `motion.div` 記錄 props，不整個替換成假元件，同檔的伺服器輸出測試才不會失效。不採 (b)：單元測試就能抓到，不必在五個瀏覽器多跑一個 test。
- **W2**（task 1.1 已勾選，但基線未填）：成立。分支起點確為 `3acbfc74`，已填入 environment.md。查無起點的全套測試與 lint 實測紀錄，本輪也不得跑全套，因此取消勾選 1.1，由 leader 在起點補量；environment.md 另列前一次實測值作為參考，並註明不是起點的實測。
- **S1**（`waitForHydratedHero` 的註解寫「版面靜止」）：成立，更正註解與 D4 同段文字。不改等 CTA：三個呼叫處都不量垂直位置，等 h1 已足夠。

### E2E gate 第 1 次（2026-12-23）

`tests/e2e/i18n/tour.spec.ts`「英文首頁 CTA 進入 /en/tour…」失敗，單獨重跑 12／12 失敗，以正式建置版也重現。原因：減少動態時向下箭頭不再上下移動，1280×720 的英文首頁中剛好停在 CTA 正上方並攔截點擊；改動前箭頭一直在移動且偏左 14px，中心點沒有被擋住。處置：箭頭加 `pointer-events-none`（tasks 2.6）。矮視窗下箭頭與 CTA 視覺重疊是既有現象，連同偏左 14px 另開小修 change。
