# Proposal: fix-guide-text-legibility

## Why

2026-12-24 以正式建置掃描全站文字對比（375 寬，中英共 44 頁、約 6,100 個文字元素），發現三處既有問題，正式站也有：

- 首頁計分段落的深色提示卡，「雙打」「單打」粗體是深色字配深色底，對比 1.13:1，等於看不到。
- 首頁球場圖的文字在手機上只有 6～8px，對比 1.9～2.7:1，「球網」還被裁掉一半。
- 互動體驗的次要文字（年份人數、網球場面積、截擊的定義）對比 3.8:1，廚房圖中的文字 2.9～4.4:1。

## What Changes

- 提示卡內的粗體改用卡片的文字色。
- 球場圖的場地底色加深、文字改為白色並放大，「球網」移到場內，手機上圖框的左右留白縮小。
- 互動體驗的次要文字提高不透明度；廚房色帶的警戒紅調淡、「還沒落地！」改用較亮的綠色。

沒有 **BREAKING** 變更，文案不變。

不做：章節大數字（裝飾）、導覽列與目錄列在首屏上的透明狀態（疊在深色首屏上，掃描工具誤報）、互動體驗 SVG 圖中文字的大小（要重排圖中元素，另案處理）。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `pickleball-guide-page`：ADDED「首頁球場示意圖的文字可讀」「深色提示卡內的粗體與內文同色」
- `tour-experience`：ADDED「互動體驗的次要文字清楚可讀」

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`components/guide/CourtDiagram.tsx`、`components/guide/shared/HighlightBox.tsx`、`components/tour/stages/{CourtSizeStage,PlayerGrowthStage,KitchenViolationStage}.tsx`、`components/tour/stages/kitchenScene.ts`
- **測試**：新增 `components/tour/text-contrast.test.ts`；`components/guide/CourtDiagram.test.tsx` 新增 1 個 it；`tests/e2e/specs/appearance.spec.ts` 新增 2 個 test
- **不動**：翻譯檔、後端、核心套件、`package.json`
