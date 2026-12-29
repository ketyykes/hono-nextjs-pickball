# Proposal: add-king-court-sign

## Why

升降場（King of the Court）沒有官方規則，各處細節不同，主揪每次都要重講一遍。剛新增的玩法頁適合先看，現場需要的是貼在場邊的一張紙。臨打告示已經能印四上四下與贏的留場，加一個選項就能涵蓋。沒有找到使用數字，因此不預估效果。

## What Changes

- 臨打告示的「打完怎麼換人」加上「升降場」：告示換成升降場的標題與五個步驟，以每輪的分鐘數代替分數。
- 選升降場時，網址與 QR code 指向升降場玩法頁。

沒有 **BREAKING** 變更，不新增相依，不改後端。四上四下與贏的留場的告示不變。

不做：依場地數畫出場地圖；固定搭檔的版本。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `court-sign`：MODIFIED「臨打告示的內容」（原本的六條限於四上四下與贏的留場）；ADDED「升降場的告示」

## Impact

以下路徑皆在 `nextjs-pickball/` 下。

- **修改**：`components/court-sign/CourtSign.tsx`、`app/[locale]/court-sign/page.tsx`、`messages/{zh-TW,en}.json`（`courtSign`）
- **測試**：更新 `components/court-sign/CourtSign.test.tsx`、`app/[locale]/court-sign/page.test.tsx`、`tests/e2e/i18n/court-sign.spec.ts`
- **不動**：列印樣式、升降場玩法頁、後端
