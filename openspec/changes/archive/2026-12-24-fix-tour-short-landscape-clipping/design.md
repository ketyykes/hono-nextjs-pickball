# Design: fix-tour-short-landscape-clipping

## Context

- 橫放版面（`short` 變體：寬至少 480px、高最多 480px）為左文右圖的 grid，外層 flex 垂直置中，下方留 `pb-14` 給「跳過」按鈕。
- 溢出的都是左欄文字。左欄不會與右下角的「跳過」重疊，可以用到下方保留的空間。

## Goals

- 640×290 以上，六段在兩個語系都不裁切、不與「跳過」重疊。

## Non-Goals

- 不處理更小的視窗；不調整直放與桌面。

## Decisions

### D1：外層 `short:items-start` 與 `short:pt-2`，內層 grid `short:my-auto`

上下的 auto margin 在放得下時平分剩餘空間，等於置中；放不下時為 0，內容從上方開始、只往下延伸。`pt-2` 讓標題與導覽列之間留 8px；放得下時整體因此低 4px。

初版用 `items-center-safe`（`align-items: safe center`），需要 Safari 17.6 或 Chrome 115 以上。Next.js 的預設目標是 Safari 16.4 與 Chrome 111，較舊的 iPhone 會退回原本的置中、標題照樣被切，因此改用 auto margin。

### D2：右側的圖加 `short:self-start`

grid 的右欄原本垂直置中，左欄變長時圖會被帶著下移，英文的球場大小與兩跳規則會碰到「跳過」。靠上後，圖的位置與左欄長度無關。

**Trade-off**：左欄比圖高的橫放尺寸，圖會比現在高一些；左右上緣對齊。

**Alternatives considered**：
- 縮小標題字級：只有廚房段夠用，另外兩段仍被切。
- 另外新增更矮的斷點：多一組要維護的尺寸，且 D1 已涵蓋。

**量測**（正式建置，注入等效樣式）：640×290、640×300、667×290、720×290、802×290、844×290、802×293、640×360、844×390、667×375、932×430，兩語系六段全部通過。

**更小的視窗**（規格不保證）：568×320 的英文兩跳規則原本切標題，現在改為切下方的切換按鈕，只露出一部分。這個尺寸原本就放不下，標題優先。

## 文案

沒有新增或修改。**新增翻譯用語**：無。

## 既有測試

`tests/e2e/helpers/tour-narrow-layout.ts` 的 `LANDSCAPE_VIEWPORTS` 加 `{ width: 640, height: 290 }`，既有的檢查項目與其他尺寸不變。

## Risks

- [Risk] 圖的位置改變影響其他橫放尺寸 → Mitigation：E2E 五種橫放尺寸都檢查，並目視 844×390。

### 審查處置

獨立審查：0 critical、2 warning、4 suggestion，全部處理。

- 新增的規則寫成六個 stage 都適用，實作只改三個：規格限定為這三個。
- `safe center` 在舊瀏覽器無效：改用 auto margin（D1）。審查以 204 種橫放尺寸量測這個寫法，兩語系皆無違規。
- 與「stage 垂直置中」的條文字面不一致：規格註明這是例外。
- 更小視窗的取捨、整體低 4px、受影響的尺寸：補進 design 與 proposal。
