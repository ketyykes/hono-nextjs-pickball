# Design: fix-contrast-and-dark-mode-leak

## Context

以下路徑除另註明外皆在 `nextjs-pickball/` 下。動機與量測見 proposal。撰寫時以現行 `app/globals.css` 實際呼叫 Tailwind 4.3.0 的 `compile` 查證：

- **`dark:` 外漏**：`globals.css` 沒有自訂 `dark` 變體，Tailwind 預設編成 `@media (prefers-color-scheme: dark)`。全站沒有 `.dark` 的顏色變數，所以頁面維持白底，只有寫了 `dark:` 的元件單獨變色。
- **焦點框**：`* { @apply outline-ring/50 }` 編成 `color-mix(… var(--ring) 50%, transparent)`；共用控制項用 `ring-ring/50`；刪除類按鈕與錯誤欄位更淡，是 `ring-destructive/20`。連結沒有自訂樣式，用瀏覽器預設的 1px 外框。
- **`@theme inline`**：`outline-ring`、`ring-ring` 直接輸出 `var(--ring)`，在子樹覆寫 `--ring` 就能換色，不必逐一改元件。
- **箭頭偏移**：Tailwind 4 的 `-translate-x-1/2` 輸出的是獨立的 `translate` 屬性，`bounceDown` 又在 `transform` 寫 `translateX(-50%)`，兩者疊加。減少動態時沒有動畫，所以原本就是置中的。
- **研究漏掉的一點**：`tests/e2e/specs/scoreboard.spec.ts` 有 4 處以 `text-lime-400` 判斷發球方，必須一起改。

### 新增翻譯用語

合併時追加到 `docs/i18n-runbook-l1-l9.md`「術語表」的「計分板與錄影」：

| 中文 | 英文 | 備註 |
|---|---|---|
| 撤銷（按鈕） | Undo | 計分板動作列的可見文字，accessible name 為「撤銷上一分」／Undo last point（來源 change `fix-contrast-and-dark-mode-leak`） |

「發球員 #N／Server #N」表內已有，本 change 讓中文介面照表顯示。

## Goals

- 計分板的分數、名稱行與發球指示文字對比都 ≥ 4.5:1，發球方一眼可辨且不影響版面。
- 系統深色模式不再改變任何畫面顏色。
- 任何可操作元素的鍵盤焦點框對相鄰底色 ≥ 3:1，深淺底皆然。
- 對比以單元測試計算色值固定，不靠目視。

## Non-Goals

- 見 proposal「不做」。
- 不移除 `components/ui/` 內建的 `dark:` 樣式：它們來自 shadcn，重新加入元件時會再出現，由自訂變體統一停用。
- 不移除六個 tour 標題既有的 `max-[375px]:text-balance`：變成重複但無害，`improve-tour-two-bounce-and-landscape` 之後會重改這些標題。
- 不改 `components/ui/badge.tsx`：主 spec「共用展示元件全部建構於 shadcn 元件之上」要求它與 shadcn CLI 產出一致，而全站的 `Badge` 都是不可聚焦的 `<span>`，改它的光環沒有看得到的效果。
- 不更動落地得分制雙打的左右場（使用者 2026-12-08 裁決，`docs/scoring-mode-runbook-c1-c3.md` 第 25 行），見 Open Questions。

## Decisions

### D1：以自訂變體停用跟隨系統的 dark 樣式

**Choice**：`app/globals.css` 在兩個 `@import` 之後加：

```css
/*
  本站只有淺色外觀。Tailwind 的 dark: 預設跟隨系統設定，shadcn 元件內建的 dark: 樣式會在
  系統為深色模式時單獨生效，在白底頁面上變成突兀的黑塊。這裡限定只在帶有 .dark 的範圍內生效，
  而站內沒有任何元素帶這個 class。
*/
@custom-variant dark (&:where(.dark, .dark *));
```

刪除自己寫的 `dark:` class（共 7 行）：`components/quiz/QuestionCard.tsx` 3 行、`components/quiz/WrongAnswerReview.tsx` 3 行、`app/[locale]/health/page.tsx` 1 行的 `dark:bg-green-500`，其餘 class 不變。`ClosingStage.tsx` 「不用 outline 變體：它內建的 dark: …」的 JSX 註解已不成立，整行刪除；class 不動，因為換成 `outline` 變體仍要覆寫底色、外框與滑過樣式，沒有比較簡單。

**Rationale**：一行解決全站，日後加入的 shadcn 元件也自動涵蓋。已編譯驗證：加入後產出的樣式以 `:where(.dark, .dark *)` 限定，整份樣式表不再有 `prefers-color-scheme`。

**Alternatives considered**：
- 逐處刪除 `dark:`：`components/ui/` 有 5 個檔案，且每次加元件都會復發。
- 做完整的深色主題：需要整套配色與每頁驗收，不是修正。
- 只加 `color-scheme: light`：不影響 `dark:` 的 media query，無效。

### D2：焦點框顏色與預設外框

**Choice**：`app/globals.css`

```css
/* D1 的變體之後 */
/* 深色底的區塊加上這個 class，鍵盤焦點框改用白色；預設的 --ring 在深底上只有約 2.4:1。 */
@utility focus-on-dark {
  --ring: white;
}

/* :root */
--ring: oklch(0.446 0.043 257.281);   /* 原 oklch(0.704 0.04 256.788)；即 slate-600 */

/* @layer base */
* {
  @apply border-border outline-ring;
}
/* 沒有自訂焦點樣式的元素（多為連結）；共用控制項以 outline-none 改用光環，不受影響。 */
:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
}
```

`--sidebar-ring` 沒有使用，不改。

共用控制項的 class（其餘不動）：

| 檔案 | 原本 | 改為 |
|---|---|---|
| `ui/button.tsx`、`input.tsx`、`textarea.tsx`、`select.tsx`（觸發鈕） | `focus-visible:ring-ring/50` | `focus-visible:ring-ring` |
| 同上四檔 | `aria-invalid:ring-destructive/20` | `aria-invalid:ring-destructive` |
| `ui/button.tsx` 的 `destructive` | `focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40` | 刪除，沿用基底的 `ring-ring` |

`dark:aria-invalid:ring-destructive/40` 保留（D1 已停用）。光環寬度只在 `focus-visible` 時為 3px，錯誤欄位平常不會多出紅框。

**Rationale**：slate-600 對白 7.56:1、對發球方面板 7.31:1。刪除鈕改用同一個顏色，是因為 20% 透明的紅色幾乎看不見，而外側就是白底（參賽者卡片例外，見 D3）。

**Alternatives considered**：
- `--ring` 用 slate-500（4.77:1）：也達標，但 1px 級的細線在小螢幕仍偏淡。
- 每個連結逐一加 `focus-visible:` class：散落多處且容易漏。

### D3：深色底與自選底色的區塊

**Choice**：加上 `focus-on-dark` 的位置：

| 檔案 | 元素 |
|---|---|
| `guide/Hero.tsx` | 最外層 `<section>` |
| `guide/Conclusion.tsx` | 最外層 `<section>` |
| `guide/TocBar.tsx` | `<nav>` 的非 `pastHero` 分支 |
| `layout/SiteNavbar.tsx` | `<header>` 的非 `solid` 分支 |
| `tour/TourShell.tsx` | `<main>` |
| `tour/TourSkipButton.tsx` | 按鈕自己（它在 `<main>` 之外） |

**參賽者卡片**（`matchmaker/PlayerCard.tsx`）的底色是使用者自選的雙色漸層，以 inline style 畫出，不能假設深淺。三顆按鈕都加上同一組 class，讓焦點光環與按鈕、卡片之間有 2px 白色間隔：

```tsx
// 卡片底色由使用者自選，單一顏色的焦點框總有配色看不清楚；
// 光環內側留 2px 白色間隔，不論底色為何都有清楚的邊界。
const CARD_BUTTON_FOCUS = "focus-visible:ring-offset-2 focus-visible:ring-offset-background";
```

光環連同間隔共 5px，小於按鈕間距 8px 與卡片內距 16px，不會重疊或被裁掉。

另外五處避免裁切與重疊：
- `TocBar` 的連結加 `-outline-offset-2`：橫向捲動容器會裁掉外側的框。
- `layout/navItemStyles.ts` 的 `NAV_ITEM_BASE` 加 `outline-offset-0`：窄螢幕連結之間沒有間距。
- `matchmaker/RollCallDialog.tsx` 的捲動容器由 `min-h-0 flex-1 overflow-y-auto` 改為 `-m-1 min-h-0 flex-1 overflow-y-auto p-1`，並加註解說明原因：左緣的 checkbox、`<summary>` 與全寬輸入框的焦點框原本會被裁掉左右。寫法與 `LiveShareSection.tsx` 相同，內容位置不變。
- `matchmaker/MatchmakerTabs.tsx` 的連結加 `-outline-offset-2`：分頁列緊貼固定導覽列下緣，外側的框上緣會被蓋住。
- `guide/shared/ComparisonTable.tsx` 的外框加 `*:-outline-offset-2`：四張比較表在 375px 寬可橫向捲動（實測內容寬 330～627px、容器 309px），部分瀏覽器會讓捲動容器取得鍵盤焦點。

三處原本會讓焦點框變淡（審查時補上）：
- `ui/dialog.tsx` 的關閉鈕平時為 `opacity-70`：加 `focus:opacity-100`，光環由 2px 改為與其他控制項相同的 3px。
- `quiz/QuestionCard.tsx` 揭曉後的其餘選項為 `opacity-50`，焦點框只剩 2.34:1：改以 `border-border/50`、`text-foreground/50` 淡化，外觀相近。
- `quiz/DailyResultSummary.tsx` 的分享鈕在分享選單開啟期間為 `opacity-50`：改為 `aria-disabled:bg-primary/50`。

不加的：`HighlightBox` 與比較表表頭是深色底，`PlayerTile`、`RestingPanel`、`PlayerStatsTable`、`LiveBoardView`、`PrintSheet`、`TeamPanel` 的球員色塊以 inline style 上色，但都沒有可操作的元素。

**Rationale**：class 名稱不以 `ring-` 或 `outline-` 開頭，`tailwind-merge` 不會誤認成光環顏色而刪掉其他 class（已實測）。白色對 slate-900 17.8:1，也適用萊姆色按鈕外側。參賽者卡片的光環與相鄰的白色間隔為 7.56:1，和卡片配色無關；沒有間隔時，slate-600 對 16 組預設配色只有 1.10～2.58:1，對紅色刪除鈕只有 1.59:1。

**Alternatives considered**：
- 任意值 class `[--ring:white]`：每處都要重複，看不出用途。
- 雙色焦點框（白加黑）：任何底色都適用，但要改所有控制項的陰影寫法，固定深色的區塊只有六處。
- 參賽者卡片在前景為白字時加 `focus-on-dark`：白色對預設配色 `#CA8A04` 只有 2.94:1；使用者自選一深一淺的漸層，或前景為深字的中間色，仍會不足。

### D4：發球方面板

**Choice**：`components/scoreboard/TeamPanel.tsx` 最外層改為：

```tsx
<div
	data-serving={isServing || undefined}
	// 發球方以底色加內側外框標示。外框用 box-shadow 而非 border：面板高度吃緊，
	// 且發球權轉移時內容不可位移。
	className={cn(
		"@container-size min-h-0 min-w-0 flex-1 overflow-hidden",
		isServing && "bg-lime-50 inset-ring-4 inset-ring-lime-700",
	)}
>
```

既有的 `@container-size` 註解留在原處。分數的 `cn()` 內，`isServing ? "text-lime-400" : "text-foreground"` 改為 `"text-foreground"`，其餘與註解不動。名稱行 `<span className="opacity-70">` 拿掉 className。`ServeIndicator` 的萊姆色圓點是裝飾，不改。

`data-serving` 讓測試不必綁顏色 class。

**Rationale**：
- 對比：深色字對 lime-50 19.5:1；`muted-foreground` 對 lime-50 4.61:1（對 lime-100 只有 4.39，所以底色不能更深）；外框 lime-700 對白 4.96:1、對 lime-50 4.80:1（lime-600 對 lime-50 只有 2.96，不足）。
- 面板內容離邊界本來就 ≥ 4px（390×664 實測約 12px），4px 外框不會碰到文字。

**Alternatives considered**：
- 發球方整塊改深色底配萊姆字：對比也夠，但每次換發會有一半畫面在黑白間切換，「贏這球」按鈕與球員色塊也要另做一套配色。
- 分數下方加色條：要多一個佔高度的元素，或以絕對定位蓋在數字下緣，手機直向空間不夠。
- 只加深分數的綠色（lime-700，4.96:1）：達標，但綠色與深灰在戶外不易分辨，且仍只靠顏色。

### D5：計分板中文用語

**Choice**：`messages/zh-TW.json`

| key | 原本 | 改為 |
|---|---|---|
| `scoreboard.actions.undo` | `Undo` | `撤銷` |
| `scoreboard.serve.withServer` | `Server #{serverNumber} · {side, select, right {右場} other {左場}}` | `發球員 #{serverNumber} · {side, select, right {右場} other {左場}}` |

`en.json` 不動。`ServeIndicator.tsx` 的註解「● 與「Server #N · 左/右場」」改為「● 與發球員編號、左右場」。

**Rationale**：同一畫面的提示已寫「換發球員 #2」，術語表也是「發球員 #N」。「撤銷」與 accessible name「撤銷上一分」開頭一致，語音控制說「撤銷」就能按到。

**Alternatives considered**：研究建議的「第 2 發球員」，與既有提示和術語表不一致。

### D6：首屏

**Choice**：
- `globals.css` 的 `bounceDown` 改為 `transform: translateY(0)` 與 `transform: translateY(10px)`；元素的 `-translate-x-1/2` 保留，減少動態時也靠它置中。
- `Hero.tsx` 偏移層 class 加 `pb-20`；浮球 class 加 `max-[375px]:hidden`（Tailwind 編成 `width < 375px`，375 寬仍顯示，與導覽列既有寫法一致）。
- 箭頭上方的註解改為：「scroll indicator：維持在 section 層級，bottom-8 相對 section；內容層的 pb-20 為它保留空間。純裝飾，字級放大時仍可能碰到 CTA，不得攔截點擊」。

**Rationale**：箭頭高 28px、距底 32px，上緣距底 60px，向下跳動 10px；80px 內距至少留 20px 間隔。偏移層是 `min-h-screen` 且內距算在內，內容放得下的視窗不會變高，只是內容往上移 40px。

**Alternatives considered**：
- 把 `-translate-x-1/2` 拿掉、只靠動畫置中：減少動態時會偏右。
- 矮視窗隱藏箭頭：要用高度斷點，不同語系內容高度不同，斷點抓不準。
- 浮球改放標章旁：極窄視窗的空白不足，且要維護另一組座標。

### D7：指南小字與標題斷行

**Choice**：`shared/Section.tsx`、`shared/MythRow.tsx`、`shared/TipCard.tsx` 的 `text-orange-500` 改 `text-orange-700`（共 3 處）。迷思標籤內的叉號用 `currentColor`，會一起變深。`border-l-orange-500`、`PlayHabitsSection` 的圖示、`KitchenViolationStage` 的深色底標題不改。

`globals.css` 的 `@layer base` 加：

```css
/* 避免標題最後一行只剩一兩個字 */
h1,
h2,
h3 {
  @apply text-balance;
}
```

**Rationale**：orange-600 對白 3.59:1，不足 4.5。`text-wrap: balance` 只重新分配每行長度、不增加行數，不影響零捲動的版面；對話框標題（Radix 輸出 `h2`）也套用，由驗收目視確認。

**Alternatives considered**：在翻譯檔加手動換行——不同寬度會斷在錯的位置。

### D8：測試做法

**Choice**：新增兩個 helper（`tests/**` 屬 TDD 例外層）：

```ts
// tests/helpers/compile-globals.ts
/** 以 Tailwind 編譯 app/globals.css，回傳含指定 class 的完整樣式表。 */
export async function compileGlobals(candidates: string[]): Promise<string>;
/** 取出第一個選擇器（或 @keyframes 名稱）完全相同的區塊內容；找不到就拋錯。 */
export function cssBlock(css: string, selector: string): string;

// tests/helpers/theme-colors.ts
/** Tailwind 調色盤（如 "orange-700"）或 globals.css :root（如 "ring"）的顏色，換算成 #rrggbb；找不到就拋錯。 */
export function themeColor(name: string): string;
/** 元素自己的 class 中，指定前綴（text、bg、inset-ring）的第一個顏色；沒有則為 null。 */
export function classColor(element: Element, prefix: string): string | null;
/** 往上找第一個有 bg-<顏色> 的元素，都沒有則為 --background。 */
export function effectiveBackground(element: Element): string;
```

`compileGlobals` 以 `import { compile } from "tailwindcss"`，`loadStylesheet` 只認得 `tailwindcss`（`node_modules/tailwindcss/index.css`）與 `tw-animate-css`（`node_modules/tw-animate-css/dist/tw-animate.css`，它的 `exports` 只有 `style` 條件，`require.resolve` 找不到，所以直接組路徑），其他 id 拋錯。`compile(css, { base, loadStylesheet })` 的回傳物件再呼叫 `.build(candidates)`。

`themeColor` 讀 `node_modules/tailwindcss/theme.css` 的 `--color-<name>` 與 `app/globals.css` 的 `--<name>`，接受 `oklch(55.3% 0.195 38.402)`、`oklch(0.129 0.042 264.695)` 與 `#fff` 三種寫法。OKLCH 換算（L 為 0～1，H 為弧度）：

```ts
const a = C * Math.cos(H);
const b = C * Math.sin(H);
const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
const linear = [
	4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
	-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
	-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
];
// 各分量夾在 0～1 後做 sRGB gamma，再轉兩位十六進位
```

已核對：lime-400 為 `#9ae600`，與瀏覽器實測的 `rgb(154, 230, 0)` 相同；slate-600 為 `#45556c`、orange-700 為 `#ca3500`。對比用既有的 `contrastRatio`（`lib/matchmaker/colors.ts`）。

**Rationale**：直接編譯真正的樣式表，比對原始文字更能反映結果，也不需要瀏覽器。

**Alternatives considered**：只用 E2E 量測——要等合併前才知道壞掉；用正規表示式比對 `globals.css` 原文——驗不到 `dark:` 實際編成什麼。

### 授權修改的既有測試

只能依下表修改；其他既有測試轉紅時停下回報。

| 檔案 | 修改 | 依據 |
|---|---|---|
| `components/scoreboard/ActionBar.en.test.tsx` | 中文 it 的 `toBe("Undo")` 改 `toBe("撤銷")`；新增 1 個 it | D5 |
| `components/scoreboard/ServeIndicator.en.test.tsx` | 中文 it 的 `Server #2 · 左場`、`Server #1 · 右場` 改為 `發球員 #…` | D5 |
| `components/scoreboard/TeamPanel.test.tsx` | 中文字面量 `Server #` 一律改 `發球員 #`：既有 2 處，加上 `fix-doubles-serve-side` 新增的 2 個 it | D5 |
| `components/guide/Hero.test.tsx` | 新增 2 個 it | D6 |
| `components/tour/stages/ClosingStage.test.tsx` | 只改註解：「globals.css 已讓 dark: 不跟隨系統；這裡另外守住入口本身不帶改變外框與底色的 dark: 樣式」 | D1 |
| `tests/e2e/specs/scoreboard.spec.ts` | 4 處 `text-lime-400` 斷言改為檢查 `[data-serving]` 恰 1 個且含 `zh.scoreboard.teams.them`；註解「分數轉為 lime」改「面板標示」 | D4 |

it／test 名稱都不改（主 spec 有引用）。預期不改即綠：`TeamPanel.en.test.tsx`、`TeamPanel.contract.test.ts`、`TocBar*.test.tsx`、`SiteNavbar*.test.tsx`、`page.zh-text.test.tsx`（快照只含文字，不得用 `-u`）、`globals.reduced-motion.test.ts`、`globals.print.test.ts`、i18n 守門測試。

## Risks / Trade-offs

- [Risk] 焦點框是全站樣式，可能有漏掉的深色底 → Mitigation：已掃過 `app`、`components` 所有深色底 class 與以 inline style 畫的底色，含可操作元素的只有 D3 所列六處與參賽者卡片；CLAUDE.md 記載新增這類區塊時的做法；E2E 在瀏覽器量測。
- [Risk] 使用者習慣「綠色數字是發球方」 → Mitigation：同一塊面板仍以萊姆色標示，且發球指示文字不變。
- [Risk] 平衡斷行影響對話框、測驗題目與計分板結束畫面 → Mitigation：不增加行數，零捲動 E2E 把關；驗收目視。
- [Risk] `fix-doubles-serve-side` 合併前還會修改它的 Requirement → Mitigation：tasks 1.2 以主 spec 現文重新同步，只套用「Server #」的替換。
- [Trade-off] `tw-animate-css` 與 Tailwind 的檔案路徑寫在 helper 內，升級改了檔案位置時測試會直接失敗並指出路徑。
- [Risk] 首屏內容上移 40px，桌機構圖略有不同 → Mitigation：驗收截圖確認。

## Migration Plan

純前端，沒有資料變更。回復方式為 revert 合併 commit。常亮的計分板頁面要重新整理才會套用。

## Open Questions

1. 戶外強光下的可讀性沒有實測；請使用者在球場以手機看一次發球方標示是否夠明顯。不影響合併。
2. **落地得分制雙打的左右場與規則書不同，待使用者決定**：規則書 14.A.4（暫行規則）寫每次換發後由右場的球員開始發球，之後每得一分換邊；本站依發球方分數的奇偶顯示左右場，取得發球權後為奇數分時會顯示左場。這是使用者 2026-12-08 的裁決，本 change 只改文字與外觀、不動計算；`fix-doubles-serve-side` 的 Open Questions 有同一項。
