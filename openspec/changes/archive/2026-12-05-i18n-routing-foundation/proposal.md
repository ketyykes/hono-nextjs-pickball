# Proposal: i18n-routing-foundation

## Why

全站要同時支援繁體中文（`/`，預設）與英文（`/en/...`），分九棒完成（L1～L9，見 repo root `i18n-runbook-l1-l9.md`）。
後面八棒都要翻譯文案，但沒有語系路由、翻譯檔、測試替身與守門測試之前，任何一棒都無從開始；
S0 spike 已在 workerd 實證 `middleware.ts`＋next-intl 可行，並找出 404 的 SSR 外殼退化與 messages 全量序列化兩個必須先處理的問題。
本 change 把這些基礎建設一次到位：`/en` 可以進入，但內容除試點三處外仍是中文。

## What Changes

- 新增相依 `next-intl@^4.16.3`；新增 `nextjs-pickball/i18n/`（routing、navigation、request 與幾個純函式）、`nextjs-pickball/messages/{zh-TW,en}.json`、`nextjs-pickball/middleware.ts`（D1 定案 ②）
- `next.config.ts` 以 `createNextIntlPlugin` 包裝，並開啟 `experimental.globalNotFound`
- `nextjs-pickball/app/` 下所有頁面與 layout 搬進 `app/[locale]/`（`app/api/`、`globals.css`、`emojiFree.test.ts`、`globals.print.test.ts` 留在原位）：
  - `[locale]/layout.tsx` 依語系設定 `<html lang>`（`zh-Hant`／`en`）、`generateStaticParams`、`setRequestLocale`、語系化 `generateMetadata`
  - 新增 `app/fonts.ts`（三套字型）與 `app/site-document.tsx`（`<html>`／`<body>`、navbar、備援提示、`<ViewTransition>`、`NextIntlClientProvider`），由 `[locale]/layout.tsx` 與 `app/global-not-found.tsx` 共用
  - 未知網址改由 `app/global-not-found.tsx` 依語系渲染完整的 404 文件（SSR 即帶正確 `lang`、`<h1>`、`<title>`，狀態 404），不採 S0 的 `[locale]/[...rest]` catch-all
- 站內導覽改走 `@/i18n/navigation`：14 個 `next/link`、7 個 `next/navigation` 的匯入全數替換，並以 ESLint `no-restricted-imports` 擋直接匯入
- 寫死路徑的觸點改成保留語系：計分板錄影離開確認後的導航、參賽者表單「實力分級表」連結、Google 登入的 `callbackURL`／`errorCallbackURL`；`lib/navActive.ts` 與 `hooks/useLeaveConfirm.ts` 不改（改由 next-intl 的 `usePathname` 與呼叫端處理，理由見 design）
- `NextIntlClientProvider` 只傳該路由 client 元件需要的 namespace（`i18n/client-namespaces.ts` 登記、`pickMessages` 篩選）
- `/en` 下所有頁面帶 `robots: noindex, nofollow`（D3，L9 移除）
- 試點翻譯：404 頁、`/health` 主內容、root layout 的 `title`／`description`
- 測試基礎建設：`tests/setup.ts` 全域 mock `next-intl` 與 `@/i18n/navigation`（既有元件測試零修改）、`setTestLocale`；`messages` 中英一致性測試；`hardcodedHan` 守門測試與允許清單；`emojiFree.test.ts` 新增一個 it 掃描 `messages/*.json`；Playwright 第八個 project `i18n`（只跑 chromium）
- **不是 BREAKING**：既有中文網址、文案、狀態碼與 API 路徑全部不變

## Capabilities

### New Capabilities

- `i18n`：網址分語系、`<html lang>`、靜態產出、翻譯檔結構與一致性、client namespace 範圍、站內導覽保留語系、上線前 noindex、寫死漢字守門

### Modified Capabilities

- `site-not-found`：MODIFIED「全站未匹配路由顯示中文 404 頁」——檔案路徑改為 `app/[locale]/not-found.tsx`，未知網址改由 `app/global-not-found.tsx` 渲染、SSR HTML 須完整；ADDED「英文語系的 404 頁」
- `api-connectivity`：MODIFIED「`/health` 為內部診斷路由」——驗收錨點路徑；ADDED「英文語系的 health 頁」
- `dev-workflow`：ADDED「站內導覽 API 一律經 `@/i18n/navigation`」「單元測試的翻譯替身」「導覽 API 的測試替身」「英文 E2E 以 i18n project 執行」
- `emoji-free-ui`：ADDED「翻譯檔文案不含 emoji」
- `auth`：MODIFIED「前端 Google 登入的請求契約」——`startGoogleSignIn` 新增可選的導回網址參數，英文介面導回 `/en`、`/en/login`；MODIFIED「本機測試帳號登入頁」——路徑
- `pickleball-guide-page`：REMOVED 舊字型 Requirement（指名 `app/layout.tsx`）並 ADDED 新版（改由 `app/fonts.ts` 載入、`lang` 依語系；舊 Scenario 的檔名錨點無法沿用，故不用 MODIFIED）；MODIFIED「拆檔結構符合 components / data / hooks 三層」「HomePage 移除 starter 樣板內容」「價位以 1~10 星級呈現，不揭露實際金額」——路徑
- `tour-experience`：MODIFIED「首頁 CTA 串接並觸發方向性過場」——`Link`／`router` 改走 `@/i18n/navigation`、`<ViewTransition>` 位置；MODIFIED「`/tour` 之 metadata」——路徑
- `user-data-sync`：MODIFIED「資料來源確定前的等待中畫面」「session 無法確認時的阻擋畫面與本機備援」——路徑（`LocalFallbackBanner` 改掛在 `app/site-document.tsx`）
- 只更新以路徑定位的錨點（內容不變）：`data-transfer`、`match-history`（3 條）、`match-stage`（2 條）、`player-stats`（2 條）、`quiz`、`scoreboard`（2 條）、`visual-export`

## Impact

- **相依**：**只新增 `next-intl@^4.16.3`**（`nextjs-pickball/package.json` 的 `dependencies`；`pnpm-lock.yaml` 只能出現 next-intl 及其遞移相依）。**不升級** `@opennextjs/cloudflare`（1.19.11）、`next`（16.2.9）、`wrangler`（4.99）；不新增 lodash 等其他套件（`pickMessages` 自寫）
- **前端產品程式碼**：
  - 新增 `nextjs-pickball/{middleware.ts,global.d.ts}`、`nextjs-pickball/components/layout/ReloadOnPathnameChange.tsx`（apply 期追加，見 design Open Questions「404 頁 soft navigation 迴歸」）、`nextjs-pickball/components/layout/NotFoundActions.tsx`（verify 第 1 輪 W2 追加，見 design「Verify 處置紀錄」）、`nextjs-pickball/i18n/**`、`nextjs-pickball/messages/{zh-TW,en}.json`、`nextjs-pickball/app/{fonts.ts,site-document.tsx,global-not-found.tsx}`
  - 搬移 `nextjs-pickball/app/{layout.tsx,page.tsx,not-found.tsx,health,login,matchmaker,quiz,scoreboard,tour}` 至 `app/[locale]/`
  - 修改 `nextjs-pickball/next.config.ts`、`eslint.config.mjs`、`playwright.config.ts`、`vitest.config.ts`（apply 期追加 `server.deps.inline: ["next-intl"]`，理由見 design Open Questions「B 組實作紀錄」）、`package.json`，以及 18 個匯入 `next/link`／`next/navigation` 的檔案（清單見 design）、`components/matchmaker/PlayerForm.tsx`、`lib/auth/session-client.ts`
- **測試**：新增 i18n 純函式、翻譯檔、守門、替身 smoke、英文渲染等單元測試；新增 `tests/e2e/i18n/`、`tests/e2e/recording/i18n-leave.spec.ts`；`tests/setup.ts` 加全域 mock；既有測試檔的變動只有 5 個隨頁面搬移的檔（內容零修改）與 `app/emojiFree.test.ts` 新增一個 it（逐檔理由見 design「既有測試檔變動清單」）
- **文件**：`nextjs-pickball/CLAUDE.md`（路由路徑、`i18n/` 與 `messages/` 目錄、測試替身、`i18n` project、ESLint 規則、`.next` 清除規則）
- **不改**：`hono-pickball/**`、`packages/pickball-core/**`、雲端同步、資料格式、`openspec/schemas/**`、`docs/**`；無 migration
- **使用者可見**：中文網址與畫面不變；`/en/...` 可手動輸入網址進入（無入口、不進索引，內容除 404 與 `/health` 外仍為中文）
- **建置**：`next build` 路由表多一行 `ƒ Proxy (Middleware)` 與棄用警告（D1 ② 的預期代價）；`/_not-found` 由 ○ 變為 ƒ（未知網址依請求的語系渲染，取代 S0 的 catch-all ƒ）
