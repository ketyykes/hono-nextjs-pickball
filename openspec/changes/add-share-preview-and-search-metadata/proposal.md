# Proposal: add-share-preview-and-search-metadata

## Why

把本站連結貼到 LINE、Facebook 等聊天群組時沒有預覽圖；即時看板與對戰分配五頁的說明仍是全站預設的「規則與球拍選購…」，計分板的說明也沒有反映落地得分制與錄影。另外，搜尋引擎沒有網站地圖可讀，`/scoreboard?match=…` 這類帶參數的網址也沒有宣告主要網址。這些是轉傳與搜尋的入口，一次補齊即可。

本 change 只補齊基礎標記，不預估流量改善幅度，目前也沒有收錄狀況的實測資料。

依據：

- 本站稽核第 4～7 項（`~/pickball-e2e-resume/research/round-1.json` 本 change 的 `scope`、`risks`、`factCheck`）。
- 同類工具以公開頁承接搜尋流量：KeepTheScore 的網站地圖約 230 個網址（<https://keepthescore.com/sitemap.xml>，2026-12-23 讀取），其自然搜尋占 39.25%（Similarweb **估算值**，<https://www.similarweb.com/website/keepthescore.com/>）。
- Google 說明文件：網站地圖須用絕對網址，`<priority>` 與 `<changefreq>` 會被忽略（<https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap>）；要讓 `noindex` 生效，頁面不可被 robots.txt 擋下（<https://developers.google.com/search/docs/crawling-indexing/block-indexing>）。

先前的 `i18n-launch` 與 `docs/followup-runbook-f1-f4.md` 把這批列為後續候選，並註明須先決定正式網域來源；本 change 採用 README 已記載的正式站網址。

## What Changes

- **正式站網址集中在一處**：新增 `nextjs-pickball/lib/site-origin.ts` 的 `SITE_ORIGIN`；layout 以它設定 `metadataBase`。
- **分享預覽圖**：中英各一張 1200×630 靜態 PNG，由 layout 的 `openGraphFor` 統一輸出圖片、網站名稱與類型。各頁仍不得回傳 `openGraph`。附重新產圖的腳本。
- **主要網址（canonical）**：九個公開頁的兩語系各指向自己的正式網址；`/scoreboard?match=…` 指向 `/scoreboard`。登入、健康檢查、即時看板與找不到頁面不宣告。
- **網站地圖與 robots**：新增 `/sitemap.xml`（18 個網址）與 `/robots.txt`。
- **頁面描述**：新增對戰分配五頁與即時看板的中英描述，改寫計分板的描述。
- 不新增相依，沒有 **BREAKING** 變更。

不做：每頁不同的預覽圖或執行期產圖；購買或更換網域、改 Cloudflare 設定；提交 Search Console、追蹤碼、JSON-LD；改動 hreflang（維持 `Link` 標頭）。

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `i18n`
  - ADDED「分享預覽圖與網站資訊由 layout 統一提供」「公開頁宣告自己語系的主要網址」「提供網站地圖與 robots」
  - MODIFIED「兩個語系的公開頁開放搜尋索引並宣告語系對應」（`openGraphFor` 多收文字參數、多回傳三個欄位）
  - MODIFIED「各頁 metadata 依語系產生」（`extra` 可帶 `alternates`；中文描述不再限定為變更前的值）
  - MODIFIED「對戰分配五頁各有依語系的頁面標題」（回傳值由只含 `title` 改為含描述與主要網址）
- `tour-experience`：REMOVED「`/tour` 之 metadata」、ADDED「`/tour` 的標題、描述與搜尋收錄」。只是為了刪除「目前不提供 sitemap」這個 Scenario（MODIFIED 不能刪除既有 Scenario），標題、描述與開放索引的規定不變
- `scoreboard`：MODIFIED「`/scoreboard` 之 metadata」（新的描述）
- `live-board`：ADDED「看板頁有自己的描述且不宣告主要網址」。既有「看板頁的路由與不被索引」內容仍全部成立，不需 MODIFIED

`quiz` 不需 delta：標題與描述不變，新增的主要網址由 `i18n` 規範。

## Impact

- **產品程式碼**（皆在 `nextjs-pickball/`）
  - 新增：`lib/site-origin.ts`、`app/sitemap.ts`、`app/robots.ts`、`public/share-preview-zh-TW.png`、`public/share-preview-en.png`、`scripts/build-share-images.mjs`
  - 修改：`i18n/seo.ts`、`i18n/page-metadata.ts`、`messages/zh-TW.json`、`messages/en.json`；`app/[locale]/` 下的 `layout.tsx`、`page.tsx`、`tour/page.tsx`、`scoreboard/page.tsx`、`quiz/page.tsx`、`matchmaker/layout.tsx`、`matchmaker/players/layout.tsx`、`matchmaker/history/page.tsx`、`matchmaker/stats/layout.tsx`、`matchmaker/data/page.tsx`（頁面檔只動 `generateMetadata`）
- **測試**：新增 5 個單元測試檔；依 design「授權修改的既有測試」修改 6 個既有測試檔
- **文件**：`nextjs-pickball/CLAUDE.md`
- **不動**：`middleware.ts`、`next.config.ts`、`wrangler.jsonc`、`open-next.config.ts`、`public/_headers`、`playwright.config.ts`、`package.json`、lockfile、後端、核心套件、資料庫
- **同批相依**：在 `add-next-step-and-live-share-entry` 之後、`add-daily-quiz-challenge` 之前合併。後者新增 `/quiz/daily` 時，須把它加入 `PUBLIC_PATHS` 並宣告主要網址，否則本 change 的守門測試會轉紅
- **已知限制**：聊天軟體會快取舊預覽，部署後不一定立即更新；實際呈現只能在部署後由使用者貼連結確認
