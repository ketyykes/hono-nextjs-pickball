# Proposal: self-host-fonts

## Why

`next/font/google` 在沒有快取時，每次建置與啟動 dev server 都要即時向 Google 下載約 110 個字型檔，任何一次下載失敗或回傳無法解析的內容，建置就失敗。2026-12-23 本機實測：OpenNext build 連續 3 次失敗，dev server 當天 7 次中 5 次起不來。本專案 push 即自動部署，正式站部署會因此隨機失敗；已部署的網站與訪客不受影響。

次數為本站當天的維運紀錄，樣本少，不代表長期失敗率。

## What Changes

- **字型檔改由 npm 套件提供**：新增三個相依並釘住版本——`@fontsource-variable/noto-sans-tc@5.3.2`、`@fontsource-variable/outfit@5.3.1`、`@fontsource/bebas-neue@5.3.1`（皆為 OFL-1.1）。`pnpm install` 時隨其他套件一起取得，建置與開發不再連線到 Google。
- **字型不變**：仍是同樣三套字型、同名的 CSS 變數、可變字重、`font-display: swap` 與 unicode-range 分片。propose 時逐檔比對套件與目前正式建置產物的 112 個字型檔，每個字的輪廓、字寬、字重變化與行高數值全部相同（design D1）。
- **保留載入體驗**：後備字型的度量調整與三個拉丁字集檔案的預先載入都保留，改由 `nextjs-pickball/app/fonts.css` 與 `app/fonts.ts` 自行宣告。
- 沒有使用者可見文案，沒有 **BREAKING** 變更。

依據：

- Fontsource 使用方式與預先載入：<https://fontsource.org/docs/getting-started/install>、<https://fontsource.org/docs/getting-started/preload>
- Next.js 匯入套件的樣式表：<https://nextjs.org/docs/app/getting-started/css>（External stylesheets）

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `pickleball-guide-page`：
  - REMOVED「字型保留三套並由 nextjs-pickball/app/fonts.ts 以 next/font/google 載入」，由 ADDED「字型保留三套並由 nextjs-pickball/app/fonts.ts 以套件內的字型檔載入」取代（名稱與其中一個 Scenario 都要改，validate 不允許 MODIFIED 移除 Scenario，因此不用 RENAMED＋MODIFIED）
  - MODIFIED「中文字型以單一可變字重載入」：改以套件樣式表描述，呈現規則不變
  - ADDED「拉丁字集預先載入並以調整過度量的後備字型銜接」
- `dev-workflow`：ADDED「建置與開發不連線到字型服務」

## Impact

- **產品程式碼**：改寫 `nextjs-pickball/app/fonts.ts`；新增 `nextjs-pickball/app/fonts.css`；修改 `nextjs-pickball/app/site-document.tsx`。
- **相依**：`nextjs-pickball/package.json`、`pnpm-lock.yaml` 新增三個套件，解壓後合計約 4.8 MB，沒有安裝腳本，也沒有再相依其他套件。字型檔不進 repo。
- **測試**：改寫 `nextjs-pickball/app/fonts.test.ts`（2 → 5 個 it）、新增 `nextjs-pickball/app/site-document.test.tsx`（1 個 it）；兩個 E2E 檔各改一行過時的註解。不新增 E2E。
- **文件**：`nextjs-pickball/CLAUDE.md` 兩處、`nextjs-pickball/README.md` 一處。
- **不改**：`globals.css`、`next.config.ts`、`open-next.config.ts`、`wrangler.jsonc`、`public/_headers`、任何元件、後端、核心套件、資料庫。
- **順序**：在 `show-hero-before-hydration` 合併之後開工。其他進行中的 change 都不改 `package.json` 與字型檔；`CLAUDE.md` 若有衝突以合併後內容為底。
- **未驗證**：Windows 上的字形渲染（套件檔案多了 hinting 資料，見 design Risks）；正式站部署由使用者 push 觸發。
