# Design: fix-guide-print-styles

## Context

路徑除另註明外皆在 `nextjs-pickball/` 下。

- `components/guide/shared/Section.tsx` 與 `components/guide/PartDivider.tsx` 以 motion 的 `initial={{ opacity: 0, y: 24 }}` 加 `whileInView` 淡入。motion 把透明與位移寫成**行內樣式**，沒捲到的段落列印時就是透明的。`motion-reduce:` 的降級只對開啟減少動態的人有效。
- `app/globals.css` 的 `@media print` 只有在頁面有 `[data-print="sheet"]`（對戰分配列印版）時才隱藏 `body > header`，首頁沒有該元素。`TocBar` 與 `SiteNavbar` 都是 `position: fixed`，列印時每頁重複。
- 首屏是 `min-h-screen`，列印時佔滿第一頁。

### 查證結果（2026-12-23）

`factCheck` 的內容都仍成立，但有三處要補：

1. **既有測試與目標相反**：`tests/e2e/specs/visual-export.spec.ts` 第 471 行的「非 matchmaker 路由的全站導覽不受列印樣式影響」以 `/` 為例，斷言列印時導覽列**可見**；`globals.css` 的註解也寫明不外溢到「`/` 或 `/quiz`」。這條測試沒有列在任何主規格的驗收錨點裡，原意是「對戰分配的規則不可外溢」，不是「首頁應該印導覽列」。處理見 D6。
2. **深底不只首屏與結語**：`HighlightBox`（深色漸層底、白字）、`ComparisonTable` 表頭（`bg-slate-900` 白字）、`CourtDiagram` 圖外框的文字（白字畫在 `bg-emerald-700` 上，不是畫在 SVG 的底圖上）列印時都會失去背景，一併處理。
3. **`break-after: avoid` 在 CSS grid 前面不可靠**：標題區後面緊接品牌卡的 grid 時，Chromium 有時仍把標題單獨留在一頁。以 A4、Letter 與 1cm 邊界試印，英文 A4 第 11 頁與中文 Letter 第 10 頁都只剩品牌段落的標籤與標題。處理見 D4。

提案階段以 `.next` 的既有建置產物（中英首頁的預產 HTML）在瀏覽器內加上本設計的標記與樣式試印，沒有啟動 server、沒有跑測試，也沒有改動專案檔案。頁數以邊界 1cm、`page.pdf` 輸出計算，可用寬度 A4 為 718px、Letter 為 740px，都低於 `md` 斷點；邊界設為 0 時 A4 會變成 794px，套用 `md` 版面，結果不同：

| 項目 | 結果 |
|---|---|
| 現況，Chromium A4 | 中文 16 頁，其中 14 頁只有導覽列；英文 18 頁；13 段不透明度皆為 0 |
| 套用後，Chromium A4 | 中文 15 頁、英文 18 頁，13 段全部有內容，標題都和卡片同頁 |
| 套用後，Chromium Letter 並開啟「列印背景」 | 中文 17 頁、英文 20 頁，深底仍為白底深字，標題都和卡片同頁 |
| 逐步改變段落起點（0～1100px，每 50px 印一次，13 段 × 中英 × A4／Letter，Chromium） | 套用 `guide-cards` 後，章節標題、段落標題與第一塊內容每次都在同一頁；拿掉它則只有品牌段落會落單（中文 Letter 23 次有 12 次、英文 A4 有 10 次、中文 A4 有 3 次） |
| 擋下 JavaScript 檔案後再印（Chromium） | 頁數和正常載入相同，13 段全部有內容。這份建置早於 `show-hero-before-hydration`，首屏文字仍是透明；目前的原始碼已改為只做位移，不受影響 |
| 計算後樣式（Chromium、Firefox、WebKit） | 標記的元素不透明且無位移、導覽列隱藏、`break-inside` 與 `print-color-adjust` 皆生效。`guide-heading`、`guide-cards` 與 `transition: none` 是試過三個瀏覽器後才加的，只在 Chromium 重試過，Firefox 與 WebKit 由 E2E 驗收 |
| 四張比較表在 A4 可用寬度 | 兩語系都沒有水平溢出，不會被裁掉欄位 |

頁數沒有變少是預期的：原本的空白頁換成真正的內容，指南就有這麼長。

## Goals

- 任何時候列印首頁，都印得出完整且讀得清楚的指南。
- 規則集中在一處，標記與規則有測試綁住，改名不會無聲失效。
- 螢幕上的畫面完全不變。

## Non-Goals

- 列印按鈕、頁碼、頁首頁尾、`@page` 紙張設定。
- 縮小段落間距來減少頁數；一頁版的規則由之後的速查表負責。
- `/tour`、`/quiz`、`/scoreboard` 的列印；JavaScript 載入失敗時螢幕上段落透明。

## Decisions

### D1: 以 `data-print` 屬性標記，共八個新值，另沿用既有的 `hide`

**Choice**：每個元素只有一個值，值以 `guide` 開頭，與既有的 `sheet`、`court` 分開。

| 值 | 意義 | 掛在 |
|---|---|---|
| `guide` | 首頁根元素，限定整組規則的範圍 | `app/[locale]/page.tsx` 最外層 `<div>` |
| `guide-section` | 進場前為透明的段落 | `Section.tsx` 的 `motion.section` |
| `guide-divider` | 進場前為透明的章節分隔，且不可切斷、要接著下一段 | `PartDivider.tsx` 的 `motion.div` |
| `guide-heading` | 段落的標籤與標題，不可落單在頁尾 | `Section.tsx` 內 `<div className="mb-8">` |
| `guide-ink` | 深底區塊，改白底深字 | `Hero.tsx` 的 `<section>`、`Conclusion.tsx` 的 `<section>`、`HighlightBox.tsx` 的 `Card`、`ComparisonTable.tsx` 表頭的 `TableRow` |
| `guide-block` | 不可切斷的卡片 | `TipCard.tsx`、`MythRow.tsx`、`BrandCard.tsx` 的 `Card` |
| `guide-cards` | 卡片格線，列印時改為可換行的 flex，標題才不會落單（見 D4） | `BrandsSection.tsx` 的格線容器 `<div className="my-8 grid …">` |
| `guide-figure` | 不可切斷且保留底色的圖 | `CourtDiagram.tsx` 最外層 `<div>` |
| `hide`（既有） | 列印時隱藏 | `TocBar.tsx` 的 `<nav>`；`Hero.tsx` 四個裝飾（背景光暈、透視場地外層、浮球外層、向下箭頭外層）；`HeroTourCta.tsx` 最外層 `<div>`；`Conclusion.tsx` 下一步連結的外層 `<div className="mt-10 flex flex-wrap …">` |

屬性一律直接寫字面量，不匯出常數；標記與 CSS 的一致性由測試比對實際渲染結果與 CSS 檔（test-plan 的「一一對應」）。`Card`、`TableRow`、`motion.*` 都會把其餘 props 傳到 DOM，不需改 `components/ui/**`。

`Conclusion` 右下角與 `HighlightBox` 右上角的裝飾圓不加標記：`guide-ink` 會讓後代背景變透明，圓形自然消失。

**Alternatives considered**：
- 全部寫 Tailwind 的 `print:` class：`visual-export` 規定列印樣式集中且以 `data-print` 選取，不採用。
- 用空白分隔多個值配 `~=`：既有選擇器都是 `=`，單值已足夠表達，不引入第二種寫法。
- 照 `PrintSheet` 匯出常數：值分散在 10 個以上的元件，常數仍無法讓 CSS 引用，只多一層間接。

### D2: CSS 定稿

`app/globals.css` 的 `@media print` 區塊內，接在 `[data-print="court"] > div { … }` 之後加入：

```css
  /* 首頁指南。段落與章節分隔的透明與位移由 motion 寫在行內樣式，必須用 !important 才蓋得過。 */
  body:has([data-print="guide"]) > header {
    display: none !important;
  }

  /* 導覽列與目錄列不印，首屏為它們預留的高度一併歸零。 */
  [data-print="guide"] {
    --site-nav-h: 0px;
    --toc-bar-h: 0px;
  }

  [data-print="guide-section"],
  [data-print="guide-divider"] {
    opacity: 1 !important;
    transform: none !important;
  }

  /* 瀏覽器預設不印背景色，深底上的白字會看不清楚，一律改白底深字。
     表頭列帶有顏色過場，不關掉的話剛切換到列印時還是原來的深底。 */
  [data-print="guide-ink"],
  [data-print="guide-ink"] * {
    border-color: var(--border);
    background: transparent;
    color: var(--foreground);
    transition: none;
  }
  [data-print="guide-ink"],
  [data-print="guide-ink"] > * {
    min-height: 0;
  }

  /* 球場圖外框的白字需要綠底才讀得到。 */
  [data-print="guide-figure"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  [data-print="guide-divider"],
  [data-print="guide-heading"],
  [data-print="guide-ink"],
  [data-print="guide-block"],
  [data-print="guide-figure"],
  [data-print="guide"] tr,
  [data-print="guide"] li {
    break-inside: avoid;
  }
  [data-print="guide-divider"],
  [data-print="guide-heading"] {
    break-after: avoid;
  }

  /* Chromium 有時會忽略標題與 CSS grid 之間的 break-after: avoid，標題會單獨留在前一頁；
     列印時改成可換行的 flex，間距沿用元件的 gap，紙張寬度足夠時維持兩欄。 */
  [data-print="guide-cards"] {
    display: flex;
    flex-wrap: wrap;
  }
  [data-print="guide-cards"] > * {
    flex: 1 1 16rem;
  }
```

- **`!important` 只用在行內樣式與隱藏**：Tailwind v4 的 utilities 在 `@layer utilities`，`globals.css` 這一段不在任何 layer，未分層的一般宣告本來就優先於分層的一般宣告。`Section` 既有的 `motion-reduce:opacity-100!` 是分層的 `!important`，會優先於這裡的 `!important`，但兩者的值相同。
- **`:has()`**：既有規則已在使用；不支援的舊瀏覽器只會多印導覽列，內容仍在。
- **變數歸零**：`getNavHeightPx()` 讀的是 `<html>` 上的值，這裡只改首頁根元素以下，不影響捲動門檻。
- `min-height` 只針對首屏的 `<section>` 與其內層；其他 `guide-ink` 元素沒有最小高度，套用後不變。
- `-webkit-` 前綴供較舊的 Chrome 與 Safari 使用。

同檔列印樣式開頭的長註解改兩處：第一行 `matchmaker 列印樣式。` 改為 `列印樣式：對戰分配頁的列印版，以及首頁指南。`；`避免這條 matchmaker 專屬的列印需求外溢到 matchmaker 以外的路由（例如 /` 換行 `或 /quiz）的列印行為。` 改為 `避免這條 matchmaker 專屬的列印需求外溢到其他路由（例如 /quiz）的列印行為；首頁以自己的 body:has([data-print="guide"]) 規則隱藏 navbar。`。其餘文字不動。

**Alternatives considered**：
- 列印前以 JavaScript 把所有段落設為可見（`beforeprint`）：手機瀏覽器的支援不一致，且 JavaScript 沒載入時無效；CSS 就能解決。
- 改用 `print-color-adjust: exact` 印出所有深底：大面積深色耗墨，貼在球場也不好讀。
- 球場圖改成白底黑線：要重畫整張圖的配色，且失去廚房區的綠色辨識。

### D3: 清單與表格列以首頁根元素限定，不逐一標記

**Choice**：`[data-print="guide"] tr`、`[data-print="guide"] li`。術語卡、好習慣清單、實力分級都是 `li`，兩條規則就涵蓋。兩條分開寫、不用 `:is(tr, li)`，測試以逗號拆選擇器時才不會切錯。

**Alternatives considered**：在 `ShotTermsSection` 等三個元件逐一加標記：多改三個檔，效果相同。

### D4: 標題不落單

**Choice**：`Section` 的標題區與 `PartDivider` 加 `break-after: avoid`。試印時只對 `h3` 設定，結果標題移到下一頁、上方的橘色小標籤留在前一頁，因此標記放在包住兩者的外層。`PartDivider` 沒有設定時，數字與標題會分在兩頁。

品牌段落只靠 `break-after` 不夠：標題後面緊接 CSS grid，Chromium 有時會把標題單獨留在前一頁，是否發生取決於標題落在頁面的哪個高度（查證結果第 3 點）。因此格線容器加 `guide-cards`，列印時改為 `display: flex`。改動只在列印區塊，螢幕上仍是原本的 grid。

其他標題後面緊接 grid 的段落是 `ShotTermsSection` 與 `PlayHabitsSection`，同樣的測試沒有出現落單，不加標記；`KitchenSection` 的 grid 前面有段落文字，也沒有出現。

**Alternatives considered**：
- 每個段落都從新的一頁開始：頁數大增，短段落會留下大片空白。
- 品牌格線改 `display: block`：標題也不落單，但 `gap` 失效要另寫間距，卡片變成單欄，中文 A4、英文 A4 與英文 Letter 各多一頁。
- flex 子項寫死 `width: 48%`：窄紙張（例如 A5）上兩欄放不下，每張卡只剩半寬並排成一欄。
- 拿掉 `guide-heading` 的 `break-inside: avoid`：中文 Letter 會變成只剩橘色標籤獨佔一頁。
- 只調整格線的 `margin`，或把卡片改為 `display: block`：實測仍會落單。

### D5: 不動間距

**Choice**：`Section` 的 `py-16`、`PartDivider` 的 `py-20` 照印。試印結果讀起來沒有問題，頁數由內容決定。

**Alternatives considered**：列印時減半：多一組要維護的數值，只省約一到兩頁，不在本 change 的目標內。

### D6: 授權修改的既有測試

只有一處。`tests/e2e/specs/visual-export.spec.ts` 的「非 matchmaker 路由的全站導覽不受列印樣式影響」：

- `await page.goto("/");` 改為 `await page.goto("/quiz");`
- 上方註解 `收斂，SHALL NOT 外溢到 matchmaker 以外的路由——在沒有 PrintSheet 的首頁驗證` 改為 `收斂，SHALL NOT 外溢到其他路由——首頁另有自己的列印規則，這裡以測驗頁驗證`

測試名稱、斷言與同檔其他測試一律不改。`app/globals.print.test.ts`、`Section.test.tsx`、`PartDivider.test.tsx`、`Hero.test.tsx`、`TocBar.test.tsx`、`Conclusion*.test.tsx`、`page.zh-text` 快照（只記錄文字與 `aria-label`）預期不改即綠；轉紅時停下回報。

**Alternatives considered**：刪掉這條測試：它仍守住「對戰分配的規則不外溢」，保留。

### D7: 測試放在哪一層

- 標記掛在正確元素上：單元測試渲染整個首頁（`render(await HomePage({ params }))`，寫法同 `page.en.test.tsx`），不 mock motion。
- CSS 內容：讀 `app/globals.css` 原始文字。happy-dom 不計算 media query，與既有兩支 CSS 測試相同。解析用的小函式留在測試檔內，不抽共用、不改 `globals.reduced-motion.test.ts`。
- 瀏覽器實際效果：Playwright 的 `page.emulateMedia({ media: "print" })`，既有列印測試已在五個瀏覽器 project 使用。計算後樣式正確不代表分頁結果正確（品牌段落就是例子），分頁由 preview 時輸出中英 A4 與 Letter 四份 PDF 逐頁確認。

E2E 的共用斷言放 `tests/e2e/helpers/guide-print.ts`，中英兩支 spec 共用：

```ts
import type { Page } from "@playwright/test";
import type zhMessages from "@/messages/zh-TW.json";

/** 開啟首頁後不捲動直接模擬列印，檢查指南可見、導覽與操作不印，再切回螢幕確認沒有殘留影響 */
export async function expectGuidePrintsWithoutScrolling(
	page: Page,
	path: "/" | "/en",
	messages: typeof zhMessages,
): Promise<void>;
```

### D8: 審查處置

2026-12-23 獨立審查（與 `add-error-pages-and-landmarks` 一起）：本 change 只有 1 個 suggestion，已採納。

- 刪掉高度變數歸零或深底區塊的框線顏色，單元測試仍全綠 → 在既有 it「列印時隱藏全站導覽列的規則以首頁標記限定」「深底區塊列印時改為白底深字，球場圖保留底色」各補一筆斷言（regression guard）。

## 文案

沒有新增或修改任何使用者可見文字，兩個翻譯檔都不動。

## 新增翻譯用語

無。

## Risks / Trade-offs

- [Risk] 新的卡片或深底區塊忘了加標記 → Mitigation：「深底區塊、卡片與球場圖都帶列印標記」檢查首頁**每一張** `data-slot="card"`，漏標即紅。不是 `Card` 的深底區塊仍靠審查。
- [Risk] 日後有段落在標題後面直接放 grid，標題可能再度落單，計算後樣式的測試抓不到 → Mitigation：新的卡片格線沿用 `guide-cards`；tasks 5.5 逐頁檢查中英 A4 與 Letter。
- [Risk] Safari 與手機的列印未實測，瀏覽器對分頁規則的支援不一 → Mitigation：分頁規則不支援時只是切斷或標題落單，內容仍完整；WebKit 的計算後樣式已由 E2E 涵蓋，實機列印請使用者確認（Open Questions）。
- [Risk] 球場圖保留綠底較耗墨 → Mitigation：全文件只有這一張圖，圖外文字的可讀性優先。
- [Risk] 跨頁的表格在頁尾會留下一小段外框線（外框屬於表格外層，不屬於某一列） → Mitigation：只影響美觀，接受；表頭會在下一頁重複，仍讀得懂。
- [Risk] 列印版面變窄使首屏縮短，可能觸發下方段落的淡入 → Mitigation：進場動畫本來就只播一次，提早播完不影響內容。
- [Risk] `change/site-editorial-redesign` 分支日後合併會衝突 → Mitigation：標記集中在 D1 的表，重新套用後由單元測試檢查。

## Migration Plan

純前端樣式，部署即生效；回退只需還原 commit，沒有資料或設定變更。

## Open Questions

1. iPhone Safari、Android Chrome 與桌面 Safari 的實際列印（或另存 PDF）結果，上線後請使用者各印一次確認；不阻擋合併。
