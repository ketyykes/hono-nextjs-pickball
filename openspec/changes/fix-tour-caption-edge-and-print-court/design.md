# Design: fix-tour-caption-edge-and-print-court

## Context

- 互動體驗六個段落的外層容器都有 `max-[375px]:px-4`。Tailwind 4 的 `max-[375px]` 是 `width < 375px`，所以 375px 起沒有內距。標題另有 `min-[375px]:max-md:px-10 short:px-0`，用來避開左側進度條；廚房段落的說明文字只有 `max-w-md`（448px），比手機寬，文字就排到邊緣。
- 其他段落的說明文字已有內距或寬度較窄，量測皆不小於 16px。標題最窄處為 11.5px（中文 375px 寬），字大且置中，本次不動。
- 首頁列印的球場圖外框在紙上高約 254mm，又設定不可跨頁切斷，所以一定獨佔一頁。

## Goals

- 常見手機寬度下，說明文字離螢幕側邊至少 16px。
- 列印時球場圖能接在前文之後，圖中文字仍可讀。

## Non-Goals

- 不調整標題、字級與其他段落。
- 不改螢幕上的球場圖。

## Decisions

### D1：說明文字沿用標題的內距

`KitchenViolationStage.tsx` 的 `motion.p` 加上 `min-[375px]:max-md:px-10 short:px-0`。

**Rationale**：與同段標題的左右緣一致，也避開進度條；`short:`（手機橫放）本來就由外層容器留白，要歸零。以正式建置注入相同樣式試算 11 種尺寸、中英、Chromium 與 WebKit：文字離邊緣皆不小於 17px，段落不超出可視高度，與「跳過」按鈕最近 15px、不重疊。

**Alternatives considered**：
- 把外層改成 `max-md:px-4`：會同時改變六個段落的圖與標題寬度，範圍過大。

### D2：列印時球場圖上限 150mm

`globals.css` 的 `@media print` 內：

```css
  /* 球場圖外框的白字需要綠底才讀得到。
     圖不可跨頁切斷，照螢幕大小會佔滿一張紙、讓前一頁大半空白，所以限制高度。 */
  [data-print="guide-figure"] {
    margin-block: 1.5rem;
    padding-block: 1.5rem;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  [data-print="guide-figure"] svg {
    max-height: 150mm;
  }
```

**Rationale**：試算 120、130、140、150mm，四份輸出的總頁數都各少 1 頁（A4 中文 15、英文 17；Letter 中文 16、英文 19），取最大的 150mm，讓圖中文字盡量大。

**Trade-off**：英文 Letter 的前文較長，球場圖仍在下一頁，但會與比較表同頁。再縮小到能放進第 2 頁，圖中最小的字會低於 6pt。

## 文案

沒有新增或修改。**新增翻譯用語**：無。

## 既有測試

不修改既有斷言，只在既有檔案加測試。

## Risks

- [Risk] 說明文字變成較多行，矮螢幕放不下 → Mitigation：D1 已試算；既有 test「直放高度較矮時…不裁切且不與跳過按鈕重疊」與「320px 寬時…」照常涵蓋。

### 審查處置

獨立審查：0 critical、1 warning、3 suggestion，全部處理。

- 主規格「375px 以上的版面不變」不允許這次新增的 class：delta 加 MODIFIED，只擴充例外。
- 「實際輸出」沒有判定條件：tasks 5.6 寫明邊界與判定方式。
- 球場圖高度更正為約 254mm；overview 與 proposal 註明英文 Letter 的例外。
- 審查另外發現既有問題：`/en/tour` 在 640×290 時廚房段落標題超出上緣 9px，改動前後相同，不在本次範圍，列為後續。
