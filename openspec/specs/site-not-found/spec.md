# site-not-found Specification

## Purpose
TBD - created by archiving change site-not-found-and-nav-active. Update Purpose after archive.

## Requirements

### Requirement: 全站未匹配路由顯示中文 404 頁

404 頁由兩個檔案組成：

- `nextjs-pickball/app/[locale]/not-found.tsx` MUST 存在，匯出 404 頁的 `main` 內容元件，並作為 `[locale]` 底下任何 segment 呼叫 `notFound()` 而該 segment 沒有自己的 `not-found` 時的 404 畫面。它 MUST 是 Server Component（檔案 SHALL NOT 標 `"use client"`）。文案 MUST 取自翻譯檔的 `notFound` namespace，原始碼 SHALL NOT 寫死中文字串。
- `nextjs-pickball/app/global-not-found.tsx` MUST 存在，並由 `nextjs-pickball/next.config.ts` 的 `experimental.globalNotFound: true` 啟用；它負責**全站未匹配路由**（含中間件把 `/<路徑>` 改寫成 `/zh-TW/<路徑>` 後仍無對應路由者）。它以請求所屬的語系（由 next-intl 中間件標記，見 `i18n`）渲染 `nextjs-pickball/app/site-document.tsx` 文件外殼，內含上述內容元件，因此全站 navbar 照常顯示。

採 `global-not-found` 而非在 `[locale]` 下放 catch-all 路由呼叫 `notFound()` 的理由：動態渲染時在頁面內丟出 `notFound()`，Next 的伺服器端輸出會退化成錯誤外殼（`<html id="__next_error__">`，沒有 `lang`、沒有 `<h1>`、標題不依語系），要等 JavaScript 載入後才顯示正確內容；`global-not-found` 是路由層級直接渲染完整文件，不經丟錯路徑。

內容要求：

- `not-found.tsx` MUST 匯出依語系的 `generateMetadata`（經 `nextjs-pickball/i18n/page-metadata.ts`），`title` 取自翻譯檔的 `notFound.metaTitle`，中文為「找不到頁面 | 匹克球指南」（與其他頁 `<頁名> | 匹克球指南` 的格式一致）；SHALL NOT 以匯入整份翻譯檔的方式取靜態值。實際回應的文件 `<title>` 由 `global-not-found.tsx` 的 `generateMetadata` 依語系產生，中文版 MUST 為同一字串。
- MUST 以 `<main>` 包住內容，內含恰一個 `h1`「找不到這個頁面」與一段中文說明（說明網址不存在或連結已失效）。
- MUST 提供至少兩個導回連結：「回首頁」指向 `/`、「前往對戰分配」指向 `/matchmaker`（英文語系分別為 `/en`、`/en/matchmaker`）。兩者 MUST 以 `nextjs-pickball/components/ui/button.tsx` 的 `Button asChild` 包 `@/i18n/navigation` 的 `Link` 呈現（沿用站內既有按鈕元件，SHALL NOT 另寫按鈕樣式；`Link` 依目前語系補前綴，見 `i18n`「站內導覽保留目前語系」）。
- 直接開啟或從站內導覽進入 404 頁時 MUST 正常渲染（`h1` 可見），SHALL NOT 出現 `Slot failed to slot onto its children` 執行期錯誤。因此兩顆導回按鈕 MUST 放在 client 元件 `nextjs-pickball/components/layout/NotFoundActions.tsx`（按鈕文字由 `not-found.tsx` 取自翻譯檔後以 props 傳入）：server component 內的 `@/i18n/navigation` `Link` 取語系時會 suspend，被 `Button asChild` 包住時，404 文件載入後的 hydration 偶發上述錯誤。站內導覽到未匹配路徑時 Next 一律改為整頁載入（不存在 soft navigation），因此兩種進入方式走的是同一條文件載入路徑。
- 內容區 MUST 以 `--site-nav-h` 避開固定 navbar（Tailwind `pt-(--site-nav-h)`），SHALL NOT 硬寫 navbar 高度數值（見「全域 navbar 高度以 CSS variable 暴露」）。
- 介面文字 SHALL NOT 含 emoji（`emoji-free-ui`「介面文字不含 emoji，國旗除外」，由既有守門測試掃描 `app/` 與翻譯檔涵蓋）。
- 伺服器回應的 HTML MUST 已含正確的 `lang`、`<title>` 與 `<h1>`，SHALL NOT 為錯誤外殼（`<html id="__next_error__">`）。
- `nextjs-pickball/app/[locale]/layout.tsx` MUST 匯出 `dynamicParams = false`。理由：中間件 matcher 排除帶副檔名的路徑（見 `i18n`「語系路由排除 API、Next 內部路徑與靜態檔」），`/foo.txt`、`/favicon.ico` 這類網址不經語系路由，會以 `foo.txt` 這類值直接成為 `[locale]` 參數；不在 `generateStaticParams` 內的語系值 MUST 在路由層即判為未匹配、交由 `global-not-found` 渲染完整的中文 404，SHALL NOT 進入 layout 後才 `notFound()`（root layout 之上沒有 not-found boundary，伺服器輸出會退化為錯誤外殼）。

狀態碼：造訪未匹配路由時 HTTP 回應狀態 MUST 為 `404`。SHALL NOT 在 `app/[locale]/` 的 root segment 新增 `loading.tsx`（root segment 有 `loading.tsx` 時回應會先以 200 串流，狀態碼即無法再改為 404）。

範圍界線：`/api/*` 由 `nextjs-pickball/app/api/[[...route]]/route.ts` 原樣轉發給 hono-pickball，未匹配的 `/api/*` 路徑 SHALL 維持由後端回應，SHALL NOT 渲染本頁。

已知例外（列入整批後續候選，不在本 change 範圍）：上述「伺服器回應的 HTML MUST 已含正確的 `lang`、`<title>` 與 `<h1>`」與 `dynamicParams = false` 的要求不涵蓋下列兩類網址，兩者都需要刻意構造網址才會碰到：

- 非法語系值接 ƒ 子路由（例如 `/foo.txt/health`、`/foo.txt/scoreboard`）：ƒ 子路由不受 layout 的 `dynamicParams` 約束，狀態碼為 404 但伺服器輸出仍為錯誤外殼。
- `/en/<帶副檔名路徑>`（例如 `/en/foo.html`）：不經中間件（matcher 排除帶副檔名的路徑），request config 退回預設語系，回應為完整 404 但為中文（`lang="zh-Hant"`）；「英文語系的 404 頁」的英文渲染要求不涵蓋這類網址。

#### Scenario: 404 頁匯出中文 metadata 標題

- **WHEN** 以 `params` 為 `{ locale: "zh-TW" }` 呼叫 `nextjs-pickball/app/[locale]/not-found.tsx` 匯出的 `generateMetadata`
- **THEN** 回傳值的 `title` 為字串「找不到頁面 | 匹克球指南」
- **驗收**：`nextjs-pickball/app/[locale]/not-found.test.tsx`，it 名稱「404 頁匯出中文 metadata 標題」

#### Scenario: 404 頁顯示中文標題、說明與兩個導回連結

- **WHEN** 渲染 `not-found.tsx` 的預設匯出元件
- **THEN** 存在 level 1 的 heading「找不到這個頁面」，且 `main` 內含一段非空的中文說明文字
- **THEN** 存在名稱為「回首頁」的連結 `href === "/"`、名稱為「前往對戰分配」的連結 `href === "/matchmaker"`，兩者皆帶 `data-slot="button"`
- **THEN** `main` 的 class token 含 `pt-(--site-nav-h)`
- **驗收**：`nextjs-pickball/app/[locale]/not-found.test.tsx`，it 名稱「404 頁顯示中文標題、說明與回首頁、前往對戰分配兩個連結」

#### Scenario: 造訪不存在的路徑回應 404 並顯示中文 404 頁

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 開啟 `/this-page-does-not-exist`
- **THEN** 回應狀態為 404
- **THEN** 文件 `<title>` 為「找不到頁面 | 匹克球指南」；`main` 內可見 heading「找不到這個頁面」與「回首頁」「前往對戰分配」兩個連結；頁面不含英文預設文案「This page could not be found」
- **THEN** 全站 navbar（header）仍可見
- **驗收**：`nextjs-pickball/tests/e2e/specs/site-not-found.spec.ts`，test 名稱「造訪不存在的路徑回應 404 並顯示中文說明與導回連結」

#### Scenario: 中文未知路徑的 SSR HTML 完整

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求（不執行 JavaScript）取得 `/no-such-page` 與 `/matchmaker/xyz`
- **THEN** 兩者狀態皆為 404；回應 HTML 含 `<html lang="zh-Hant"`、`<title>找不到頁面 | 匹克球指南</title>` 與內容為「找不到這個頁面」的 `<h1>`；不含 `id="__next_error__"`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「中文未知路徑回 404，SSR HTML 帶 lang zh-Hant、中文 h1 與中文標題」

#### Scenario: 不經語系路由的非法語系網址回應完整 404

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求（不執行 JavaScript）取得 `/foo.txt`（帶副檔名，中間件不處理，`foo.txt` 會成為 `[locale]` 參數）
- **THEN** 狀態為 404；回應 HTML 含 `<html lang="zh-Hant"`、`<title>找不到頁面 | 匹克球指南</title>` 與內容為「找不到這個頁面」的 `<h1>`；不含 `id="__next_error__"`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「不經語系路由的非法語系網址回 404，SSR HTML 為完整中文 404 頁」

#### Scenario: 從 404 頁點擊回首頁

- **GIVEN** 已開啟 `/this-page-does-not-exist`
- **WHEN** 點擊 `main` 內的「回首頁」
- **THEN** 網址變為 `/`，且首頁內容已渲染（不再顯示 heading「找不到這個頁面」）
- **驗收**：`nextjs-pickball/tests/e2e/specs/site-not-found.spec.ts`，test 名稱「404 頁點擊回首頁後導回首頁」

#### Scenario: 直接開啟或站內導覽進入 404 頁

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 直接開啟 `/nope`（英文為 `/en/nope`）三次；另開啟 `/`（英文為 `/en`），待 app router 完成 hydration（`window.history.state.__NA` 為 `true`）後，以 `window.next.router.push("/nope")`（英文為 `/en/nope`）站內導覽一次
- **THEN** 每次網址皆為該路徑，`main` 內 level 1 heading「找不到這個頁面」（英文為「Page not found」）可見
- **THEN** 過程中沒有任何訊息含 `Slot failed` 的 pageerror 或 console error
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「直接開啟或站內導覽進入 404 頁時正常渲染且不出現 Slot 錯誤」

#### Scenario: 404 頁文案不含 emoji

- **WHEN** 執行 emoji 守門測試（掃描 `nextjs-pickball/app/` 等目錄的介面文字）
- **THEN** `app/[locale]/not-found.tsx` 與 `app/global-not-found.tsx` 不產生任何違規
- **驗收**：`nextjs-pickball/app/emojiFree.test.ts`，it 名稱「app、components、data、lib、hooks 的介面文字不含 emoji 或 emoji 類符號」

### Requirement: 英文語系的 404 頁

`/en/` 底下的未匹配路徑（例如 `/en/no-such-page`、`/en/matchmaker/xyz`）SHALL 由 `nextjs-pickball/app/global-not-found.tsx` 以英文渲染 404 頁：HTTP 狀態 `404`、`<html lang="en">`、`<title>` 為「Page Not Found | Pickleball Guide」、`main` 內恰一個 `h1`「Page not found」、一段英文說明，以及導回連結「Back to home」（`/en`）與「Go to Matchmaker」（`/en/matchmaker`）。這些內容 MUST 在伺服器回應的 HTML 內即完整存在，SHALL NOT 為錯誤外殼（`<html id="__next_error__">`）；`main` 內可見文字 SHALL NOT 含中日韓字元。navbar 照常顯示（文案依語系，見 `site-navbar`）。 `/en/<帶副檔名路徑>` 不在此列（已知例外，見「全站未匹配路由顯示中文 404 頁」）。

#### Scenario: 英文語系的 404 元件以英文呈現

- **GIVEN** 測試語系設為 `en`
- **WHEN** 渲染 `nextjs-pickball/app/[locale]/not-found.tsx` 的預設匯出元件
- **THEN** 存在 level 1 的 heading「Page not found」；`main` 內的說明文字不含中日韓字元；存在名稱為「Back to home」與「Go to Matchmaker」的連結，兩者皆帶 `data-slot="button"`
- **驗收**：`nextjs-pickball/app/[locale]/not-found.en.test.tsx`，it 名稱「英文語系的 404 頁顯示英文標題、說明與兩個導回連結」

#### Scenario: 英文未知路徑的 SSR HTML 完整

- **GIVEN** 前後端 dev server 皆已啟動
- **WHEN** 以 HTTP 請求（不執行 JavaScript）取得 `/en/no-such-page` 與 `/en/matchmaker/xyz`
- **THEN** 兩者狀態皆為 404；回應 HTML 含 `<html lang="en"`、`<title>Page Not Found | Pickleball Guide</title>` 與 `<h1` 開頭且內容為「Page not found」的元素；不含 `id="__next_error__"`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「英文未知路徑回 404，SSR HTML 帶 lang en、英文 h1 與英文標題」

#### Scenario: 英文 404 頁的導回連結保留語系

- **GIVEN** 已開啟 `/en/no-such-page`
- **WHEN** 點擊 `main` 內的「Back to home」
- **THEN** 網址變為 `/en`，`<html lang>` 為 `en`
- **驗收**：`nextjs-pickball/tests/e2e/i18n/routing.spec.ts`，test 名稱「英文 404 頁的導回連結帶 /en 前綴」
