## ADDED Requirements

### Requirement: 各頁自己的分享預覽圖

工具總覽頁、它列出的每一頁與每一種球友類型，SHALL 各有中英文的預覽圖 `nextjs-pickball/public/share/<頁面>-<語系>.jpg`，MUST 為 1200×630 的 JPEG 且不超過 120 KB。圖上 SHALL 有該頁的名稱、一句說明與網站名稱，文字取自翻譯檔；球友類型的圖另 SHALL 標明是測驗的結果，六種的底色各不相同。頁面的 `openGraph` SHALL 由 `pageMetadata` 產生，除預覽圖外 MUST 與 layout 的完全相同。圖片由腳本產生並 commit，圖上的文字與翻譯檔不同時，單元測試 MUST 失敗。

#### Scenario: 清單完整

- **WHEN** 比對預覽圖的清單與工具總覽、球友類型
- **THEN** 每一頁與每一型恰有一筆，檔名不重複
- **驗收**：`nextjs-pickball/i18n/share-images.test.ts`，it 名稱「工具總覽列出的每一頁與每一種球友類型都有」

#### Scenario: 站名與底色

- **WHEN** 讀取一頁的圖上文字與六種球友類型的底色
- **THEN** 文字含網站名稱；六種底色各不相同
- **驗收**：`nextjs-pickball/i18n/share-images.test.ts`，it 名稱「圖上有網站名稱，六種球友類型的底色各不相同」

#### Scenario: 檔案的格式與數量

- **WHEN** 讀取 `public/share/`
- **THEN** 恰為清單中每一頁兩個語系的檔案，皆為 1200×630 的 JPEG 且不超過 120 KB
- **驗收**：`nextjs-pickball/i18n/share-images.test.ts`，it 名稱「每一張都是 1200×630 的 JPEG，沒有多餘或缺少的檔案」

#### Scenario: 圖文相符

- **WHEN** 比對產生時記下的文字與目前的翻譯檔
- **THEN** 完全相同；不同時訊息列出重新產生的指令
- **驗收**：`nextjs-pickball/i18n/share-images.test.ts`，it 名稱「圖上的文字與目前的翻譯檔相同」

#### Scenario: 翻譯 key 不存在

- **WHEN** 清單指向不存在的 key
- **THEN** 丟出含該 key 的錯誤，不產生空白的圖
- **驗收**：`nextjs-pickball/i18n/share-images.test.ts`，it 名稱「讀不到的翻譯 key 會丟出錯誤」

#### Scenario: 頁面的 openGraph

- **WHEN** 以 `en` 產生小火慢燉型的 metadata
- **THEN** `openGraph` 含網站名稱、語系、替代語系，圖片為該型英文版的檔案，替代文字為圖上的名稱與標語
- **驗收**：`nextjs-pickball/i18n/page-metadata.test.ts`，it 名稱「有自己預覽圖的頁面回傳完整的 openGraph，替代文字為圖上的文字」

#### Scenario: 圖片可重新產生

- **WHEN** 在 `nextjs-pickball/` 執行 `node scripts/build-share-images.mjs`
- **THEN** exit 0；目視每一張的文字完整，沒有缺字、截斷或與球重疊
- **驗收**：tasks.md 指令驗收 4.5 紀錄

## MODIFIED Requirements

### Requirement: 兩個語系的公開頁開放搜尋索引並宣告語系對應

兩個語系的公開頁 SHALL 都可被搜尋引擎索引：`app/[locale]/layout.tsx` 的 `generateMetadata` SHALL NOT 輸出 `robots`；`/login`、`/health`、`/live` 兩語系照常 noindex。layout MUST 以 `nextjs-pickball/i18n/seo.ts` 的 `openGraphFor(locale, text)` 輸出 `openGraph`，語系欄位為 `zh_TW`／`en_US` 並把另一語系列為 `alternateLocale`，其餘欄位見「分享預覽圖與網站資訊由 layout 統一提供」；各頁的 `openGraph` SHALL 只有預覽圖不同（見「各頁自己的分享預覽圖」）。hreflang 由 next-intl 中間件的 `Link` 回應標頭提供，`routing` SHALL NOT 設 `alternateLinks: false`。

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
- **THEN** 有自己預覽圖的頁面回傳完整的 `openGraph`，除 `images` 外與 layout 的相同；首頁、登入、健康檢查、404、即時看板與對戰分配的四個子頁不含 `openGraph` 鍵
- **驗收**：`nextjs-pickball/app/[locale]/layout.metadata.test.ts`，it 名稱「各頁的 openGraph 只有預覽圖與 layout 不同」

#### Scenario: 中間件回應帶 hreflang

- **WHEN** 以 `http://localhost:3005/en/quiz` 與 `http://localhost:3005/quiz` 呼叫 `nextjs-pickball/middleware.ts` 的預設匯出
- **THEN** 回應的 `link` 標頭含 `hreflang="zh-TW"`、`hreflang="en"`、`hreflang="x-default"` 三筆，分別指向 `/quiz`、`/en/quiz`、`/quiz`
- **驗收**：`nextjs-pickball/i18n/hreflang.test.ts`，it 名稱「中間件回應帶兩個語系與 x-default 的 hreflang Link 標頭」（regression guard）

#### Scenario: 端到端的索引與語系宣告

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/`、`/quiz`、`/tour`、`/scoreboard`、`/matchmaker` 與各自的 `/en` 版本；再開啟兩語系的 `/login`、`/health`
- **THEN** 前十頁皆回 200 且不存在含 `noindex` 的 `meta[name="robots"]`，`meta[property="og:locale"]` 依語系為 `zh_TW`／`en_US`；後四頁仍帶 `noindex`；`/`、`/en`、`/en/matchmaker` 的回應 `link` 標頭含三筆 hreflang
- **驗收**：`nextjs-pickball/tests/e2e/i18n/seo.spec.ts`，test 名稱「兩個語系的公開頁皆不帶 noindex，登入與健康檢查頁仍帶」「頁面依語系輸出 og:locale 與替代語系」「回應帶兩個語系與 x-default 的 hreflang Link 標頭」（E2E 驗收，合併前 gate）

### Requirement: 分享預覽圖與網站資訊由 layout 統一提供

每個經過 `app/[locale]/layout.tsx` 的頁面分享到社群時 SHALL 有對應語系的預覽圖、網站名稱與頁面自己的標題和描述。沒有自己預覽圖的頁面，圖片為 `nextjs-pickball/public/share-preview-<語系>.png`，MUST 為 1200×630 的 PNG 且不超過 300 KB；網站名稱取 `navbar.brand`，替代文字取 `site.shareImageAlt`。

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
- **THEN** exit 0 並輸出全站的兩張圖與各頁的圖；目視全站的兩張圖的站名與說明文字完整、使用 Noto Sans TC（中文）與 Outfit（英文），沒有缺字、截斷或與球重疊
- **驗收**：tasks.md 指令驗收 C1 紀錄

#### Scenario: 社群爬蟲取得完整的分享標籤

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以社群爬蟲的 User-Agent 且關閉 JavaScript 開啟 `/`、`/en`、`/scoreboard`、`/en/bingo`、`/quiz/type/head-chef`、`/en/matchmaker/players`、`/en/live`
- **THEN** 每頁 `head` 內的 `og:image`、`twitter:image` 為正式站網址下該頁該語系的預覽圖（沒有自己的圖時為全站的，對戰分配的子頁為對戰分配的），`twitter:card` 為 `summary_large_image`，`og:site_name`、`og:type`、`og:title`、`og:description` 皆為該頁該語系的值；圖片路徑回應 200，全站的為 `image/png`、各頁的為 `image/jpeg`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/seo.spec.ts`，test 名稱「社群爬蟲取得的 head 含完整的分享預覽標籤且圖片可下載」（E2E 驗收，合併前 gate）

### Requirement: 對戰分配五頁各有依語系的頁面標題

對戰分配的 `/matchmaker`、`/matchmaker/players`、`/matchmaker/history`、`/matchmaker/stats`、`/matchmaker/data` SHALL 依語系輸出自己的 `<title>` 與描述，取 `matchStage`、`players`、`matchmakerHistory`、`matchmakerStats`、`matchmakerData` 的 `metaTitle`、`metaDescription`，標題格式同既有頁（`<頁名> | 匹克球指南`）。`generateMetadata` MUST 位於 server component：client page 由該區段的 `layout.tsx` 匯出（`/matchmaker` 用 `app/[locale]/matchmaker/layout.tsx`），並經 `pageMetadata` 取值；回傳值恰含 `title`、`description`、`alternates`，`/matchmaker` 另含 `openGraph`，子頁沿用它的預覽圖。五頁兩語系 MUST 維持靜態產出。

#### Scenario: 五頁 generateMetadata 依語系回傳標題

- **WHEN** 以 `zh-TW` 與 `en` 呼叫 `app/[locale]/matchmaker/layout.tsx`、`players/layout.tsx`、`history/page.tsx`、`stats/layout.tsx`、`data/page.tsx` 的 `generateMetadata`
- **THEN** 中文依序為「對戰分配 | 匹克球指南」「參賽者名單 | 匹克球指南」「對戰歷史 | 匹克球指南」「球員統計 | 匹克球指南」「資料匯入匯出 | 匹克球指南」；英文依序為「Matchmaker | Pickleball Guide」「Player Roster | Pickleball Guide」「Match History | Pickleball Guide」「Player Stats | Pickleball Guide」「Data Import & Export | Pickleball Guide」且不含中日韓字元；回傳物件的 key 恰為 `title`、`description`、`alternates`，`matchmaker/layout.tsx` 另有 `openGraph`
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

### Requirement: 各頁 metadata 依語系產生

`nextjs-pickball/app/[locale]/` 下有自有 metadata 的頁面（例如 `login`、`scoreboard`、`tour`、`quiz`、`health`）與 `not-found.tsx` SHALL 匯出 `generateMetadata`，以 `params` 的語系（not-found 拿不到時改用 `getLocale()`）呼叫 `nextjs-pickball/i18n/page-metadata.ts` 的 `pageMetadata(locale, namespace, extra)`：`title` 取該 namespace 的 `metaTitle`；namespace 有 `metaDescription` 時才輸出 `description`；`extra`（`robots`、`alternates`）原樣併入；有自己預覽圖的 namespace 另輸出 `openGraph`；沒有值的欄位 SHALL NOT 以 `undefined` 出現。首頁的標題與描述沿用 layout，只回傳 `alternates`。SHALL NOT 匯入整份翻譯檔取靜態 metadata。

#### Scenario: helper 依語系取標題與描述

- **GIVEN** 測試語系替身提供真實翻譯檔
- **WHEN** 以 `("en", "players")` 與 `("zh-TW", "login", { robots: { index: false, follow: false } })` 呼叫 `pageMetadata`
- **THEN** 前者回傳 `{ title: <en 的 players.metaTitle>, description: <en 的 players.metaDescription> }` 且沒有其他 key；後者回傳 `{ title: "登入 | 匹克球指南", robots: { index: false, follow: false } }`，不含 `description` key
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
