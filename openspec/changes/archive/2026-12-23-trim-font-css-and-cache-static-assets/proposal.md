# Proposal: trim-font-css-and-cache-static-assets

## Why

每一頁（含英文頁）都會載入一份 514,721 bytes（gzip 約 186 KB）的字型 CSS，瀏覽器要下載並解析完才會畫出第一個畫面；其中同一批 108 個 Noto Sans TC 字型檔被 5 個字重各宣告一次。另外，`/_next/static/` 下檔名帶雜湊、內容不會變的 JS、CSS 與字型，回訪時仍要逐檔向伺服器重新驗證。兩者各改一個檔案即可處理，全站首次開啟與回訪都受益。

數字為 propose 時對既有建置產物 `nextjs-pickball/.open-next`（2026-12-23 產生）的實測；「改後大小」為估算值，以重新建置後的實測為準。

## What Changes

- **中文字型只宣告一次**：`nextjs-pickball/app/fonts.ts` 的 Noto Sans TC 由 5 個固定字重改為可變字重（`weight: "variable"`）。`@font-face` 由 540 條減為 108 條，字型 CSS 估算由 514,721 bytes（gzip 約 186 KB）降到約 104 KB（gzip 約 37 KB）。下載的字型檔不變。
- **帶雜湊的建置檔長效快取**：新增 `nextjs-pickball/public/_headers`，只對 `/_next/static/*` 設 `Cache-Control: public,max-age=31536000,immutable`。`icon.svg`、HTML 與 API 的快取不變。
- **唯一的外觀差異**：`font-semibold`（600）的內文字型目前因為沒有宣告 600，瀏覽器以 700 代替；改後會以真正的 600 呈現，約 35 處略細、英數字略窄。300、400、500、700、900 的呈現不變；計分板大數字用 Bebas Neue，不受影響（design D2）。
- **Outfit 不改**：同樣可改為可變字重，但實測 gzip 只少 66 bytes，不值得改動（design D3）。
- 不新增相依，沒有使用者可見文案，沒有 **BREAKING** 變更。

依據：

- OpenNext「Static Assets Caching」：<https://opennext.js.org/cloudflare/caching>（預設為 `max-age=0`＋`must-revalidate`，`next.config.ts` 的 `headers` 不會套用到這些檔案，建議以 `public/_headers` 設定）
- Cloudflare Workers `_headers`：<https://developers.cloudflare.com/workers/static-assets/headers/>
- Next.js Font API：<https://nextjs.org/docs/app/api-reference/components/font>（字重陣列用於非可變字型）

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `pickleball-guide-page`：ADDED「中文字型以單一可變字重載入」。既有「字型保留三套並由 nextjs-pickball/app/fonts.ts 以 next/font/google 載入」不改：它沒有規定字重，內容在本 change 後仍全部成立；且本文已 497 字元，加字會超過 500 字元而多一個 WARNING（design D5）。
- `dev-workflow`：ADDED「帶雜湊的建置檔以長效快取回應」。

## Impact

- **產品程式碼**：修改 `nextjs-pickball/app/fonts.ts`（一行）；新增 `nextjs-pickball/public/_headers`。
- **測試**：新增 `nextjs-pickball/app/fonts.test.ts`（2 個 it）、`nextjs-pickball/static-asset-headers.test.ts`（2 個 it）。既有測試不需修改；不新增 E2E（dev server 不經 Workers 靜態資源，驗不到 `_headers`）。
- **文件**：`nextjs-pickball/CLAUDE.md` 的部署節加一條、字型規範加一句。
- **建置**：仍須能連到 Google 字型服務，請求數與下載的字型檔不變。
- **不改**：`wrangler.jsonc`、`open-next.config.ts`、`next.config.ts`、`globals.css`、任何元件、後端、核心套件、lockfile。無 migration、無遠端 Cloudflare 操作。
- **未驗證**：正式站目前的回應標頭沒有實測；部署由使用者 push 觸發，push 後的確認指令列在 tasks §6。
