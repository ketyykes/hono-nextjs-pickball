# Proposal: label-home-toc-landmark

## Why

2026-12-29 以 axe 稽核全站 32 頁的中英文版。首頁有兩個導覽區（網站導覽列與目錄列），都沒有名稱，讀屏使用者列出導覽區時分不出哪一個是目錄。

## What Changes

- 目錄列加上名稱，取畫面上既有的「目錄」／「Contents」。

沒有 **BREAKING** 變更，不新增相依、文案，不改後端與畫面。

同一次稽核的其他項目不處理：

- 首屏導覽列的對比：導覽列疊在深色首屏上，工具以淺色頁面底色計算，屬誤判。
- 比較表在 Safari 不能以鍵盤橫向捲動：要讓表格可聚焦，桌機會多出 4 個不必要的 Tab 停留點，利弊相當，交由使用者決定。
- 計分板「贏這球」按鈕的可見文字與可及名稱不同：可及名稱是既有規格與術語表定案的用語。
- `/health`（內部頁）沒有 h1、互動體驗的進度點不在地標內：影響很小。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `pickleball-guide-page`：ADDED「目錄列的無障礙名稱」；MODIFIED「首頁的英文語系呈現」（快照的無障礙名稱）

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`components/guide/TocBar.tsx`
- **測試**：更新 `components/guide/{TocBar,TocBar.en}.test.tsx`、首頁快照
- **不動**：其餘全部
