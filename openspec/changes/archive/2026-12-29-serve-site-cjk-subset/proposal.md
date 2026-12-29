# Proposal: serve-site-cjk-subset

## Why

2026-12-29 以正式建置量測各頁第一次開啟的下載量（375×760）：中文字型 595～1,333 KB，佔全部的七成左右；JavaScript 約 442 KB。首頁的字型就有 1,333 KB，在球場用行動網路打開時很慢，而且字是一批一批換上的。

原因是字型套件依一般中文的字頻切成 108 片，一頁要抓 9～19 片，每片大多數的字都用不到。全站中文版實際用到的只有約 1,150 個字，做成一個檔是 333 KB。

## What Changes

- 新增一份只含本站用字的中文字型，宣告在套件分片之後而優先採用。中文版每一頁只下載這一個檔，看過一頁後，其他頁不必再下載。
- 語言切換鈕的「繁體中文」與英文版也會用到的 `→`、`▲` 獨立成 3 KB 的檔，英文版不必為它們下載中文字型。
- 清單以外的字（例如球友的名字）仍由套件的分片補上，顯示的字型不變。
- 新增產生字型的腳本；產出 commit 進 repo，建置時不執行。

沒有 **BREAKING** 變更。新增一個開發相依 `subset-font`（BSD-3-Clause），不影響正式環境的程式。

不做：預先載入這份字型；減少字重範圍；拉丁字集與另外兩套字型；減少 JavaScript。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `pickleball-guide-page`：ADDED「中文版以本站用字的單一字型檔顯示」
- `dev-workflow`：MODIFIED「建置與開發不連線到字型服務」（字型檔也可以 commit 在 repo 內）
- `pickleball-guide-page`：MODIFIED「字型保留三套並由 nextjs-pickball/app/fonts.ts 以套件內的字型檔載入」

## Impact

以下路徑除另註明外皆在 `nextjs-pickball/` 下。

- **新增**：`app/site-fonts/{noto-sans-tc-site.woff2,noto-sans-tc-shared.woff2,site-fonts.css,OFL.txt}`、`scripts/{build-site-fonts.mjs,site-font-chars.ts}`
- **修改**：`app/fonts.ts`、`package.json`、`CLAUDE.md`、root `pnpm-lock.yaml`
- **測試**：新增 `app/site-fonts/site-fonts.test.ts`、`tests/e2e/i18n/site-fonts.spec.ts`
- **不動**：`app/fonts.css`、`app/globals.css`、後端、核心套件、文案
