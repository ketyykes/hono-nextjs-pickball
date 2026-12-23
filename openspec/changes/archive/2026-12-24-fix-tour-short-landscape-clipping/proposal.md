# Proposal: fix-tour-short-landscape-clipping

## Why

主規格保證互動體驗在 640×290 以上的橫放視窗不裁切，實際上沒有做到。以正式建置量測 640×290（2026-12-23）：

| 段落 | 中文 | 英文 |
|---|---|---|
| 球場大小 | 標題上緣被切 1px | 17px |
| 兩跳規則 | 正常 | 20px |
| 廚房 | 正常 | 9px |

英文在 640×300、667×290 等尺寸也會被切，球場大小在 802×290 與 844×290 仍差 2.5px。E2E 只測到 640×360 與 802×293，沒有涵蓋下限。

原因：內容在畫面中垂直置中，放不下時往上下兩邊溢出；上方被導覽列遮住，下方替「跳過」按鈕保留的空間卻還空著。

## What Changes

- 這三段在橫放時若放不下，改為從上方開始排；放得下時仍置中（上方多留 8px，所以整體低 4px）。
- 右側的圖改為靠上，不會跟著往下碰到「跳過」。
- E2E 加入 640×290。

沒有 **BREAKING** 變更，不改文案與字級。

## Capabilities

### New Capabilities

無。

### Modified Capabilities

- `tour-experience`：MODIFIED「互動體驗在手機橫放時不裁切」（兩個 Scenario 的視窗清單加 640×290，並寫明放不下時的排法）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`components/tour/stages/{CourtSize,TwoBounce,KitchenViolation}Stage.tsx`（只加 `short:` class）
- **測試**：`tests/e2e/helpers/tour-narrow-layout.ts` 的 `LANDSCAPE_VIEWPORTS` 加一筆
- **不動**：直放與桌面的版面、其他三段、翻譯檔、`globals.css`
