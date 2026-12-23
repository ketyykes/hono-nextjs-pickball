# Proposal: enlarge-tour-diagram-text

## Why

互動體驗的圖會隨螢幕縮小，圖中文字也跟著縮小。在 320px 寬的手機上，「每人 = 1 萬」約 5px，「廚房線」「網」約 6px，「還沒落地！」約 7px，幾乎看不清楚；375px 寬也只有 6～8px。這些字是看懂圖的關鍵。

## What Changes

- 放大四張圖的文字，最窄版面至少 10px。
- 為了放得下：廚房名稱改為靠左、地板色帶加高；匹克球場名稱置中，英文分兩行。
- 窄螢幕的 E2E 檢查加上圖中文字的字級、範圍與重疊。

沒有 **BREAKING** 變更，文案不變，不新增相依，不改後端。

- 兩跳規則的圖在最矮的橫放手機加高 4px，圖與四拍文字的間距縮小 4px。

不做：改變其他圖的尺寸、動畫或場景座標；材質與結尾段落（圖中沒有文字）。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `tour-experience`：ADDED「互動體驗的圖中文字在手機上可讀」；MODIFIED「互動體驗在 320px 寬不裁切、不與跳過按鈕重疊」（「375px 以上的版面不變」排除本 change）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`components/tour/stages/{CourtSizeStage,PlayerGrowthStage,TwoBounceStage,KitchenViolationStage}.tsx`、`tests/e2e/helpers/tour-narrow-layout.ts`
- **測試**：新增 `components/tour/diagram-text-size.test.tsx`；既有測試零修改
- **不動**：翻譯檔、`*Scene.ts`、後端、核心套件、`package.json`
