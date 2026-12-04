# Specification: i18n

## ADDED Requirements

### Requirement: 各頁 metadata 依語系產生

`nextjs-pickball/app/[locale]/` 下有自有 metadata 的頁面（`login`、`scoreboard`、`tour`、`quiz`、`health` 的 `page.tsx`）與 `not-found.tsx` SHALL 匯出 `generateMetadata`，以 `params` 的語系（not-found 拿不到時改用 `getLocale()`）呼叫 `nextjs-pickball/i18n/page-metadata.ts` 的 `pageMetadata(locale, namespace, extra)`：`title` 取該 namespace 的 `metaTitle`；namespace 有 `metaDescription` 時才輸出 `description`；`extra` 原樣併入；沒有值的欄位 SHALL NOT 以 `undefined` 出現在回傳物件。SHALL NOT 以匯入整份翻譯檔的方式取靜態 metadata。中文值 MUST 與變更前逐字相同，英文值依 `messages/en.json`。

#### Scenario: helper 依語系取標題與描述

- **GIVEN** 測試語系替身提供真實翻譯檔
- **WHEN** 以 `("en", "scoreboard")` 與 `("zh-TW", "login", { robots: { index: false, follow: false } })` 呼叫 `pageMetadata`
- **THEN** 前者回傳 `{ title: "Scoreboard | Pickleball Guide", description: <en 的 scoreboard.metaDescription> }` 且沒有其他 key；後者回傳 `{ title: "登入 | 匹克球指南", robots: { index: false, follow: false } }`，不含 `description` key
- **驗收**：`nextjs-pickball/i18n/page-metadata.test.ts`，it 名稱「依語系回傳 namespace 的 metaTitle 與 metaDescription」與「namespace 沒有 metaDescription 時不輸出 description，額外欄位原樣併入」

#### Scenario: 各頁 generateMetadata 依語系回傳

- **WHEN** 以 `params` 為 `{ locale: "zh-TW" }` 與 `{ locale: "en" }` 分別呼叫 `login`、`scoreboard`、`tour`、`quiz`、`health` 頁與 `not-found.tsx` 的 `generateMetadata`
- **THEN** 中文的 `title`、`description` 與變更前的字面值逐字相同；英文依序為「Sign In | Pickleball Guide」「Scoreboard | Pickleball Guide」「Pickleball for Beginners · Interactive Tour | Pickleball Guide」「Rules Quiz | Pickleball Guide」「API Connection Status | Pickleball Guide」「Page Not Found | Pickleball Guide」，且不含中日韓字元；`scoreboard`、`tour`、`quiz` 的回傳值不含 `robots` key，`login`、`health` 的 `robots.index` 為 `false`
- **驗收**：`nextjs-pickball/app/[locale]/metadata.test.ts`，it 名稱「各頁 generateMetadata 在中文語系回傳原有的標題與描述」「各頁 generateMetadata 在英文語系回傳英文標題與描述」「公開內容頁的 generateMetadata 不設定 robots」

#### Scenario: 英文各頁的文件標題

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 依序開啟 `/en/login`、`/en/scoreboard`、`/en/tour`、`/en/quiz`、`/en/health`，再開啟對應的中文網址
- **THEN** 英文頁的 `<title>` 等於 `messages/en.json` 對應 namespace 的 `metaTitle` 且不含中日韓字元；有 `metaDescription` 的頁面 `meta[name="description"]` 亦同；中文頁的 `<title>` 與變更前逐字相同
- **驗收**：`nextjs-pickball/tests/e2e/i18n/metadata.spec.ts`，test 名稱「英文各頁的標題為英文且不含中日韓字元，中文各頁維持原文」

### Requirement: 非 React 模組以翻譯 key 回傳使用者文案

不在 `nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 內的 `nextjs-pickball/lib/**` 與 `hooks/**` 非 React 模組 SHALL NOT 匯出或回傳使用者可見的文案字串，也 SHALL NOT 匯入 `next-intl`（含型別）或以值匯入翻譯檔；改為回傳翻譯檔的 key，key 的型別以 `import type` 自 `nextjs-pickball/messages/zh-TW.json` 推導（編譯後消失，不進 bundle），需要參數時回傳 `{ key, params }`。由元件層以 `useTranslations(<namespace>)` 呈現。仍在允許清單者由負責移除該項的 change 依此改寫。本 change 的案例為 `nextjs-pickball/lib/sync/sync-status.ts` 的 `syncStatusMessageKey`。

#### Scenario: 同步狀態回傳 key 而非文案

- **WHEN** 以 `SyncStatus` 的八個值逐一呼叫 `syncStatusMessageKey`
- **THEN** `local`、`synced`、`saving` 回 `null`；`loading`、`retrying`、`conflict`、`load-failed`、`rejected` 依序回 `loading`、`retrying`、`conflict`、`loadFailed`、`rejected`，且每個 key 都存在於兩個翻譯檔的 `sync` namespace
- **驗收**：`nextjs-pickball/lib/sync/sync-status.keys.test.ts`，it 名稱「syncStatusMessageKey 對需要提示的狀態回傳 sync namespace 的 key，其餘回傳 null」

#### Scenario: 非 React 模組不匯入 next-intl 與翻譯檔的值

- **WHEN** 讀取 `nextjs-pickball/lib/sync/sync-status.ts` 的原始碼
- **THEN** 沒有自 `next-intl` 開頭的模組匯入；對 `messages/` 的匯入皆為 `import type`
- **驗收**：`nextjs-pickball/lib/sync/sync-status.keys.test.ts`，it 名稱「sync-status 只以型別匯入翻譯檔且不匯入 next-intl」

#### Scenario: 同步模組不在寫死漢字的允許清單內

- **WHEN** 執行 `hardcodedHan` 守門
- **THEN** 允許清單沒有涵蓋 `nextjs-pickball/lib/sync/` 的項目，且掃描不到該目錄的漢字
- **驗收**：`nextjs-pickball/i18n/hardcodedHan.test.ts`，it 名稱「原始碼中寫死的漢字都在允許清單內」

### Requirement: 預產頁在 workerd 下由靜態資源快取回應

`nextjs-pickball/open-next.config.ts` MUST 以 `@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache` 作為 `incrementalCache`，並設定 `enableCacheInterception: true`，讓 build 預產的頁面在 OpenNext（workerd）下由 Workers 靜態資源內的快取直接回應。`nextjs-pickball/app/[locale]/layout.tsx` 的 `dynamicParams = false` SHALL 保留（帶副檔名的未知網址靠它回完整 404）。此快取為唯讀，SHALL NOT 搭配 revalidate／ISR；本設定不需 R2、KV、D1 等遠端資源，也不改 `wrangler.jsonc`。

#### Scenario: OpenNext 設定使用靜態資源快取

- **WHEN** 匯入 `nextjs-pickball/open-next.config.ts` 的預設匯出
- **THEN** `default.override.incrementalCache` 解析出的快取實作 `name` 為 `cf-static-assets-incremental-cache`，`middleware.override.incrementalCache` 亦同；`dangerous.enableCacheInterception` 為 `true`
- **驗收**：`nextjs-pickball/open-next.config.test.ts`，it 名稱「預產頁使用 Workers 靜態資源快取並啟用快取攔截」

#### Scenario: preview 下預產頁回 200、未知網址回完整 404

- **GIVEN** 清除 `nextjs-pickball/.next` 後執行 `opennextjs-cloudflare build`，後端 wrangler dev 已在 :8787 啟動，再執行 `opennextjs-cloudflare preview`
- **WHEN** 以不跟隨轉址的 HTTP 請求取得預產頁（`/`、`/en`、`/login`、`/en/login`、`/tour`、`/en/tour`、`/quiz`、`/matchmaker`、`/en/matchmaker`、`/matchmaker/history`、`/en/matchmaker/stats`）、動態頁（`/scoreboard?match=m1`、`/en/scoreboard`、`/health`、`/en/health`）、`/zh-TW` 與 `/zh-TW/matchmaker`、未知網址（`/no-such-page`、`/en/no-such-page`、`/en/matchmaker/xyz`、`/foo.txt`）、`/api/health` 與 `/icon.svg`
- **THEN** 預產頁與動態頁皆 200，`<html lang>` 與 `<title>` 符合該網址的語系；`/zh-TW` 開頭的兩者為 307；未知網址皆 404，且 HTML 為完整的 404 頁（不含 `__next_error__`）；`/api/health` 與 `/icon.svg` 為 200；所有回應皆不含 `Set-Cookie`
- **驗收**：tasks.md 指令驗收 C15 紀錄

## MODIFIED Requirements

### Requirement: client 元件只收到所需的 namespace

`NextIntlClientProvider` SHALL NOT 把全部翻譯序列化進每一頁。client 元件用的 namespace 依範圍登記於 `i18n/client-namespaces.ts` 的 `CLIENT_NAMESPACES`：`shell`（`navbar`、`account`、`localFallback`）、`login`（`account`、`login`）、`matchmaker`（`sync`）、`scoreboard`（`sync`）。`app/site-document.tsx` 的 provider MUST 傳 `pickMessages(messages, CLIENT_NAMESPACES.shell)`；其餘範圍由登入頁、matchmaker layout、計分板頁以巢狀 provider 經 `pickMessages` 傳入。巢狀 provider 整包取代上層，範圍 MUST 列出該範圍內 client 元件用到的全部 namespace；server 專用的 namespace SHALL NOT 列入。

#### Scenario: pickMessages 只保留指定的 namespace

- **GIVEN** messages 為 `{ site: {...}, notFound: {...}, health: {...} }`
- **WHEN** 以 `["notFound"]` 呼叫 `nextjs-pickball/i18n/pick-messages.ts` 的 `pickMessages`；再以空陣列呼叫
- **THEN** 第一次回傳的物件只有 `notFound` 一個 key 且值與輸入相同；第二次回傳空物件
- **驗收**：`nextjs-pickball/i18n/pick-messages.test.ts`，it 名稱「只保留指定的 namespace，未列出的不會出現在結果」與「未指定任何 namespace 時回傳空物件」

#### Scenario: 登記表的 namespace 都存在

- **WHEN** 走訪 `CLIENT_NAMESPACES` 的每個範圍與每個 namespace
- **THEN** 每個 namespace 都是兩個翻譯檔的頂層 key
- **驗收**：`nextjs-pickball/messages/messages.test.ts`，it 名稱「client namespace 登記表列出的 namespace 都存在於翻譯檔」

#### Scenario: 頁面 HTML 不含其他路由的翻譯

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求取得 `/` 與 `/en` 的 HTML
- **THEN** 兩者都不含 `health` namespace 中的值（例如「API 連線狀態」「API connection status」）。`notFound` 的文案不列入此檢查：`app/[locale]/layout.tsx` 的 not-found boundary 由 Next 預先渲染並內嵌在每一頁的 RSC payload（`main` 的 root `not-found.tsx` 即如此），那是框架輸出的元件內容，不是 `NextIntlClientProvider` 序列化的 messages
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「頁面 HTML 不含其他路由的翻譯文案」

#### Scenario: 首頁不含登入頁與同步提示的翻譯

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求取得 `/`、`/en` 與 `/en/login` 的 HTML
- **THEN** `/` 與 `/en` 的 HTML 都不含 `login.googleSignIn` 與 `sync.loading` 在兩個語系的值（例如「使用 Google 登入」「Sign in with Google」「正在載入雲端資料…」「Loading cloud data…」）；`/en/login` 的 HTML 含「Sign in with Google」（登入頁範圍確實送出，檢查不是空轉）
- **驗收**：`nextjs-pickball/tests/e2e/i18n/namespaces.spec.ts`，test 名稱「首頁 HTML 不含登入頁與同步提示的翻譯文案，登入頁含登入文案」

