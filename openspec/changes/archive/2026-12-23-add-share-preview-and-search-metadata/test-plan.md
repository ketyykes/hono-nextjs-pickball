# Test Plan: add-share-preview-and-search-metadata

> 只寫「測什麼、預期結果、為何先寫」。Test name 為 vitest 的 it 名稱或 Playwright 的 test 名稱，與 delta spec 的「驗收」逐字一致。
> **真紅燈**：實作前執行必定失敗。**regression guard**：行為已成立，加入即綠，不得偽造紅燈。**E2E 驗收**：只在合併前 gate 執行。
> 路徑未註明者皆在 `nextjs-pickball/` 下。測試寫法見 design D7。

單檔指令：`pnpm --dir /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball test --run <path>`（`--run` 前不加 `--`）。路徑含 `[locale]` 時要加引號，否則 zsh 會當成萬用字元。

## i18n

### Requirement: 分享預覽圖與網站資訊由 layout 統一提供

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 正式站網址為 https 且不帶路徑與尾斜線（新增 `lib/site-origin.test.ts`） | 正式站網址的格式與來源 | `new URL(SITE_ORIGIN)` 的協定為 `https:`、`origin` 等於原字串 | **真紅燈**（模組不存在）：其他網址都由它組成 | unit |
| README 記載的正式站網址與設定相同（同檔） | 正式站網址的格式與來源 | README 含「輸入 `<SITE_ORIGIN>`（無尾端斜線）」 | **真紅燈**（模組不存在）：防止換網域時只改一處 | unit |
| 依語系輸出分享預覽圖、網站名稱與類型（`i18n/seo.test.ts`） | 依語系輸出預覽圖、網站名稱與類型 | 兩語系的 `type`、`siteName`、`images` 完整相等 | **真紅燈**（golden path）：目前沒有這些欄位 | unit |
| 全站預設 metadata 以正式站網址為基準網址（`app/[locale]/layout.metadata.test.ts`） | layout 設定基準網址 | `metadataBase.href` 為 `<SITE_ORIGIN>/` | **真紅燈**：缺少時圖片網址會是 localhost | unit |
| 兩語系的分享預覽圖為 1200×630 的 PNG 且不超過 300 KB（新增 `i18n/share-image.test.ts`） | 預覽圖檔案的格式與大小 | PNG 簽章、寬高、檔案大小 | **真紅燈**：檔案不存在，拋出 `ENOENT` | unit |
| C1 產圖與目視（指令驗收） | 預覽圖可重新產生且文字正確 | 腳本 exit 0；目視兩張圖 | 字形正確無法以單元測試判斷 | integration |
| 社群爬蟲取得的 head 含完整的分享預覽標籤且圖片可下載（`tests/e2e/i18n/seo.spec.ts`） | 社群爬蟲取得完整的分享標籤 | 四頁 `head` 內七個標籤的值；圖片 200 且為 `image/png` | E2E 驗收：twitter 與 og 標題由 Next 補齊，只有實際輸出能證明 | e2e |

### Requirement: 公開頁宣告自己語系的主要網址

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 公開頁的主要網址指向同語系的正式網址（新增 `app/[locale]/canonical.test.ts`） | 公開頁指向同語系的正式網址 | 九頁兩語系的 `alternates` 等於寫死的完整網址；案例恰為 `PUBLIC_PATHS` | **真紅燈**（golden path）：清單與宣告都不存在 | unit |
| 不公開的頁面、找不到頁面與 layout 不宣告主要網址（同檔） | 不公開的頁面不宣告主要網址 | layout、login、health、live、not-found 皆無 `alternates`；不索引的頁面不在 `/matchmaker/` 之下 | **regression guard**：放錯位置會讓不公開的頁面繼承錯誤網址 | unit |
| 不索引的頁面都設定 noindex（同檔） | 不索引的頁面設定 noindex | login、health、live 兩語系的 `robots.index` 為 `false` | **regression guard**：之後新增不索引的頁面漏設 noindex 會被擋下 | unit |
| 每個頁面檔都列為公開頁或不索引的頁面（同檔） | 每個頁面檔都已歸類 | 所有 `page.tsx` 的路由恰為公開頁加三個不索引頁 | **真紅燈**（清單不存在）：之後新增頁面漏登記會被擋下 | unit |
| 公開頁的主要網址指向自己語系的正式網址且不帶參數（`tests/e2e/i18n/seo.spec.ts`） | 帶參數的計分板仍指向原頁 | 五個網址各有一個正確的 `link[rel="canonical"]`；`/login` 沒有 | E2E 驗收：真實語系前綴與 Next 的輸出 | e2e |

### Requirement: 提供網站地圖與 robots

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 網站地圖恰為兩語系的公開頁（新增 `app/sitemap.test.ts`） | 網站地圖恰為公開頁 | 等於寫死的 18 個網址、不重複、每項只有 `url` | **真紅燈**（模組不存在） | unit |
| 網站地圖不列出不索引的頁面與內部語系路徑（同檔） | 網站地圖不含不索引的頁面 | 沒有 `/login`、`/health`、`/live`、`/zh-TW` | **真紅燈**（模組不存在）：清單日後增加時仍成立 | unit |
| 允許所有爬蟲抓取並指向網站地圖（新增 `app/robots.test.ts`） | robots 允許抓取並指向網站地圖 | 回傳物件完整相等 | **真紅燈**（模組不存在）：防止加入 `Disallow` | unit |
| 網站地圖與 robots 可直接取得且不經語系路由（`tests/e2e/i18n/seo.spec.ts`） | 兩個檔案可直接取得 | 200、內容類型、正式站網址、無 `Disallow` | E2E 驗收：確認沒有被 `[locale]` 或中間件攔走 | e2e |
| C3 preview 檢查（指令驗收） | Workers 環境下可取得 | 見「指令驗收」 | 只有 workerd 會走快取攔截 | integration |

### Requirement: 各頁 metadata 依語系產生

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 依語系回傳 namespace 的 metaTitle 與 metaDescription（既有 `i18n/page-metadata.test.ts`） | helper 依語系取標題與描述 | 不修改即通過 | **regression guard** | unit |
| namespace 沒有 metaDescription 時不輸出 description，額外欄位原樣併入（同檔） | helper 依語系取標題與描述 | 不修改即通過 | **regression guard** | unit |
| 各頁 generateMetadata 在中文語系回傳原有的標題與描述（`app/[locale]/metadata.test.ts`，改期望值） | 各頁 generateMetadata 依語系回傳 | `scoreboard` 描述為 design D5 的值 | **真紅燈**：目前是舊描述 | unit |
| 各頁 generateMetadata 在英文語系回傳英文標題與描述（同檔，既有） | 各頁 generateMetadata 依語系回傳 | 不修改即通過 | **regression guard** | unit |
| 公開內容頁的 generateMetadata 不設定 robots（同檔，既有） | 各頁 generateMetadata 依語系回傳 | 不修改即通過 | **regression guard** | unit |
| 英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文（`tests/e2e/i18n/metadata.spec.ts`，改期望值） | 英文各頁的文件標題 | 對戰五頁改為檢查英文描述 | E2E 驗收 | e2e |

### Requirement: 兩個語系的公開頁開放搜尋索引並宣告語系對應

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 中文語系的 Open Graph 語系為 zh_TW 並宣告英文替代語系（`i18n/seo.test.ts`，補參數） | Open Graph 語系對照 | `toMatchObject` 語系欄位 | **regression guard** | unit |
| 英文語系的 Open Graph 語系為 en_US 並宣告中文替代語系（同檔，補參數） | Open Graph 語系對照 | 同上 | **regression guard** | unit |
| 全站預設 metadata 兩個語系皆不設定 robots 並依語系輸出 Open Graph 語系（`app/[locale]/layout.metadata.test.ts`，補參數） | 全站預設 metadata 不設 robots 並帶 Open Graph 語系 | `openGraph` 等於帶站名與替代文字的 `openGraphFor` | 改參數當下仍綠（舊函式忽略第二個參數），實作後守住 layout 傳對文字 | unit |
| 各頁 generateMetadata 不回傳 openGraph（同檔，加首頁） | 各頁不覆蓋 Open Graph | 含首頁在內皆無 `openGraph` | **真紅燈**：首頁還沒有 `generateMetadata` | unit |
| 中間件回應帶兩個語系與 x-default 的 hreflang Link 標頭（既有 `i18n/hreflang.test.ts`） | 中間件回應帶 hreflang | 不修改即通過 | **regression guard** | unit |
| 兩個語系的公開頁皆不帶 noindex，登入與健康檢查頁仍帶（既有 `tests/e2e/i18n/seo.spec.ts`） | 端到端的索引與語系宣告 | 不修改即通過 | **regression guard** | e2e |
| 頁面依語系輸出 og:locale 與替代語系（同檔，既有） | 端到端的索引與語系宣告 | 不修改即通過 | **regression guard** | e2e |
| 回應帶兩個語系與 x-default 的 hreflang Link 標頭（同檔，既有） | 端到端的索引與語系宣告 | 不修改即通過 | **regression guard** | e2e |

### Requirement: 對戰分配五頁各有依語系的頁面標題

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 對戰分配五頁的 generateMetadata 依語系回傳頁面標題（`app/[locale]/metadata.test.ts`，改鍵集合） | 五頁 generateMetadata 依語系回傳標題 | 標題不變；鍵先為 `title`、`description`，§4 起再加 `alternates` | **真紅燈**（兩次）：目前只有 `title` | unit |
| 對戰分配五頁的 generateMetadata 依語系回傳頁面描述（同檔，新增） | 五頁 generateMetadata 依語系回傳描述 | 中文等於寫死值、五頁互異且不同於全站描述；英文等於 `en.json` 且無中日韓字元 | **真紅燈**（golden path） | unit |
| 英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文（`tests/e2e/i18n/metadata.spec.ts`） | 瀏覽器中的對戰分配頁面標題 | 五頁英文標題與描述 | E2E 驗收 | e2e |
| C2 build 路由表（指令驗收） | 加上頁面標題後五頁仍為靜態 | 五頁皆 ●，其餘路由的標示與起點相同 | 靜態與否只有 build 看得出來 | integration |

## tour-experience

### Requirement: `/tour` 的標題、描述與搜尋收錄

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 各頁 generateMetadata 在中文語系回傳原有的標題與描述（`app/[locale]/metadata.test.ts`） | `/tour` head 中 title 與 description 設定正確 | `tour` 的標題與描述不變 | **regression guard**（`tour` 這一列） | unit |
| 網站地圖恰為兩語系的公開頁（`app/sitemap.test.ts`） | `/tour` 列入網站地圖且不標示優先度 | 含 `/tour`、`/en/tour`，只有 `url` | **真紅燈** | unit |

## scoreboard

### Requirement: `/scoreboard` 之 metadata

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 各頁 generateMetadata 在中文語系回傳原有的標題與描述（`app/[locale]/metadata.test.ts`） | `/scoreboard` 匯出 metadata 且開放索引 | 描述為新定稿值 | **真紅燈** | unit |
| 公開內容頁的 generateMetadata 不設定 robots（同檔，既有） | `/scoreboard` 匯出 metadata 且開放索引 | 無 `robots` | **regression guard** | unit |

## live-board

### Requirement: 看板頁有自己的描述且不宣告主要網址

| Test name | Scenario | Assertion | Why first | Tier |
|-----------|----------|-----------|-----------|------|
| 看板頁依語系輸出自己的描述（`app/[locale]/live/metadata.test.ts`，新增） | 看板頁的描述依語系 | 中文等於寫死值，英文等於 `en.json` 且無中日韓字元 | **真紅燈**：目前沒有 `description` | unit |
| 不公開的頁面、找不到頁面與 layout 不宣告主要網址（`app/[locale]/canonical.test.ts`） | 看板頁不宣告主要網址 | 無 `alternates` | **regression guard** | unit |
| 社群爬蟲取得的 head 含完整的分享預覽標籤且圖片可下載（`tests/e2e/i18n/seo.spec.ts`） | 看板連結的分享預覽 | `/en/live` 的七個標籤 | E2E 驗收 | e2e |

## 指令驗收

| 編號 | 做法 | 通過條件 |
|---|---|---|
| C1 | 在 `nextjs-pickball/` 執行 `node scripts/build-share-images.mjs`，以圖片檢視工具打開兩張 PNG。腳本以離線模式使用 npm 套件的字型，任一個字沒有對應的已載入字型就會失敗 | exit 0；站名與說明完整、字型為 Noto Sans TC 與 Outfit、無缺字、截斷或重疊 |
| C2 | 清除 `.next` 後 `pnpm --filter ./nextjs-pickball build`，與起點的路由表比對 | 只多 `/robots.txt`、`/sitemap.xml`（皆為靜態）；頁面的 ●／ƒ 全部不變 |
| C3 | preview 運作時執行 tasks 8.8 的指令 | 如 tasks 8.8 所列 |
| C4 | `git diff pre-develop --stat` | 恰為 proposal Impact 的檔案與本 change 目錄 |

## 數量

- 單元測試：＋5 檔、＋14 個 it（新檔 10 個，既有檔 4 個）
- E2E：`i18n` project ＋3 個 test，檔案數不變；名稱都不符合 `gate.sh` 的 404 過濾字樣

---

## Checklist

- [x] 每條 Requirement 至少有一個測試
- [x] 每個 Scenario 至少有一個測試或指令驗收
- [x] 每一列都有 Tier
- [x] 測試名稱描述行為
