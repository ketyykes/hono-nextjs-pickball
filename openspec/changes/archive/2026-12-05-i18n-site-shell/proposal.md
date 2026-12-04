# Proposal: i18n-site-shell

## Why

L1（`i18n-routing-foundation`）已讓 `/en/...` 可以進入，但每一頁都共用的外殼仍是中文：navbar 的五個連結與品牌、帳號入口、登入頁、同步狀態提示與本機備援提示，以及 `/en/login`、`/en/scoreboard`、`/en/tour`、`/en/quiz`、`/en/health` 的 `<title>`。
後面 L4～L8 翻譯各頁內容時，畫面上方與提示列若仍是中文，英文版無法驗收；同時 `lib/sync/sync-status.ts` 是第一個要從「回傳中文字串」改為「回傳翻譯 key」的非 React 模組，本 change 要把這個寫法定成後面各棒照抄的範式。

## What Changes

- **navbar 與帳號入口雙語化**：`SiteNavbar` 的品牌與五個連結、`AccountEntry` 的「登入」「登出」可及名稱與「已登入：<name>」提示改讀翻譯檔（新 namespace `navbar`、`account`）；`SiteNavbar` 與 `MatchmakerTabs` 的重複匯入合併（L1 留下的整理項）
- **登入頁雙語化**：`LoginForm` 全部文案改讀翻譯檔（新 namespace `login`，與 navbar 共用 `account`）；`app/[locale]/login/page.tsx` 以巢狀 `NextIntlClientProvider` 只傳登入頁需要的 namespace
- **同步提示雙語化，並定下「非 React 模組回傳 key」的範式**：`lib/sync/sync-status.ts` 不再匯出中文文案，`syncStatusMessage(status): string | null` 改為 `syncStatusMessageKey(status)`（回傳 `sync` namespace 的 key 或 `null`），`DATA_PENDING_MESSAGE`、`LOCAL_FALLBACK_ACTION_LABEL`、`LOCAL_FALLBACK_NOTICE` 三個中文常數移除，文案搬進翻譯檔（`sync`、`localFallback`）；`SyncStatusNotice`、`LocalFallbackBanner` 以 `useTranslations` 呈現。**BREAKING**（僅限前端內部 API）：上述四個匯出名稱消失，前端內所有使用端隨本 change 改寫
- **client namespace 範圍**：`CLIENT_NAMESPACES.shell` 由空陣列改為 `["navbar", "account", "localFallback"]`；新增 `login`、`matchmaker`、`scoreboard` 三個範圍，`app/[locale]/matchmaker/layout.tsx` 與 `app/[locale]/scoreboard/page.tsx` 以巢狀 provider 傳 `sync`（`matchmaker` 定為 `["sync"]`；依 coordinator 裁定 L2 先於 L3 合併，L3 之後只追加 `"errors"`）
- **各頁 metadata 依語系產生**：`app/[locale]/` 下自有 metadata 的頁面（`login`、`scoreboard`、`tour`、`quiz`、`health`、`not-found`）一律改為 `generateMetadata`，經新 helper `i18n/page-metadata.ts` 取各頁 namespace 的 `metaTitle`／`metaDescription`；L1 以 `import zhTW` 取靜態 metadata 的過渡寫法（`not-found.tsx`、`health/page.tsx`）一併移除。中文值逐字不變
- **測試基礎建設**：`tests/setup.ts` 新增 `next-intl/server` 的全域替身（`getTranslations`／`getLocale`／`getMessages`／`setRequestLocale`），讓 `generateMetadata` 可在單元測試呼叫；`useTranslations` 替身遇到缺少的 key 或 ICU 參數改為直接丟錯（L1 留下的評估項）；新增 `tests/zh-text/sync-status.ts`，以翻譯檔提供既有測試比對用的中文文案
- **`hardcodedHan` 允許清單移除本棒負責的 6 項**：`app/[locale]/login/page.tsx`、`app/[locale]/scoreboard/page.tsx`、`app/[locale]/tour/page.tsx`、`components/auth/`、`components/layout/`、`lib/sync/`
- **OpenNext 預產頁快取（L1 迴歸修正，coordinator 2026-12-05 裁定併入本 change）**：L1 加上 `dynamicParams = false` 後，OpenNext preview（workerd）下所有預產頁回 404（見 design「合併前發現」）。`open-next.config.ts` 改用 Workers 靜態資源的唯讀 incrementalCache 並啟用快取攔截，讓預產頁從快取回應；`dynamicParams = false` 保留
- **不含**：語系切換鈕、移除 `/en` 的 noindex、hreflang（皆屬 L9）；各頁主內容（L4～L8）；`@pickball/core` 錯誤訊息（L3）

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `i18n`：ADDED「各頁 metadata 依語系產生」「非 React 模組以翻譯 key 回傳使用者文案」「預產頁在 workerd 下由靜態資源快取回應」；MODIFIED「client 元件只收到所需的 namespace」（登記範圍由 L1 的空 `shell` 擴充為四個範圍，補首頁不含登入與同步文案的情境）
- `site-navbar`：ADDED「英文語系的 navbar 與帳號入口」
- `auth`：ADDED「英文語系的登入頁」；MODIFIED「本機測試帳號登入頁」（`metadata` 改為 `generateMetadata`，文案改取翻譯檔）
- `user-data-sync`：ADDED「英文語系的同步提示與本機備援提示」；MODIFIED「同步狀態與提示」「資料來源確定前的等待中畫面」「session 無法確認時的阻擋畫面與本機備援」（`sync-status.ts` 改回傳 key、三個中文常數移除、文案改由翻譯檔提供、測試的中文來源改為 `tests/zh-text/sync-status.ts`）
- `api-connectivity`：MODIFIED「`/health` 為內部診斷路由」（靜態 `metadata` 改為依語系的 `generateMetadata`，移除 L1 的「屬後續 change」過渡敘述）
- `site-not-found`：MODIFIED「全站未匹配路由顯示中文 404 頁」（`not-found.tsx` 的靜態 `metadata` 改為 `generateMetadata`）、「英文語系的 404 頁」（navbar 已為英文）
- `quiz`：MODIFIED「`/quiz` 之 metadata」（`export const metadata` 改為 `generateMetadata`，中文值不變）
- `scoreboard`：MODIFIED「`/scoreboard` 之 metadata」（同上）
- `dev-workflow`：ADDED「server 端翻譯 API 的測試替身」「翻譯替身遇缺少的翻譯即失敗」「既有測試的中文比對來源」

`tour-experience` 的「`/tour` 之 metadata」只要求「提供獨立 metadata」且未指名 `export const metadata`，改為 `generateMetadata` 後條文仍成立，英文值由 `i18n`「各頁 metadata 依語系產生」規範，故不列 delta。

## Impact

- **相依**：無新增、無升級（`package.json`、`pnpm-lock.yaml` SHALL NOT 變動）
- **前端產品程式碼**：
  - 新增 `nextjs-pickball/i18n/page-metadata.ts`
  - 修改 `nextjs-pickball/components/layout/{SiteNavbar,AccountEntry}.tsx`、`components/auth/LoginForm.tsx`、`components/sync/{SyncStatusNotice,LocalFallbackBanner}.tsx`、`lib/sync/sync-status.ts`、`components/matchmaker/MatchmakerTabs.tsx`（只合併匯入）
  - 修改 `nextjs-pickball/app/[locale]/{login,scoreboard,tour,quiz,health}/page.tsx`、`app/[locale]/not-found.tsx`、`app/[locale]/matchmaker/layout.tsx`
  - 修改 `nextjs-pickball/messages/{zh-TW,en}.json`（新增 `navbar`、`account`、`login`、`sync`、`localFallback`、`scoreboard`、`tour`、`quiz` 八個 namespace）、`i18n/client-namespaces.ts`、`i18n/hardcoded-han-allowlist.ts`（只刪項目）
- **OpenNext 設定**（tasks §9）：修改 `nextjs-pickball/open-next.config.ts`（incrementalCache 改為 `@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache`、`enableCacheInterception: true`），新增 `nextjs-pickball/open-next.config.test.ts`。不改 `wrangler.jsonc`、`app/[locale]/layout.tsx`，不需任何遠端資源（R2／KV／D1），CF Dashboard 的 build／deploy command 不變（理由見 design「OpenNext 預產頁改由靜態資源快取回應」）
- **測試**：新增英文渲染、key 回傳、metadata、替身等單元測試與 `tests/e2e/i18n/` 下五個 spec；`tests/setup.ts`、`tests/i18n-mock.ts` 擴充；新增 `tests/zh-text/sync-status.ts`。既有測試檔的變動逐檔列於 design「既有測試檔變動清單」（3 檔改寫 metadata 斷言的取值方式、10 檔只改 import 來源，連同 `tests/setup.ts`、`tests/i18n-mock.ts` 共 15 項，coordinator 2026-12-05 核可；apply 期追加第 16 項 `components/auth/LoginForm.locale.test.tsx` 只改一行按鈕查詢，共 16 項），**既有 it／test 名稱與斷言意義不變**
- **文件**：`nextjs-pickball/CLAUDE.md`（多語系段：範式、metadata helper、server 替身、`tests/zh-text/`、onError；目錄約定的 `lib/sync/` 匯出清單；「Cloudflare Workers 部署（OpenNext）」段的 `open-next.config.ts` 說明）
- **不改**：`hono-pickball/**`、`packages/pickball-core/**`、`openspec/specs/**`、`openspec/schemas/**`、`docs/**`、`i18n-runbook-l1-l9.md`、`components/ui/**`、`lib/navActive.ts`、`lib/matchmaker/section-nav.ts`、`middleware.ts`、`i18n/routing.ts`、`i18n/request.ts`、`app/site-document.tsx`
- **使用者可見**：中文畫面與 `<title>` 逐字不變；`/en/...` 的 navbar、帳號入口、登入頁、同步提示與各頁 `<title>` 為英文（各頁主內容仍為中文，`/en` 仍無入口且 noindex）
- **建置**：路由表與 L1 相同（`/[locale]/health`、`/[locale]/scoreboard`、`/_not-found` 為 ƒ，其餘兩語系皆 ●）；OpenNext preview（workerd）下預產頁回 200、未知網址仍回完整 404
