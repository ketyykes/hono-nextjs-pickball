# Specification: i18n

## ADDED Requirements

### Requirement: 分享預覽圖與網站資訊由 layout 統一提供

每個經過 `app/[locale]/layout.tsx` 的頁面分享到社群時 SHALL 有對應語系的預覽圖、網站名稱與頁面自己的標題和描述。圖片為 `nextjs-pickball/public/share-preview-<語系>.png`，MUST 為 1200×630 的 PNG 且不超過 300 KB；網站名稱取 `navbar.brand`，替代文字取 `site.shareImageAlt`。

正式站網址的唯一來源 SHALL 是 `nextjs-pickball/lib/site-origin.ts` 的 `SITE_ORIGIN`，layout MUST 以它設定 `metadataBase`。預覽圖 SHALL 能以 `nextjs-pickball/scripts/build-share-images.mjs` 重新產生，圖上文字取自翻譯檔，任一語系的字型沒有載入時 MUST 以錯誤結束，兩張圖都不輸出。

#### Scenario: 正式站網址的格式與來源

- **WHEN** 讀取 `SITE_ORIGIN` 與 repo root `README.md`
- **THEN** 它是 `https` 的 origin，沒有路徑與尾斜線；`README.md` 中 `BETTER_AUTH_URL` 要輸入的網址與它相同
- **驗收**：`nextjs-pickball/lib/site-origin.test.ts`，it 名稱「正式站網址為 https 且不帶路徑與尾斜線」與「README 記載的正式站網址與設定相同」

#### Scenario: 依語系輸出預覽圖、網站名稱與類型

- **WHEN** 以 `zh-TW`、`en` 與各自的網站名稱、替代文字呼叫 `openGraphFor`
- **THEN** `type` 為 `website`、`siteName` 為傳入的名稱；`images` 恰一張，`url` 為 `/share-preview-<語系>.png`、寬 1200、高 630、`type` 為 `image/png`、`alt` 為傳入的文字
- **驗收**：`nextjs-pickball/i18n/seo.test.ts`，it 名稱「依語系輸出分享預覽圖、網站名稱與類型」

#### Scenario: layout 設定基準網址

- **WHEN** 以兩個語系呼叫 `app/[locale]/layout.tsx` 的 `generateMetadata`
- **THEN** `metadataBase` 為 `SITE_ORIGIN` 的 `URL`
- **驗收**：`nextjs-pickball/app/[locale]/layout.metadata.test.ts`，it 名稱「全站預設 metadata 以正式站網址為基準網址」

#### Scenario: 預覽圖檔案的格式與大小

- **WHEN** 讀取兩個語系 `openGraphFor` 指向的 `public/` 檔案
- **THEN** 皆為 PNG，寬高為 1200×630，檔案不超過 300 KB
- **驗收**：`nextjs-pickball/i18n/share-image.test.ts`，it 名稱「兩語系的分享預覽圖為 1200×630 的 PNG 且不超過 300 KB」

#### Scenario: 預覽圖可重新產生且文字正確

- **WHEN** 在 `nextjs-pickball/` 執行 `node scripts/build-share-images.mjs`
- **THEN** exit 0 並輸出兩張圖；目視兩張圖的站名與說明文字完整、使用 Noto Sans TC（中文）與 Outfit（英文），沒有缺字、截斷或與球重疊
- **驗收**：tasks.md 指令驗收 C1 紀錄

#### Scenario: 社群爬蟲取得完整的分享標籤

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以社群爬蟲的 User-Agent 且關閉 JavaScript 開啟 `/`、`/en`、`/scoreboard`、`/en/live`
- **THEN** 每頁 `head` 內的 `og:image`、`twitter:image` 為正式站網址下的該語系預覽圖，`twitter:card` 為 `summary_large_image`，`og:site_name`、`og:type`、`og:title`、`og:description` 皆為該頁該語系的值；圖片路徑回應 200 且為 `image/png`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/seo.spec.ts`，test 名稱「社群爬蟲取得的 head 含完整的分享預覽標籤且圖片可下載」（E2E 驗收，合併前 gate）

### Requirement: 公開頁宣告自己語系的主要網址

`nextjs-pickball/i18n/seo.ts` 的 `PUBLIC_PATHS` SHALL 是公開頁的唯一清單，涵蓋 `app/[locale]/` 下除 `/login`、`/health`、`/live` 以外的每個頁面。每個公開頁的 `generateMetadata` MUST 以 `canonicalFor(locale, path)` 回傳 `alternates.canonical`，值為 `SITE_ORIGIN` 下該語系的絕對網址，不帶查詢字串，英文頁指向自己的 `/en` 網址，SHALL NOT 出現 `/zh-TW`。

layout SHALL NOT 設定主要網址，否則沒有自行宣告的頁面會繼承錯誤的網址。`/login`、`/health`、`/live` 與找不到頁面 SHALL NOT 宣告。新增頁面時 MUST 歸入公開頁或不索引的頁面；不索引的頁面 MUST 設定 noindex，且 SHALL NOT 放在 `/matchmaker` 之下（會繼承該區段的主要網址）。

#### Scenario: 公開頁指向同語系的正式網址

- **WHEN** 以兩個語系呼叫 `PUBLIC_PATHS` 每一頁的 `generateMetadata`
- **THEN** 主要網址為正式站的絕對網址，例如 `/quiz` 的中文為 `<SITE_ORIGIN>/quiz`、英文為 `<SITE_ORIGIN>/en/quiz`；首頁為 `<SITE_ORIGIN>/` 與 `<SITE_ORIGIN>/en`
- **驗收**：`nextjs-pickball/app/[locale]/canonical.test.ts`，it 名稱「公開頁的主要網址指向同語系的正式網址」

#### Scenario: 不公開的頁面不宣告主要網址

- **WHEN** 以兩個語系呼叫 `layout.tsx`、`login`、`health`、`live` 頁與 `not-found.tsx` 的 `generateMetadata`
- **THEN** 回傳值皆不含 `alternates` 鍵，且不索引的頁面都不在 `/matchmaker/` 之下
- **驗收**：`nextjs-pickball/app/[locale]/canonical.test.ts`，it 名稱「不公開的頁面、找不到頁面與 layout 不宣告主要網址」（regression guard）

#### Scenario: 不索引的頁面設定 noindex

- **WHEN** 以兩個語系呼叫 `login`、`health`、`live` 頁的 `generateMetadata`
- **THEN** `robots` 的 `index` 皆為 `false`
- **驗收**：`nextjs-pickball/app/[locale]/canonical.test.ts`，it 名稱「不索引的頁面都設定 noindex」（regression guard）

#### Scenario: 每個頁面檔都已歸類

- **WHEN** 列出 `nextjs-pickball/app/[locale]/` 下所有 `page.tsx` 對應的路由
- **THEN** 恰為 `PUBLIC_PATHS` 加上 `/health`、`/live`、`/login`
- **驗收**：`nextjs-pickball/app/[locale]/canonical.test.ts`，it 名稱「每個頁面檔都列為公開頁或不索引的頁面」

#### Scenario: 帶參數的計分板仍指向原頁

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/`、`/en`、`/en/matchmaker/players`、`/scoreboard?match=m1`、`/en/scoreboard?match=m1`、`/login`
- **THEN** 前五頁各有一個 `link[rel="canonical"]`，依序指向正式站的 `/`、`/en`、`/en/matchmaker/players`、`/scoreboard`、`/en/scoreboard`；`/login` 沒有
- **驗收**：`nextjs-pickball/tests/e2e/i18n/seo.spec.ts`，test 名稱「公開頁的主要網址指向自己語系的正式網址且不帶參數」（E2E 驗收，合併前 gate）

### Requirement: 提供網站地圖與 robots

`nextjs-pickball/app/sitemap.ts` SHALL 由 `PUBLIC_PATHS` 與 `routing.locales` 產生 `/sitemap.xml`，列出每個公開頁兩個語系的絕對網址，與該頁的主要網址相同；每個項目只有網址，SHALL NOT 標示 priority、更新頻率或更新時間（前兩者 Google 不採用，後者沒有可靠來源）。

`nextjs-pickball/app/robots.ts` SHALL 產生 `/robots.txt`，允許所有爬蟲並指向網站地圖。SHALL NOT 以 `Disallow` 擋下 `/login`、`/health`、`/live`：爬蟲讀不到頁面就看不到 `noindex`。

#### Scenario: 網站地圖恰為公開頁

- **WHEN** 呼叫 `app/sitemap.ts` 的預設匯出
- **THEN** 網址不重複，恰為每個公開頁的中文與英文正式網址（本 change 完成時為九頁、18 個網址，期望清單寫死在測試中），每個項目的鍵只有 `url`
- **驗收**：`nextjs-pickball/app/sitemap.test.ts`，it 名稱「網站地圖恰為兩語系的公開頁」

#### Scenario: 網站地圖不含不索引的頁面

- **WHEN** 呼叫 `app/sitemap.ts` 的預設匯出
- **THEN** 沒有任何網址的路徑以 `/login`、`/health`、`/live` 結尾，也沒有網址含 `/zh-TW`
- **驗收**：`nextjs-pickball/app/sitemap.test.ts`，it 名稱「網站地圖不列出不索引的頁面與內部語系路徑」

#### Scenario: robots 允許抓取並指向網站地圖

- **WHEN** 呼叫 `app/robots.ts` 的預設匯出
- **THEN** 回傳 `{ rules: { userAgent: "*", allow: "/" }, sitemap: "<SITE_ORIGIN>/sitemap.xml" }`
- **驗收**：`nextjs-pickball/app/robots.test.ts`，it 名稱「允許所有爬蟲抓取並指向網站地圖」

#### Scenario: 兩個檔案可直接取得

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以不跟隨轉址的 HTTP 請求取得 `/sitemap.xml` 與 `/robots.txt`
- **THEN** 皆為 200；前者為 XML，`<loc>` 都在正式站網址下，含首頁與計分板的中英文網址，不含 `/login`、`/live`；後者為純文字且含 `Sitemap: <SITE_ORIGIN>/sitemap.xml`，不含 `Disallow`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/seo.spec.ts`，test 名稱「網站地圖與 robots 可直接取得且不經語系路由」（E2E 驗收，合併前 gate）

#### Scenario: Workers 環境下可取得

- **GIVEN** 已執行 `pnpm --filter ./nextjs-pickball preview`
- **WHEN** 以 `curl` 取得 `/sitemap.xml`、`/robots.txt`、兩張預覽圖，以社群爬蟲的 User-Agent 取得 `/` 與 `/scoreboard`，並以 Googlebot 的 User-Agent 取得 `/en/scoreboard?match=m1`
- **THEN** 皆為 200；網站地圖的 `<loc>` 數等於 `PUBLIC_PATHS` 筆數乘以語系數；圖片為 `image/png`；`/` 與 `/scoreboard` 的 `og:image` 都在 `</head>` 之前；`/en/scoreboard?match=m1` 在 `</head>` 之前恰有一個主要網址，指向正式站的 `/en/scoreboard`
- **驗收**：tasks.md 指令驗收 C3 紀錄

## MODIFIED Requirements

### Requirement: 各頁 metadata 依語系產生

`nextjs-pickball/app/[locale]/` 下有自有 metadata 的頁面（例如 `login`、`scoreboard`、`tour`、`quiz`、`health`）與 `not-found.tsx` SHALL 匯出 `generateMetadata`，以 `params` 的語系（not-found 拿不到時改用 `getLocale()`）呼叫 `nextjs-pickball/i18n/page-metadata.ts` 的 `pageMetadata(locale, namespace, extra)`：`title` 取該 namespace 的 `metaTitle`；namespace 有 `metaDescription` 時才輸出 `description`；`extra`（`robots`、`alternates`）原樣併入；沒有值的欄位 SHALL NOT 以 `undefined` 出現。首頁的標題與描述沿用 layout，只回傳 `alternates`。SHALL NOT 匯入整份翻譯檔取靜態 metadata。

#### Scenario: helper 依語系取標題與描述

- **GIVEN** 測試語系替身提供真實翻譯檔
- **WHEN** 以 `("en", "scoreboard")` 與 `("zh-TW", "login", { robots: { index: false, follow: false } })` 呼叫 `pageMetadata`
- **THEN** 前者回傳 `{ title: "Scoreboard | Pickleball Guide", description: <en 的 scoreboard.metaDescription> }` 且沒有其他 key；後者回傳 `{ title: "登入 | 匹克球指南", robots: { index: false, follow: false } }`，不含 `description` key
- **驗收**：`nextjs-pickball/i18n/page-metadata.test.ts`，it 名稱「依語系回傳 namespace 的 metaTitle 與 metaDescription」與「namespace 沒有 metaDescription 時不輸出 description，額外欄位原樣併入」

#### Scenario: 各頁 generateMetadata 依語系回傳

- **WHEN** 以 `params` 為 `{ locale: "zh-TW" }` 與 `{ locale: "en" }` 分別呼叫 `login`、`scoreboard`、`tour`、`quiz`、`health` 頁與 `not-found.tsx` 的 `generateMetadata`
- **THEN** 中文的 `title`、`description` 與測試中寫死的定稿值逐字相同（`scoreboard` 的描述見該 capability，其餘與多語系上線前相同）；英文依序為「Sign In | Pickleball Guide」「Scoreboard | Pickleball Guide」「Pickleball for Beginners · Interactive Tour | Pickleball Guide」「Rules Quiz | Pickleball Guide」「API Connection Status | Pickleball Guide」「Page Not Found | Pickleball Guide」，且不含中日韓字元；`scoreboard`、`tour`、`quiz` 的回傳值不含 `robots` key，`login`、`health` 的 `robots.index` 為 `false`
- **驗收**：`nextjs-pickball/app/[locale]/metadata.test.ts`，it 名稱「各頁 generateMetadata 在中文語系回傳原有的標題與描述」「各頁 generateMetadata 在英文語系回傳英文標題與描述」「公開內容頁的 generateMetadata 不設定 robots」

#### Scenario: 英文各頁的文件標題

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 依序開啟 `/en/login`、`/en/scoreboard`、`/en/tour`、`/en/quiz`、`/en/health`，再開啟對應的中文網址
- **THEN** 英文頁的 `<title>` 等於 `messages/en.json` 對應 namespace 的 `metaTitle` 且不含中日韓字元；有 `metaDescription` 的頁面 `meta[name="description"]` 亦同；中文頁的 `<title>` 與變更前逐字相同
- **驗收**：`nextjs-pickball/tests/e2e/i18n/metadata.spec.ts`，test 名稱「英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文」

### Requirement: 兩個語系的公開頁開放搜尋索引並宣告語系對應

兩個語系的公開頁 SHALL 都可被搜尋引擎索引：`app/[locale]/layout.tsx` 的 `generateMetadata` SHALL NOT 輸出 `robots`；`/login`、`/health`、`/live` 兩語系照常 noindex。layout MUST 以 `nextjs-pickball/i18n/seo.ts` 的 `openGraphFor(locale, text)` 輸出 `openGraph`，語系欄位為 `zh_TW`／`en_US` 並把另一語系列為 `alternateLocale`，其餘欄位見「分享預覽圖與網站資訊由 layout 統一提供」；各頁 `generateMetadata` SHALL NOT 回傳 `openGraph`（淺層合併會整個蓋掉）。hreflang 由 next-intl 中間件的 `Link` 回應標頭提供，`routing` SHALL NOT 設 `alternateLinks: false`。

#### Scenario: Open Graph 語系對照

- **WHEN** 分別以 `zh-TW` 與 `en` 呼叫 `openGraphFor`
- **THEN** 回傳值依序含 `{ locale: "zh_TW", alternateLocale: ["en_US"] }` 與 `{ locale: "en_US", alternateLocale: ["zh_TW"] }`
- **驗收**：`nextjs-pickball/i18n/seo.test.ts`，it 名稱「中文語系的 Open Graph 語系為 zh_TW 並宣告英文替代語系」與「英文語系的 Open Graph 語系為 en_US 並宣告中文替代語系」

#### Scenario: 全站預設 metadata 不設 robots 並帶 Open Graph 語系

- **WHEN** 分別以 `zh-TW` 與 `en` 呼叫 `app/[locale]/layout.tsx` 的 `generateMetadata`
- **THEN** 兩者皆不含 `robots` 鍵；`openGraph` 等於以該語系 `navbar.brand`、`site.shareImageAlt` 呼叫 `openGraphFor` 的結果；`title`、`description`、`icons` 與變更前相同
- **驗收**：`nextjs-pickball/app/[locale]/layout.metadata.test.ts`，it 名稱「全站預設 metadata 兩個語系皆不設定 robots 並依語系輸出 Open Graph 語系」

#### Scenario: 各頁不覆蓋 Open Graph

- **WHEN** 以兩個語系呼叫 `app/[locale]/` 下每個匯出 `generateMetadata` 的頁面（含首頁）與 `not-found.tsx`
- **THEN** 回傳值皆不含 `openGraph` 鍵
- **驗收**：`nextjs-pickball/app/[locale]/layout.metadata.test.ts`，it 名稱「各頁 generateMetadata 不回傳 openGraph」

#### Scenario: 中間件回應帶 hreflang

- **WHEN** 以 `http://localhost:3005/en/quiz` 與 `http://localhost:3005/quiz` 呼叫 `nextjs-pickball/middleware.ts` 的預設匯出
- **THEN** 回應的 `link` 標頭含 `hreflang="zh-TW"`、`hreflang="en"`、`hreflang="x-default"` 三筆，分別指向 `/quiz`、`/en/quiz`、`/quiz`
- **驗收**：`nextjs-pickball/i18n/hreflang.test.ts`，it 名稱「中間件回應帶兩個語系與 x-default 的 hreflang Link 標頭」（regression guard）

#### Scenario: 端到端的索引與語系宣告

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/`、`/quiz`、`/tour`、`/scoreboard`、`/matchmaker` 與各自的 `/en` 版本；再開啟兩語系的 `/login`、`/health`
- **THEN** 前十頁皆回 200 且不存在含 `noindex` 的 `meta[name="robots"]`，`meta[property="og:locale"]` 依語系為 `zh_TW`／`en_US`；後四頁仍帶 `noindex`；`/`、`/en`、`/en/matchmaker` 的回應 `link` 標頭含三筆 hreflang
- **驗收**：`nextjs-pickball/tests/e2e/i18n/seo.spec.ts`，test 名稱「兩個語系的公開頁皆不帶 noindex，登入與健康檢查頁仍帶」「頁面依語系輸出 og:locale 與替代語系」「回應帶兩個語系與 x-default 的 hreflang Link 標頭」（E2E 驗收，合併前 gate）

### Requirement: 對戰分配五頁各有依語系的頁面標題

對戰分配的 `/matchmaker`、`/matchmaker/players`、`/matchmaker/history`、`/matchmaker/stats`、`/matchmaker/data` SHALL 依語系輸出自己的 `<title>` 與描述，取 `matchStage`、`players`、`matchmakerHistory`、`matchmakerStats`、`matchmakerData` 的 `metaTitle`、`metaDescription`，標題格式同既有頁（`<頁名> | 匹克球指南`）。`generateMetadata` MUST 位於 server component：client page 由該區段的 `layout.tsx` 匯出（`/matchmaker` 用 `app/[locale]/matchmaker/layout.tsx`），並經 `pageMetadata` 取值；回傳值恰含 `title`、`description`、`alternates`。五頁兩語系 MUST 維持靜態產出。

#### Scenario: 五頁 generateMetadata 依語系回傳標題

- **WHEN** 以 `zh-TW` 與 `en` 呼叫 `app/[locale]/matchmaker/layout.tsx`、`players/layout.tsx`、`history/page.tsx`、`stats/layout.tsx`、`data/page.tsx` 的 `generateMetadata`
- **THEN** 中文依序為「對戰分配 | 匹克球指南」「參賽者名單 | 匹克球指南」「對戰歷史 | 匹克球指南」「球員統計 | 匹克球指南」「資料匯入匯出 | 匹克球指南」；英文依序為「Matchmaker | Pickleball Guide」「Player Roster | Pickleball Guide」「Match History | Pickleball Guide」「Player Stats | Pickleball Guide」「Data Import & Export | Pickleball Guide」且不含中日韓字元；回傳物件的 key 恰為 `title`、`description`、`alternates`
- **驗收**：`nextjs-pickball/app/[locale]/metadata.test.ts`，it 名稱「對戰分配五頁的 generateMetadata 依語系回傳頁面標題」

#### Scenario: 五頁 generateMetadata 依語系回傳描述

- **WHEN** 以 `zh-TW` 與 `en` 呼叫上述五個檔案的 `generateMetadata`
- **THEN** 中文 `description` 與測試中寫死的定稿值逐字相同，五頁互不相同，也都不同於全站預設的描述；英文等於 `messages/en.json` 對應 namespace 的 `metaDescription` 且不含中日韓字元
- **驗收**：`nextjs-pickball/app/[locale]/metadata.test.ts`，it 名稱「對戰分配五頁的 generateMetadata 依語系回傳頁面描述」

#### Scenario: 瀏覽器中的對戰分配頁面標題

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 依序開啟五頁的 `/en` 網址與中文網址
- **THEN** 英文頁的 `<title>` 與 `meta[name="description"]` 等於 `messages/en.json` 對應 namespace 的 `metaTitle`、`metaDescription` 且不含中日韓字元；中文頁的 `<title>` 等於上述的中文值
- **驗收**：`nextjs-pickball/tests/e2e/i18n/metadata.spec.ts`，test 名稱「英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文」（`PAGE_CASES` 含五頁；E2E 驗收，合併前 gate）

#### Scenario: 加上頁面標題後五頁仍為靜態

- **WHEN** 清除 `nextjs-pickball/.next` 後執行 `pnpm --filter ./nextjs-pickball build`
- **THEN** 路由表中 `/[locale]/matchmaker`、`/[locale]/matchmaker/players`、`/[locale]/matchmaker/history`、`/[locale]/matchmaker/stats`、`/[locale]/matchmaker/data` 皆為 ●，預產路徑含 zh-TW 與 en
- **驗收**：tasks.md 指令驗收紀錄
