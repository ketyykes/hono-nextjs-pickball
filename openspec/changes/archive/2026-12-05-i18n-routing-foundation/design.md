# Design: i18n-routing-foundation

## Context

- 整批目標與已定案決策見 repo root `i18n-runbook-l1-l9.md`（使用者已定案 1～4、D1～D7、技術設計基線、S0 結果）。本 change 是九棒中的 L1，只做基礎建設與三處試點翻譯；L2～L9 照本檔定下的慣例接手。
- 現況（`main@ff34ef2`）：Next 16.2.9＋React 19.2.4＋`@opennextjs/cloudflare` 1.19.11＋wrangler 4.99；`nextjs-pickball/app/` 下 9 個頁面、2 個 layout、1 個 `not-found.tsx`，沒有 `middleware.ts`／`proxy.ts`；除 `/health`（`force-dynamic`）與 `/scoreboard`（讀 `searchParams`）外全部靜態產出。107 個元件中 103 個是 client component。
- S0 spike（2026-12-04，分支已刪）在 workerd 實證：② `middleware.ts`＋next-intl 4.16.3 全部通過 curl 矩陣；兩個語系的頁面維持 ●；既有單元測試在全域 mock 下零修改全綠；既有 E2E 只有 404 標題一條需要補 catch-all 的 `generateMetadata`。S0 同時留下五件 L1 必須定案的事（本檔「Decisions」逐一定案）：404 的 SSR 外殼退化、每個路由的 namespace 範圍、`.next` 清除、View Transition 的驗收方式、`not-found.test.tsx` 的 `metadata.title` 斷言。
- 本 change **不用 git worktree**：apply 在主 repo 的 `change/i18n-routing-foundation` 分支進行（`environment.md`）。
- 利害關係人：使用者（中文版零迴歸、`/en` 不得外流）、L2～L9 的 propose 作者與 Implementer（要照抄本檔的慣例）。

## Goals

- `/` 系列網址與畫面逐字不變；`/en/...` 可進入，`<html lang>` 正確，未知網址在兩個語系都回 404 且 SSR HTML 完整。
- 翻譯管線打通：`messages/*.json`、型別、server／client 兩種取用方式、測試替身、守門測試全部就位，L2 起只要「搬字串＋補英文」。
- 不讓靜態產出退化，不讓每頁 HTML 隨文案總量成長。
- 站內導覽在兩個語系都保留語系前綴，並以 lint 擋住回歸。

## Non-Goals

- 不翻譯 navbar、各頁內容與各頁 `metadata`（L2～L8）；不做語系切換鈕、不移除 noindex、不做 hreflang／`og:locale`（L9）。
- 不升級 Next、OpenNext、wrangler；不改用 `proxy.ts`（列入 runbook「後續候選」）。
- 不碰 `hono-pickball/**`、`packages/pickball-core/**`、雲端同步與資料格式。
- 不做 sitemap、robots.txt、`metadataBase`。

## Decisions

### Decision: 路由機制採 `middleware.ts`（D1 ②）

**Choice**: `nextjs-pickball/middleware.ts` 以 next-intl 的 `createMiddleware(routing)` 攔截請求；`routing` 定義在 `nextjs-pickball/i18n/routing.ts`：`locales: ["zh-TW", "en"]`、`defaultLocale: "zh-TW"`、`localePrefix: "as-needed"`、`localeDetection: false`、`localeCookie: false`（不設會寫入 `NEXT_LOCALE` cookie；verify 第 3 輪 S1 補記）。`matcher` 為 next-intl 文件的預設排除式 `"/((?!api|_next|_vercel|.*\\..*).*)"`。

**Rationale**: S0 已在 workerd 實證通過（含 `/zh-TW/*` 307、`Accept-Language: en-US` 不轉址、無 `Set-Cookie`、自動帶 hreflang `Link` 標頭、`/api/health` 與 `/icon.svg` 不經語系路由）。不必升級框架。

**Alternatives considered**:
- ① `proxy.ts`：要 Next 16.4.5 以上、wrangler 4.148 以上、OpenNext 1.20.19 以上（runbook S0 結果），等於先做框架升級，不屬本批（列入 runbook「後續候選」）。
- ③ `rewrites`／`redirects`：每個 layout／page 自行處理語系、沒有 hreflang 標頭；② 已可行，不需退到此方案。

### Decision: 目錄配置——全部頁面搬進 `app/[locale]/`，文件外殼抽成 `app/site-document.tsx`

**Choice**:

```
nextjs-pickball/
├─ middleware.ts
├─ global.d.ts                 ← next-intl AppConfig（Locale、Messages）
├─ i18n/
│  ├─ routing.ts               ← defineRouting（唯一的語系設定）
│  ├─ navigation.ts            ← createNavigation(routing)：Link、useRouter、usePathname、redirect、permanentRedirect、getPathname
│  ├─ request.ts               ← getRequestConfig：requestLocale → locale、動態 import messages
│  ├─ html-lang.ts             ← htmlLangOf(locale)
│  ├─ seo.ts                   ← robotsForLocale(locale)
│  ├─ locale-path.ts           ← splitLocalePrefix(path)
│  ├─ pick-messages.ts         ← pickMessages(messages, namespaces)
│  ├─ client-namespaces.ts     ← CLIENT_NAMESPACES 登記表
│  ├─ icu-arguments.ts         ← icuArgumentNames(message)
│  ├─ hardcoded-han-allowlist.ts
│  └─ hardcodedHan.test.ts（與各模組的 *.test.ts）
├─ messages/{zh-TW,en}.json、messages/messages.test.ts
├─ tests/{setup.ts,i18n-mock.ts,i18n-mock.test.tsx,cjk.ts}
└─ app/
   ├─ fonts.ts                 ← 三套 next/font/google
   ├─ site-document.tsx        ← <html lang>／<body>／SiteNavbar／LocalFallbackBanner／<ViewTransition>／NextIntlClientProvider
   ├─ global-not-found.tsx     ← 未知網址的 404 文件（見下一條 Decision）
   ├─ [locale]/
   │  ├─ layout.tsx            ← generateStaticParams、hasLocale、setRequestLocale、generateMetadata、<SiteDocument>
   │  ├─ not-found.tsx、not-found.test.tsx、not-found.en.test.tsx
   │  ├─ page.tsx、health/、login/、matchmaker/（含 layout.tsx）、quiz/、scoreboard/、tour/
   ├─ api/[[...route]]/        ← 留在原位
   └─ globals.css、emojiFree.test.ts、globals.print.test.ts ← 留在原位
```

不保留 `app/layout.tsx`：root layout 就是 `app/[locale]/layout.tsx`。`site-document.tsx` 是非路由檔（Next 不把它當成 segment），`import "./globals.css"` 放在這裡，`[locale]/layout.tsx` 與 `global-not-found.tsx` 都經由它輸出完全相同的文件外殼。搬移一律用 `git mv`（保留歷史，並讓 C9 的 diff 顯示為 rename）。

**Rationale**: `global-not-found.tsx` 必須自己輸出 `<html>`／`<body>` 並自行載入 CSS 與字型；若不抽出共用外殼，404 頁與一般頁的字型、navbar、備援提示會各寫一份並逐漸漂移。`next/font` 的呼叫必須在模組頂層，因此獨立成 `app/fonts.ts`（layout 檔不能匯出 Next 規範以外的名稱）。

**Alternatives considered**:
- 保留 `app/layout.tsx` 只回傳 `children`、`<html>` 放在 `[locale]/layout.tsx`：多一層空殼，且 root `not-found` 仍無法得知語系。
- `global-not-found.tsx` 自己寫一份外殼：重複，違反 DRY。

### Decision: 未知網址的 404 改由 `global-not-found` 渲染（S0 五件事之一：SSR 外殼退化）

**Choice**: `next.config.ts` 開 `experimental.globalNotFound: true`，新增 `app/global-not-found.tsx`；**不**建立 S0 用過的 `app/[locale]/[...rest]/page.tsx`。`global-not-found.tsx`：

1. `const locale = await getLocale()`（next-intl/server；中間件把請求標記為 `zh-TW` 或 `en`，request config 以 `requestLocale` 取得，不合法時退回預設語系）。
2. `setRequestLocale(locale)` 後渲染 `<SiteDocument locale={locale}><NotFound /></SiteDocument>`（`NotFound` 匯入自 `./[locale]/not-found`）。
3. `generateMetadata` 回傳 `getTranslations({ locale, namespace: "notFound" })` 的 `metaTitle` 與 `icons`（與 layout 相同）。Next 對 404 自動加 `noindex`。

`app/[locale]/not-found.tsx` 保留，作為 `[locale]` 底下任何 segment 呼叫 `notFound()` 時的 boundary，同時是 `global-not-found` 渲染的內容元件。

**Rationale**（已讀 Next 16.2.9 原始碼查證）: `node_modules/next/dist/server/app-render/app-render.js` 中，動態渲染時頁面丟出 `notFound()` 會讓 Fizz 的 shell 渲染失敗，接著由 `getErrorRSCPayload` 產生 `<html id="__next_error__"><head></head><body></body></html>` 的錯誤外殼，再把原本的 RSC 串流內嵌給 client 自行重建——這正是 S0 觀察到「瀏覽器內正確、SSR 沒有 `lang`／`<h1>`、英文標題仍是中文」的成因；只有 build 期 prerender 路徑（`findPrerenderHTTPErrorBoundaryTree`）會改渲染最近的 not-found boundary。catch-all 頁面必然是動態路由，因此 catch-all 方案無解。`main` 之所以正常，是因為未知網址根本不匹配任何路由，Next 直接渲染 `/_not-found`（不經丟錯）。`global-not-found` 正是 Next 文件（`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/not-found.md`）為「root layout 位於頂層動態 segment（如 `app/[country]/layout.tsx`）」準備的寫法：路由層級直接渲染完整文件，支援 `generateMetadata`。拿掉 catch-all 後，`/<未知>`（中間件改寫為 `/zh-TW/<未知>`）與 `/en/<未知>` 都不匹配任何路由，正好走這條路徑。

**代價**: `getLocale()` 讀取中間件標記的請求標頭，`/_not-found` 由 ○ 變為 ƒ（`main` 為 ○；S0 的 catch-all 本來也是 ƒ，總數不變）。`globalNotFound` 在 16.2.9 仍標示 experimental。

**apply 期驗證關卡（必過，否則停下回報）**: §4 完成後在 `next dev`（E2E）與 `preview`（workerd，C11）兩處都要看到：`/no-such-page`、`/matchmaker/xyz`、`/en/no-such-page`、`/en/matchmaker/xyz` 回 404，SSR HTML 的 `lang` 與 `<title>` 依語系、含 `<h1>`，且無 `__next_error__`（4.4 時英文 `h1` 文字仍為中文，6.2 翻譯後由 E2E 驗英文；C11 時須為英文）。

**Fallback（只能由 coordinator 決定）**: 若 `global-not-found` 在 OpenNext 1.19.11 不被處理、`/_not-found` 無法動態取得語系、或 build 失敗，leader MUST 停止並回報 `BLOCKED`（附 curl 輸出與 build log），SHALL NOT 自行改走 catch-all。coordinator 的備案是 S0 的 catch-all＋`generateMetadata`：瀏覽器內正確、狀態碼 404，但 SSR 為錯誤外殼；採用時要修改本 change 的 `site-not-found` delta（移除 SSR 完整性的要求）並告知使用者這項取捨。

**Alternatives considered**:
- S0 的 `[locale]/[...rest]` catch-all＋`notFound()`：SSR 錯誤外殼（見上），僅作 fallback。
- catch-all 頁面直接渲染 404 內容而不丟 `notFound()`：SSR 正確但 HTTP 狀態為 200，違反 `site-not-found`。
- 中間件維護一份已知路徑清單，未知路徑改寫到 404 路由並設狀態碼：路徑清單與 `app/` 重複、會漂移，且 OpenNext 是否保留改寫回應的狀態碼未知。
- `global-not-found` 渲染固定單一語系：`/en` 的 404 會是中文，不合 L1 驗收。

### Decision: 每個路由只傳該頁需要的 namespace（S0 五件事之二）

**Choice**:

- `i18n/client-namespaces.ts` 匯出 `CLIENT_NAMESPACES`（`as const satisfies Record<string, readonly (keyof Messages)[]>`），key 為「需要在 client component 用翻譯的範圍」：
  - `shell`：`app/site-document.tsx` 內的 client 元件（navbar、帳號入口、備援提示）。**L1 為 `[]`**，L2 加入 `navbar` 等。
  - 頁面範圍以路由命名：`home`、`quiz`、`scoreboard`、`tour`、`login`、`matchmaker`（區段共用：`app/[locale]/matchmaker/layout.tsx` 的 `MatchmakerTabs`）、`matchmakerPlay`、`matchmakerPlayers`、`matchmakerHistory`、`matchmakerData`、`matchmakerStats`。L1 不建立這些 key，由各棒在第一次需要時新增。
- `site-document.tsx`：`<NextIntlClientProvider messages={pickMessages(await getMessages(), CLIENT_NAMESPACES.shell)}>`（locale 由 provider 自動繼承）。
- 頁面的 client 部分需要翻譯時，該頁的 server `page.tsx`（或區段的 server `layout.tsx`）以巢狀 `NextIntlClientProvider` 包住 client 部分，`messages={pickMessages(messages, CLIENT_NAMESPACES.<範圍>)}`。目前四個 matchmaker 子頁是 `"use client"` 頁面，L5／L6 需要時在區段 `layout.tsx`（server）或把頁面拆成 server 外殼＋client 本體。
- 巢狀 provider 的 `messages` **整包取代**上層、不合併（已以 Context7 查 next-intl 文件確認：「individual props are treated as atomic, therefore e.g. `messages` need to be merged manually」）。所以範圍陣列要列出該範圍 client 元件用到的**所有** namespace，含共用的（例如 L3 的 `errors`）。漏列時 next-intl 會在 console 報 `MISSING_MESSAGE`，既有 E2E 的 console 監看會抓到。
- 只在 server component、`generateMetadata` 使用的 namespace（L1 的 `site`、`notFound`、`health`）不列入任何範圍，因此不會進到任何頁面的 RSC payload。
- `pickMessages` 自寫（淺層挑選頂層 key），不引入 lodash。

**Rationale**: S0 量到 `/` 的 HTML gzip 多 812 B、`/matchmaker` 多 775 B，只因 next-intl 4 的 provider 預設把**全部** messages 序列化進每一頁；九棒做完約有數千個 key，若不裁切，每頁都會帶整份雙語文案。登記表集中在一個檔，Stage 1 Reviewer 容易逐範圍核對，`messages.test.ts` 也能機械檢查每個 namespace 確實存在。

**Alternatives considered**:
- 全部傳（next-intl 4 預設）：每頁 HTML 隨文案總量成長。
- 每個 client 元件各自包 provider（next-intl 文件的 `pick(messages, 'ClientCounter')` 範例）：provider 數量多、範圍零散，難以審查。
- 各 `page.tsx` 自己寫 namespace 陣列：Next 的 page 檔不能匯出自訂名稱，陣列散落各頁無法集中檢查。

### Decision: 翻譯檔的 namespace 與 key 命名規則

**Choice**: 頂層 key 為 namespace，依「使用該文案的路由或共用區塊」命名（camelCase）；路由 namespace 與 `CLIENT_NAMESPACES` 的範圍名稱一致（例如 `quiz`、`matchmakerPlayers`），共用區塊用功能名（`site`、`navbar`、`errors`、`sync`、`common`）。第二、三層 key 依畫面語意命名（`title`、`description`、`backHome`、`metaTitle`），頁面 `<title>` 一律叫 `metaTitle`、`<meta description>` 叫 `metaDescription`。深度上限 3 層（namespace＋最多兩層）。ICU 參數名稱用 camelCase、與程式碼的變數同名（`{latencyMs}`）。

**Rationale**: 規則簡單到可以用測試檢查（camelCase、深度），L2～L8 不同 agent 寫出來的 key 才會一致；`metaTitle` 固定命名讓 L2 的 `generateMetadata` 可以寫成通用 helper。

**Alternatives considered**:
- next-intl 文件慣用的 PascalCase namespace（`NotFoundPage`）：與專案 TS 的物件 key 慣例（camelCase）不一致。
- 以元件檔名為 namespace：同一頁的多個元件共用文案時要重複定義。

### Decision: L1 的試點範圍與文案

**Choice**: 三個檔案改為讀翻譯檔（其餘含漢字的檔案在允許清單內，由後續各棒處理）：

| 檔案（搬移後） | 含漢字介面文字行數 | namespace.key |
|---|---|---|
| `app/[locale]/layout.tsx`（原 `app/layout.tsx`） | 2 | `site.metaTitle`、`site.metaDescription` |
| `app/[locale]/not-found.tsx` | 5 | `notFound.metaTitle`、`title`、`description`、`backHome`、`goMatchmaker` |
| `app/[locale]/health/page.tsx` | 2（另有 5 行只含全形冒號的欄位標籤，英文版也必須換掉） | `health.metaTitle`、`title`、`service`、`timestamp`、`requestUrl`、`latency`、`error` |

行數為盤點腳本（TypeScript AST 走訪字串常值、樣板字串、JSX 文字，以 `\p{Script=Han}` 判定）在 `main@ff34ef2` 的結果。

文案（`zh-TW` 值 MUST 與搬移前逐字相同）：

| key | zh-TW | en |
|---|---|---|
| `site.metaTitle` | 匹克球新手完全入門：規則與球拍選購一次搞懂 | Pickleball for Beginners: Rules and Paddle Buying Guide |
| `site.metaDescription` | 規則與球拍選購一次搞懂的匹克球新手完整指南 | A complete beginner's guide to pickleball rules and choosing a paddle |
| `notFound.metaTitle` | 找不到頁面 \| 匹克球指南 | Page Not Found \| Pickleball Guide |
| `notFound.title` | 找不到這個頁面 | Page not found |
| `notFound.description` | 你要找的網址不存在，可能是連結已失效或網址輸入有誤。 | The page you are looking for does not exist. The link may be broken or the URL may be mistyped. |
| `notFound.backHome` | 回首頁 | Back to home |
| `notFound.goMatchmaker` | 前往對戰分配 | Go to Matchmaker |
| `health.metaTitle` | API 連線狀態 \| 匹克球指南 | API Connection Status \| Pickleball Guide |
| `health.title` | API 連線狀態 | API connection status |
| `health.service` | service：{service} | service: {service} |
| `health.timestamp` | timestamp：{timestamp} | timestamp: {timestamp} |
| `health.requestUrl` | requestUrl：{requestUrl} | requestUrl: {requestUrl} |
| `health.latency` | latency：{latencyMs} ms | latency: {latencyMs} ms |
| `health.error` | error：{error} | error: {error} |

（表中 `\|` 為 Markdown 跳脫，實際字串是 `|`。）404 頁的「404」字樣與 `/health` 的 `ok`／`fail` 徽章不分語系，維持字面量。新出現的譯名「匹克球指南」→ Pickleball Guide、「找不到頁面」→ Page Not Found 已由 coordinator 補進 runbook 術語表（標註 L1 新增）；其餘譯文依術語表，表內沒有的新術語回報 leader 補表。英文 404 的 `h1` 刻意不用 Next 預設文案「This page could not be found」，E2E 才能分辨是否為自訂頁。

**Rationale**: runbook 指定的三處試點分別打通 server component（`useTranslations`）、async server page（`getTranslations`）、`generateMetadata` 三條取用路徑。

**Alternatives considered**: 在 L1 順便翻譯 navbar：屬 L2 範圍，且會動到 `site-navbar` 的大量既有測試錨點。

### Decision: 預設語系的靜態 `metadata` 改讀翻譯檔，保留 `not-found.test.tsx` 的斷言（S0 五件事之五）

**Choice**: `app/[locale]/not-found.tsx` 與 `app/[locale]/health/page.tsx` 繼續匯出**靜態** `metadata`，`title` 改為 `import zhTW from "@/messages/zh-TW.json"` 後取 `zhTW.notFound.metaTitle`／`zhTW.health.metaTitle`。`not-found.test.tsx` 的「404 頁匯出中文 metadata 標題」與 `health/page.test.ts` 的兩條 metadata 斷言**原樣保留**（測試檔內容零修改，只隨頁面搬移路徑）。

- 404：實際 `<title>` 由 `global-not-found.tsx` 的 `generateMetadata` 依語系提供；`not-found.tsx` 的靜態 `metadata` 只在 `[locale]` 底下有 segment 呼叫 `notFound()` 時才可能被使用（目前沒有），其值等於預設語系文案，與 `global-not-found` 共用同一個 key，不會漂移。
- `/health`：`/en/health` 的 `<title>` 在 L2 之前仍是中文（頁面主內容已是英文）。L2 會把所有頁面的 `metadata` 改為 `generateMetadata`，屆時一併改寫 `health/page.test.ts` 並列入 L2 的既有測試變動清單。

**Rationale**: 符合「既有測試檔零修改」；原始碼不再寫死中文，兩個檔案可以移出 `hardcodedHan` 允許清單；`/health` 是 noindex 的內部診斷頁，標題暫為中文沒有使用者影響。

**Alternatives considered**:
- 改寫 `not-found.test.tsx` 改測 `global-not-found` 的 `generateMetadata`：需要另外 mock `next-intl/server`，測試檔有實質修改；而 E2E 已涵蓋兩個語系的 `<title>`。
- 移除 `not-found.tsx` 的 `metadata`：`site-not-found` 主 spec 的情境與既有測試會失效。
- `/health` 改 `generateMetadata` 並改寫測試：與 L2 的工作重疊，且讓 L1 多一個既有測試變動。
- 保留中文字面量並把兩個檔留在允許清單：試點不完整，允許清單一開始就要為 L1 自己的檔案開例外。

### Decision: 寫死路徑的觸點

**Choice**（盤點以 `grep` 搜尋 `next/link`、`next/navigation`、`location.assign`、`href="/` 得到）：

| 觸點 | 處理 |
|---|---|
| 14 個 `next/link`、7 個 `next/navigation`（共 18 個檔，清單見下表） | 匯入改為 `@/i18n/navigation`，呼叫方式不變 |
| `lib/navActive.ts` | **不改**。navbar 改用 next-intl 的 `usePathname`（回傳去前綴的路徑），判定函式收到的仍是 `/matchmaker/players` 這類路徑 |
| `lib/matchmaker/section-nav.ts` | **不改**，理由同上（`MatchmakerTabs` 改用 next-intl 的 `usePathname`） |
| `hooks/useLeaveConfirm.ts` | **不改**。它回傳的 `pendingHref` 是 `<a>` 的實際網址（已含 `/en`），契約「同源傳路徑＋查詢＋錨點」不變；修正放在呼叫端 |
| `components/scoreboard/Scoreboard.tsx` 的 `onNavigate` | `const target = splitLocalePrefix(url)`；`target.locale === useLocale()` 時 `router.push(target.href)`（**只傳一個參數**），不同時 `router.push(target.href, { locale: target.locale })`；跨源仍 `window.location.assign(url)` |
| `components/matchmaker/PlayerForm.tsx` 的 `<a href="/#levels" target="_blank">` | 改為 `@/i18n/navigation` 的 `Link`，保留 `target`、`rel`、文字與 `sr-only` 說明 |
| `lib/auth/session-client.ts` 的 `callbackURL: "/"`、`errorCallbackURL: "/login"` | `startGoogleSignIn(navigate?, redirects?)`，`redirects` 預設為原值；`LoginForm` 以 `useLocale()`＋`getPathname` 算出目前語系的 `/` 與 `/login` 傳入 |

`Scoreboard` 只傳一個參數的理由：既有 `components/scoreboard/Scoreboard.test.tsx` 斷言 `push` 為 `toHaveBeenCalledWith("/quiz")`（在全域替身下 `useRouter` 直接轉接 `next/navigation` 的 mock），多帶 `{ locale }` 會讓既有測試轉紅；同語系時 next-intl 的 `router.push(href)` 本來就會補上目前語系前綴。

18 個匯入替換檔案：

| 檔案 | 匯入 |
|---|---|
| `app/[locale]/not-found.tsx` | `Link` |
| `app/[locale]/matchmaker/page.tsx` | `useRouter` |
| `components/auth/LoginForm.tsx` | `Link`、`useRouter` |
| `components/guide/HeroTourCta.tsx` | `Link` |
| `components/layout/AccountEntry.tsx` | `Link` |
| `components/layout/SiteNavbar.tsx` | `Link`、`usePathname` |
| `components/matchmaker/{CourtCard,EmptyMatches,EmptyStage,LocalImportNotice}.tsx` | `Link` |
| `components/matchmaker/MatchmakerTabs.tsx` | `Link`、`usePathname` |
| `components/quiz/ResultScreen.tsx` | `Link` |
| `components/scoreboard/{GameOverDialog,MatchBindingNotice,ScoreboardSetup}.tsx` | `Link` |
| `components/scoreboard/Scoreboard.tsx` | `useRouter` |
| `components/tour/stages/ClosingStage.tsx`、`components/tour/TourSkipButton.tsx` | `useRouter` |

**Rationale**: 讓 next-intl 處理前綴，判定邏輯維持純函式且不需要知道語系。

**Alternatives considered**:
- 改 `navActive`／`section-nav` 讓它們自己去前綴：重複 next-intl 已做的事。
- `Scoreboard` 改用 `next/navigation` 的 `useRouter`（`url` 已含前綴）：要在 lint 規則開例外，且 L9 語系切換鈕被攔下時（`/en/...` 從中文頁點出）仍要能切換語系。
- `startGoogleSignIn` 自己讀語系：`lib/` 是非 React 模組，不得使用 next-intl 的 hook（runbook 規則）。

### Decision: ESLint `no-restricted-imports`

**Choice**: 在 `nextjs-pickball/eslint.config.mjs` 的 `defineConfig([...])` 末尾（`globalIgnores` 之前）新增：

```js
{
  files: ["**/*.{ts,tsx,js,jsx,mjs}"],
  ignores: ["**/*.test.ts", "**/*.test.tsx", "tests/**"],
  rules: {
    "no-restricted-imports": ["error", {
      paths: [
        { name: "next/link", message: "請改用 @/i18n/navigation 的 Link：它會依目前語系補上網址前綴。" },
        {
          name: "next/navigation",
          importNames: ["useRouter", "usePathname", "redirect", "permanentRedirect"],
          message: "請改用 @/i18n/navigation 的同名 API：它會依目前語系處理網址前綴。",
        },
      ],
    }],
  },
}
```

apply 時以 `pnpm --filter ./nextjs-pickball exec eslint --print-config components/layout/SiteNavbar.tsx` 確認 `eslint-config-next` 沒有既有的 `no-restricted-imports` 設定（flat config 的同一條規則後者會整個覆蓋前者的 options）；若有，合併其 `paths` 而不是覆蓋，並記入 Open Questions。

**Rationale**: 測試檔與 `tests/**` 必須能匯入 Next 原生 API（全域替身要轉接、既有測試的型別匯入）。`next/navigation` 只限制與網址前綴有關的四個名稱。

**Alternatives considered**: 用 `no-restricted-syntax` 或自訂規則：`no-restricted-imports` 已足夠且訊息清楚。

### Decision: 單元測試替身（沿用 S0 的做法）

**Choice**:

- `tests/i18n-mock.ts`（**不得匯入 `"next-intl"`**）匯出 `setTestLocale`、`getTestLocale`、`resetTestLocale` 與 `createNextIntlMock(actual)`、`createNavigationMock(actual)` 兩個工廠；工廠以參數接收原模組，用 `actual.createTranslator({ locale, messages })`、`actual.createFormatter({ locale })` 實作 `useTranslations(namespace)`、`useFormatter()`，`useLocale()` 回傳目前測試語系，`useMessages()` 回傳該語系的 messages，`NextIntlClientProvider` 為 `({ children }) => children`。
- `tests/setup.ts`：
  ```ts
  vi.mock("next-intl", async (importOriginal) => createNextIntlMock(await importOriginal()));
  vi.mock("@/i18n/navigation", async (importOriginal) => createNavigationMock(await importOriginal()));
  afterEach(() => { cleanup(); resetTestLocale(); });
  ```
- `createNavigationMock` 的 `Link`／`usePathname`／`useRouter`／`redirect` 轉接回 `next/link`／`next/navigation`；`getPathname` 優先沿用原模組（`createNavigation` 產生的純函式）。**若 `importOriginal()` 載入 `@/i18n/navigation` 時因 `next-intl/navigation` 依賴被 mock 的 `next-intl` 而循環或失敗**（S0 沒有測過 `importOriginal` 這條路徑），改為在 mock 內依 `routing`（`localePrefix: "as-needed"`）自行計算：預設語系回傳原 `href`，其他語系回傳 `/${locale}` 加上 `href`（`href === "/"` 時只回傳 `/${locale}`），並把改法記入 Open Questions。`tests/i18n-mock.test.tsx` 的「替身下的 getPathname 依語系計算網址」對兩種做法都成立。
- 需要真實 next-intl 的測試（`i18n/navigation.test.tsx`）在檔頭 `vi.unmock("next-intl")`、`vi.unmock("@/i18n/navigation")`。

**Rationale**: S0 實證 138 檔／1258 測試零修改全綠；既有 5 個 `vi.mock("next/navigation")` 因轉接而照常生效。

**Alternatives considered**: 在每個既有測試包 `NextIntlClientProvider`：要改上百個測試檔，違反整批完成判準 1。

### Decision: `hardcodedHan` 守門與允許清單

**Choice**:

- 測試檔 `i18n/hardcodedHan.test.ts`，掃描函式寫在測試檔內（與 `app/emojiFree.test.ts` 同一套 AST 走訪：字串常值、`NoSubstitutionTemplateLiteral`、樣板字串各段、`JsxText`；JSX 屬性的字串值是 `StringLiteral`），pattern `\p{Script=Han}`。不抽出與 `emojiFree.test.ts` 共用的 helper：那會修改既有測試檔；重複約 30 行，L9 收尾時可再評估。
- 掃描範圍（以 `process.cwd()` 為 `nextjs-pickball/`，repo root 為其上一層）：`nextjs-pickball/{app,components,data,lib,hooks,i18n}`、`nextjs-pickball/middleware.ts`、`packages/pickball-core/src`；只看非測試 `.ts`／`.tsx`，排除 `*.d.ts`。`messages/*.json` 不掃（那是放中文的地方）；`hono-pickball/src` 不掃（後端內部錯誤與 log 不翻譯，runbook 非目標）。
- 允許清單 `i18n/hardcoded-han-allowlist.ts`（非測試檔，後續各棒刪項時不算修改既有測試檔）：

  ```ts
  export type I18nChangeId =
    | "i18n-site-shell" | "core-error-codes" | "i18n-scoreboard" | "i18n-matchmaker-play"
    | "i18n-matchmaker-data" | "i18n-guide-tour" | "i18n-quiz" | "i18n-launch";
  export interface HardcodedHanAllowance {
    /** repo root 相對路徑；以 / 結尾為目錄前綴，否則為單一檔案 */
    readonly path: string;
    /** 負責移除本項的 change；null 代表永久保留 */
    readonly removeIn: I18nChangeId | null;
    /** 為何仍含漢字（永久項 MUST 說明為何不翻譯） */
    readonly reason: string;
  }
  export const HARDCODED_HAN_ALLOWLIST: readonly HardcodedHanAllowance[] = [ … ];
  ```

- 初始清單（`main@ff34ef2` 盤點，路徑為搬移後；`removeIn` 依 runbook 各棒範圍指派，只含 `metadata` 的頁面檔歸 `i18n-site-shell`）：

  | path | 行數 | removeIn |
  |---|---|---|
  | `nextjs-pickball/app/[locale]/login/page.tsx` | 1 | `i18n-site-shell` |
  | `nextjs-pickball/app/[locale]/scoreboard/page.tsx` | 2 | `i18n-site-shell` |
  | `nextjs-pickball/app/[locale]/tour/page.tsx` | 2 | `i18n-site-shell` |
  | `nextjs-pickball/app/[locale]/page.tsx` | 5 | `i18n-guide-tour` |
  | `nextjs-pickball/app/[locale]/quiz/page.tsx` | 4 | `i18n-quiz` |
  | `nextjs-pickball/app/[locale]/matchmaker/page.tsx` | 2 | `i18n-matchmaker-play` |
  | `nextjs-pickball/app/[locale]/matchmaker/players/page.tsx` | 8 | `i18n-matchmaker-play` |
  | `nextjs-pickball/app/[locale]/matchmaker/history/page.tsx` | 2 | `i18n-matchmaker-data` |
  | `nextjs-pickball/app/[locale]/matchmaker/data/page.tsx` | 2 | `i18n-matchmaker-data` |
  | `nextjs-pickball/components/auth/` | 11 | `i18n-site-shell` |
  | `nextjs-pickball/components/layout/` | 9 | `i18n-site-shell` |
  | `nextjs-pickball/lib/sync/` | 8 | `i18n-site-shell` |
  | `nextjs-pickball/components/scoreboard/` | 80 | `i18n-scoreboard` |
  | `nextjs-pickball/lib/scoreboard/` | 15 | `i18n-scoreboard` |
  | `nextjs-pickball/hooks/useRoundStore.ts` | 5 | `i18n-matchmaker-play` |
  | `nextjs-pickball/hooks/useRemoteRoundStore.ts` | 4 | `i18n-matchmaker-play` |
  | `nextjs-pickball/components/matchmaker/` | 189 | `i18n-matchmaker-data`（L5 可把它拆成檔案項目後移除自己負責的檔） |
  | `nextjs-pickball/lib/matchmaker/` | 56 | `i18n-matchmaker-data`（同上） |
  | `nextjs-pickball/components/guide/` | 130 | `i18n-guide-tour` |
  | `nextjs-pickball/components/tour/` | 31 | `i18n-guide-tour` |
  | `nextjs-pickball/data/guide/` | 141 | `i18n-guide-tour`（`skillLevels` 由 L5 先建雙語模組） |
  | `nextjs-pickball/components/quiz/` | 10 | `i18n-quiz` |
  | `nextjs-pickball/data/quiz/` | 94 | `i18n-quiz` |
  | `packages/pickball-core/src/api/` | 11 | `core-error-codes`（L3 依 D5 決定哪些改為永久項） |
  | `packages/pickball-core/src/matchmaker/` | 53 | `core-error-codes`（同上） |

  實際內容以 apply 時盤點腳本的輸出為準；與上表不同時記入 Open Questions。
- 「只減不增」由 coordinator 驗證（`git diff main -- nextjs-pickball/i18n/hardcoded-han-allowlist.ts` 只有刪除或收窄），測試只能檢查清單沒有過期項目、路徑不重複、`reason` 非空。

**Rationale**: 目錄層級讓初始清單短（25 項），過期檢查逼後續各棒翻完就刪項；檔案層級用在 `app/`，因為同一個目錄裡有已翻與未翻的頁面。

**Alternatives considered**:
- 清單放在測試檔內：後續每棒都要改測試檔，與「既有測試檔零修改」的稽核衝突。
- 逐行允許（`檔案:行號`）：行號一動就失效，維護成本高。

### Decision: 翻譯檔一致性測試與 ICU 參數抽取

**Choice**: `messages/messages.test.ts` 六個 it（key 集合、ICU 參數、en 無中日韓字元、非空無 TODO、camelCase 與深度、client 登記表）。ICU 參數由自寫的 `i18n/icu-arguments.ts`（遞迴下降解析：`{name}`、`{name, type}`、`{name, plural|select|selectordinal, … {子訊息}}`；`#` 不是參數；`'{'` 單引號跳脫依 ICU 規則處理）取出。中日韓字元 pattern 放 `tests/cjk.ts`：`/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}　-〿！-｠]/u`（含 CJK 標點與全形符號，才能擋下 `service：` 這類全形冒號），E2E 與單元測試共用。

**Rationale**: next-intl 底層的 ICU 解析器是遞移相依，pnpm 嚴格模式下不能直接匯入；新增相依違反「只新增 next-intl」。L1 的參數只有簡單參數，但 L4 起會出現 `plural`，抽取器要先備妥並有測試。

**Alternatives considered**: 以 regex 抓 `{word}`：會把 `plural` 子訊息內的 `{# player}` 誤判、漏掉巢狀參數。

### Decision: Playwright `i18n` project

**Choice**: 在 `projects` 陣列末尾新增 `{ name: "i18n", testDir: "./tests/e2e/i18n", use: { ...devices["Desktop Chrome"] } }`，不設 `storageState`、不改 `webServer`。L1 的 17 條 test 都在 `tests/e2e/i18n/routing.spec.ts`（propose 時 15 條；verify 第 1 輪 S1 新增 `/foo.txt` 非法語系 404、第 2 輪 S3 新增 404 Slot 錯誤守門（合併前 gate 後改寫為直接開啟或站內導覽）各一條）；錄影離開確認的英文情境放 `tests/e2e/recording/i18n-leave.spec.ts`（`recording` project 有假攝影機）。SSR HTML 的檢查用 `request.get()`（不執行 JavaScript），轉址檢查用 `maxRedirects: 0`。

**Rationale**: 比照 `user-data`、`recording` 的隔離慣例；Playwright 的 Desktop Chrome 預設 `locale` 就是 `en-US`，所以「瀏覽器語言為英文仍顯示中文」的情境不需額外設定（spec 檔內仍明確寫 `test.use({ locale: "en-US" })` 以表意）。

**Alternatives considered**: 英文 E2E 放進五個瀏覽器 project：測試數乘以五，且與引擎無關。

### Decision: `/en` 的 noindex

**Choice**: `i18n/seo.ts` 的 `robotsForLocale(locale)`：`en` → `{ index: false, follow: false }`、`zh-TW` → `undefined`；`[locale]/layout.tsx` 的 `generateMetadata` 回傳 `{ title, description, icons, robots: robotsForLocale(locale) }`。Next 的 metadata 以頂層欄位淺層合併，子頁沒有自己的 `robots` 時沿用 layout 的值，`/health`、`/login` 的頁面層 `robots` 照常覆蓋（兩者本來就是 noindex）。L9 改為兩個語系都回傳 `undefined`。

**Rationale**: 一個純函式集中判定，L9 只改一處；不需要 `robots.txt`（`/en` 與中文同一個 origin，robots.txt 無法只擋語系又不影響其他路徑的寫法維護）。

**Alternatives considered**: 中間件加 `X-Robots-Tag` 標頭：要在中間件組合 next-intl 的回應，增加複雜度。

### Decision: 靜態產出與 `setRequestLocale`

**Choice**: `[locale]/layout.tsx` 匯出 `generateStaticParams()`（`routing.locales.map((locale) => ({ locale }))`），以 `hasLocale(routing.locales, locale)` 驗證後 `setRequestLocale(locale)`；`app/[locale]/` 下每個 server `page.tsx`（`page.tsx`、`health`、`login`、`quiz`、`scoreboard`、`tour`、`matchmaker/data`、`matchmaker/history`）與 server `layout.tsx`（`matchmaker/layout.tsx`）都接收 `params` 並呼叫 `setRequestLocale`。`"use client"` 頁面（`matchmaker/page.tsx`、`players`、`stats`）不適用。`i18n/request.ts` 不讀 cookie／header。

**Rationale**: next-intl 文件要求每個要靜態產出的 page／layout 都呼叫（Next 會獨立渲染 layout 與 page）；漏掉時一旦該頁用到 next-intl server API 就會改為動態渲染（R2）。現在就統一，後續各棒不必逐頁回頭補。（apply 期實測：layout 與 page 共用 request cache，單檔漏寫在 build 路由表可能看不出來，防護改為逐檔審查，見 Open Questions「C 組實作紀錄」。）

**Alternatives considered**: 只在 layout 呼叫：現階段頁面沒用 next-intl API 所以看不出差異，但 L2 起各頁 `generateMetadata`／`getTranslations` 就可能退化（是否看得出來見 Open Questions「C 組實作紀錄」）。

### Decision: `.next` 清除規則（S0 五件事之三）

**Choice**: 下列時機 MUST 先停掉所有 dev server（`lsof -i :3005 -i :8787`＋`ps` 找出本 repo 的 PID）再 `rm -rf /Users/m2_24gb/Desktop/project/nextjs-pickball/nextjs-pickball/.next`：

1. §4 每次搬移或新增路由檔（`git mv` 頁面、建立 `global-not-found.tsx`）之後，第一次跑 dev／E2E／build 之前。
2. 在「L1 之前」與「L1 之後」的分支之間切換（`main`↔`change/i18n-routing-foundation`，以及 L1 合併後切回任何舊分支）之後。
3. 每次 `build`（C4）之前、合併前全瀏覽器 gate 之前、`preview`（C11）之前。

寫入 `tasks.md`（4.3、4.5、§8 各步）、`environment.md` 的 Setup／注意事項與 `nextjs-pickball/CLAUDE.md`。

**Rationale**: S0 實測 Turbopack 開發快取記著舊的路由樹，dev server 會 panic（`AppPageLoaderTree no longer exists`），瀏覽器無限重新整理，E2E 大量「waiting for navigation to finish」逾時——看起來像測試壞掉，其實是快取。

**Alternatives considered**: 只在出錯時清：症狀不直觀，會被誤判為 flaky 或程式錯誤。

### Decision: View Transition 改手動驗收（S0 五件事之四）

**Choice**:

- 自動化部分（regression guard）：`i18n/navigation.test.tsx` 以真實 next-intl 驗證 `Link` 把 `transitionTypes` 原樣交給 `next/link`、`useRouter().push` 把選項原樣交給 Next router（兩個語系的方向性過場都靠這個轉傳）。
- 手動部分（tasks 8.10，由 coordinator 或使用者在桌面 Chrome 執行，**合併前必做**）：DevTools → More tools → Animations，播放速度 10%；依序在「參考站」與「本分支 `pnpm dev`（先清 `.next`）」做下列六個操作，記錄每個操作是否出現 `::view-transition` 動畫與方向：
  1. `/` 點「進入完整體驗 →」（預期 `nav-forward`，由右滑入）
  2. `/tour` 點「跳過 →」（預期 `nav-back`，由左滑入）
  3. `/tour` 捲到最後點「回到完整指南」（預期 `nav-back`）
  4.～6. 在 `/en`、`/en/tour` 重複 1～3（英文版應與中文參考結果相同）
  參考站為正式站（部署的是 `main` 的程式碼）；也可在開分支前於 `main` 的 `pnpm dev` 先做一次。判定：本分支六個操作的結果與參考站對應的中文操作一致。結果寫在 tasks 8.10。
- **不**用 `startViewTransition` 攔截或 `::view-transition` 偵測的自動化探針。

**Rationale**: S0 用兩種探針在**未改動的 `main`** 上同樣量到 0 次，探針本身不可靠，不能拿來判定退化；轉傳契約可以自動化，動畫本身只能人眼確認。

**Alternatives considered**: Playwright 截圖比對過場中途畫面：時序不穩定，會變成 flaky test。

## 既有測試檔變動清單

除下列各檔外，既有測試檔（`*.test.ts(x)`、`tests/**`、`tests/e2e/**`）SHALL NOT 有任何 diff。

| 檔案 | 變動 | 理由 |
|---|---|---|
| `app/not-found.test.tsx` → `app/[locale]/not-found.test.tsx` | 只改路徑（`git mv`），內容 0 行變動 | 與 `not-found.tsx` 同層；以 `./not-found` 相對匯入 |
| `app/health/page.test.ts` → `app/[locale]/health/page.test.ts` | 同上 | 與頁面同層，`./page` 相對匯入 |
| `app/login/page.test.ts` → `app/[locale]/login/page.test.ts` | 同上 | 同上 |
| `app/matchmaker/page.test.tsx` → `app/[locale]/matchmaker/page.test.tsx` | 同上 | 同上 |
| `app/matchmaker/stats/page.test.tsx` → `app/[locale]/matchmaker/stats/page.test.tsx` | 同上 | 同上 |
| `app/emojiFree.test.ts` | **只新增**一個 it「messages 的中英文案不含 emoji 或 emoji 類符號」，既有 it 與 helper 0 行變動 | runbook 要求 emoji 守門涵蓋翻譯檔；共用同檔的 `hasEmoji`，避免第二套 pattern |
| `tests/setup.ts` | 新增全域 mock 與 `afterEach` 還原 | 測試基礎建設（TDD 例外層 `tests/**`），讓既有元件測試零修改 |

## Risks / Trade-offs

- [Risk] `global-not-found` 為 experimental，OpenNext 1.19.11 可能不處理或把 `/_not-found` 當靜態 → Mitigation: §1.4 先查原始碼，§4 與 C11 兩處實測；失敗時停下回報，由 coordinator 決定是否改走 S0 catch-all（見對應 Decision 的 Fallback）。
- [Risk] `getLocale()` 在 `global-not-found` 取不到中間件標記（例如 OpenNext 的中間件實作不轉傳請求標頭）→ Mitigation: 同上關卡；E2E 與 C11 都比對 `lang`。
- [Risk] 漏掉某頁的 `setRequestLocale` 或 request config 讀 header，頁面退化為動態（R2）→ Mitigation: C4 逐行比對路由表（可抓到 request config 讀 header 造成的整體退化）；單檔漏寫 `setRequestLocale` 會被 layout 的呼叫經 request cache 遮蔽、C4 抓不到，只能靠 Stage 2 Reviewer 逐頁核對。
- [Risk] 全域 mock 的 `importOriginal("@/i18n/navigation")` 循環載入 → Mitigation: 測試替身 Decision 已定義備案寫法；`tests/i18n-mock.test.tsx` 對兩種寫法都成立。
- [Risk] vitest 在 mock factory 內循環等待而整批無輸出（S0 踩過）→ Mitigation: `tests/i18n-mock.ts` 不得匯入 `"next-intl"`；派工單明列；跑不起來時先懷疑循環 import。
- [Risk] `Scoreboard` 的 `router.push` 參數改變讓既有 `Scoreboard.test.tsx` 轉紅 → Mitigation: 同語系只傳一個參數（寫死路徑觸點 Decision）。
- [Risk] `.next` 舊快取讓 dev server panic，E2E 大量逾時被誤判 → Mitigation: `.next` 清除規則寫進 tasks／environment；E2E 逾時先查是否漏清。
- [Risk] Next 16 每次 dev／build 印 `middleware` 棄用警告 → Mitigation: 預期代價，記錄於 proposal；升級後改 `proxy.ts` 已列 runbook 後續候選。
- [Risk] `/en/health` 的 `<title>` 在 L2 前仍是中文 → Mitigation: noindex 的內部頁、`/en` 無入口；L2 統一改 `generateMetadata`。
- [Risk] `hardcodedHan` 允許清單被放寬 → Mitigation: coordinator 以 `git diff main` 檢查只減不增（runbook 標準流程第 4 步）。
- [Risk] `eslint-config-next` 已有 `no-restricted-imports` 時被覆蓋 → Mitigation: `eslint --print-config` 先確認（ESLint Decision）。
- [Risk] `/_not-found` 由 ○ 變 ƒ → Mitigation: 本檔與 `i18n` spec 明列例外為 `/_not-found`（runbook 完成判準 5 已同步為 global-not-found 的措辭）；啟用 `globalNotFound` 後路由表若以其他名稱列出該項，4.5 記錄實際名稱並視為同一項。
- [Risk] 搬移後的 `login/page.tsx`、`health/page.tsx` 匯入 `next-intl/server`（`setRequestLocale`／`getTranslations`），既有 `login/page.test.ts`、`health/page.test.ts` 會在 happy-dom 環境載入它 → Mitigation: 測試只讀模組匯出、不呼叫這些函式；若載入本身失敗，在 `tests/setup.ts`（已授權變動）加 `vi.mock("next-intl/server", importOriginal)` 的最小替身，不改既有測試檔，並記入 Open Questions。

## Migration Plan

無資料遷移。部署面：本批全程不 push（D3）；`/en` 無入口且 noindex。回滾＝在 `main` revert 合併 commit，並 `rm -rf nextjs-pickball/.next`（路由樹會變回 L1 之前）。

## Open Questions

（apply 階段在此追加查證結果與 blocker。）

- §1.3 Context7 查證 next-intl 4.16.3 的 `createNavigation` 對 `"/#levels"`、`"/#court"` 這類帶 hash 的 `href` 在 `en` 的輸出是 `/en#levels` 還是 `/en/#levels`（spec 兩者皆接受）；`getLocale()` 在 `global-not-found` 的取得方式；`AppConfig` 的宣告位置。
  - **結論（已結案）**：`AppConfig` 宣告於 `nextjs-pickball/global.d.ts`；`global-not-found` 以 `await getLocale()` 取語系後 `setRequestLocale`（4.4 關卡與 8.6 preview 實測 `/en/no-such-page` 為 `lang="en"`）；hash 連結的確切字串文件未載明，由 E2E「英文語系的實力分級表連結帶 /en 前綴」以 `/^\/en\/?#levels$/` 守住（兩種寫法皆接受，未另記確切輸出）。出處：本節「apply 階段查證結果」1.3 ①②④、tasks 4.4、8.6。
- §1.4 OpenNext 1.19.11 對 `global-not-found` 的處理（原始碼搜尋結果）。
  - **結論（已結案）**：OpenNext 與 `@opennextjs/aws` 原始碼無 `global-not-found` 字樣，Next 把它編進 `/_not-found` 路由（build 列為 `ƒ /_not-found`），OpenNext 視為一般 `_not-found` 頁；8.6 在 workerd preview 實測三個 404 網址皆為完整 SSR、無 `__next_error__`。出處：本節「apply 階段查證結果」1.4、tasks 8.4、8.6。
- Next 的型別檢查是否接受非 root `not-found.tsx` 匯出 `metadata`（`main` 的 root `not-found.tsx` 可以；搬進 `[locale]` 後若 `next build` 型別檢查拒絕，停下回報，因為牽動既有測試的斷言）。
  - **結論（已結案）**：接受。`app/[locale]/not-found.tsx` 匯出 `metadata` 後 `next build`（含型別檢查）exit 0，既有 `not-found.test.tsx` 的 `metadata.title` 斷言零修改通過。出處：tasks 4.5、6.2、8.4（build exit 0）。

### apply 階段查證結果（leader，2026-12-04）

- **1.2 對齊 main**：以 python difflib 逐條比對 15 個既有 capability 的 MODIFIED／REMOVED Requirement 與主 spec（主 spec 最後變動為 `4a20eab`，早於本 change propose）。所有差異皆為本 change 刻意修改：路徑插入 `[locale]/`、`site-not-found`／`auth`／`tour-experience`／`user-data-sync`／`api-connectivity` 新增的句子與 Scenario；`pickleball-guide-page` 的 REMOVED 標題在主 spec 存在。無需重新套用。`openspec validate --strict` 通過。
- **1.3 Context7（`/amannn/next-intl`；Context7 沒有 4.16.3 版本索引，提供的是現行文件）**：
  ① `AppConfig` 以 `declare module "next-intl" { interface AppConfig { Locale: (typeof routing.locales)[number]; Messages: typeof messages } }` 宣告，文件放在 workspace 根的 `global.ts`／`global.d.ts`，與 design 一致。
  ② `getPathname({ locale, href })` 依 `localePrefix` 自動補前綴（不得手動加），文件未載明 `"/#levels"` 在 `en` 的輸出是 `/en#levels` 或 `/en/#levels`；spec 兩者皆接受，以 2.1 安裝後的實際輸出為準（由 B 組 `navigation.test.tsx`／E2E 驗證）。`href: "/"` 在 `en` 為 `/en`。
  ③ `router.push(href, { locale })`、`router.replace("/about", { locale: "de" })`：第二參數物件含 `locale`，其餘選項轉傳 Next router——與 design 一致。
  ④ 文件建議以 `global-not-found` 處理「中間件未匹配、沒有語系」的請求；async 元件取語系用 `await getLocale()`（由 `i18n/request.ts` 解析）。文件沒有 `global-not-found` 內呼叫 `setRequestLocale` 的範例；design 的寫法（`getLocale()` 後 `setRequestLocale`）以 4.4 關卡實測為準。
  ⑤ 巢狀 `NextIntlClientProvider` 的 props 為 atomic，`messages` 整包取代、不合併（design 已記載，無變化）。
  ⑥ `createTranslator({ locale, messages })`、`createFormatter({ locale })` 可在非 React 環境使用（`use-intl/core`；next-intl 主入口亦匯出），與測試替身 Decision 一致。
  結論：與 design 無衝突。
- **1.4 OpenNext／Next 對 `global-not-found`**：`@opennextjs/cloudflare` 1.19.11 依賴 `@opennextjs/aws` 4.0.2；兩者原始碼皆無 `global-not-found`／`globalNotFound` 字樣，唯一相關處是 `aws/dist/build/copyTracedFiles.js` 以 `app/_not-found/page` 複製 `_not-found` 路由的追蹤檔。Next 16.2.9 的 `experimental.globalNotFound` 由 `next-app-loader` 與 `config-schema` 處理，把 `app/global-not-found` 編進 `/_not-found` 這個 app 路由；因此 OpenNext 視之為一般的 `_not-found` 頁面（啟用後為 ƒ，由 server function 渲染）。無特別支援也無排除，是否正確以 4.4（dev）與 8.6（preview／workerd）實測為準。`/tmp/lock-fast.sh` 已存在，無需重建。

### B 組實作紀錄（3.2）

- **`importOriginal("@/i18n/navigation")` 不可行，改用備案**：`createNavigation` 在建立時就讀取 `next/navigation` 的 `redirect`／`permanentRedirect`，既有測試中只 mock 部分匯出的檔案（`vi.mock("next/navigation", () => ({ usePathname }))` 這類）載入真實導覽模組會拋出 `No "redirect" export is defined on the "next/navigation" mock`（以暫存測試實測）。因此 `tests/i18n-mock.ts` 的 `createNavigationMock` 不載入原模組，`getPathname` 依 `routing.defaultLocale` 自行計算（預設語系回傳原 `href`，其他語系加 `/${locale}` 前綴，`"/"` 只回傳 `/${locale}`）。
- **替身的 `next/link`、`next/navigation` 改由 factory 動態 import 傳入**：setup 先於測試檔執行，若 `tests/i18n-mock.ts` 靜態匯入它們，測試檔稍後的 `vi.mock("next/navigation")` 就蓋不到替身內部；`createNavigationMock` 因此接收 `{ NextLink, nextNavigation }` 參數，且 `next/navigation` 的匯出只在呼叫時才取用。
- **`vitest.config.ts` 新增 `test.server.deps.inline: ["next-intl"]`**：真實 `next-intl/navigation`（`i18n/navigation.test.tsx`）的 ESM 以無副檔名的 `"next/navigation"` 匯入，Node 原生解析會 `ERR_MODULE_NOT_FOUND`。這與 propose 階段的假設（S0 經驗：不需要 `server.deps.inline`）不符（S0 的全域 mock 從未載入真實導覽模組）；這是設定檔，非既有測試檔。


### 測試替身的已知落差（B 組 Stage 2 審查，供 L2 起參考）

- `setTestLocale("en")` 下替身的 `Link`／`router.push` **不會**補 `/en` 前綴、`usePathname` 也不會去前綴；要驗證前綴行為必須 `vi.unmock("@/i18n/navigation")`（如 `i18n/navigation.test.tsx`）。
- 替身 `getPathname` 只處理字串 `href`（物件 href 會得到錯誤字串）；`redirect({ href, locale })` 原樣轉給 `next/navigation` 的 `redirect`。
- `createFormatter({ locale })` 未帶 `timeZone`：日期格式依執行機器時區且會印 ENVIRONMENT_FALLBACK；L2 起元件用 `useFormatter` 時，替身與 `i18n/request.ts` 應共用同一個 `timeZone` 來源。
- `useNow`、`useTimeZone` 等未被替換的 hook 在透明 provider 下會因找不到 context 而丟錯；替身忽略 `NextIntlClientProvider` 收到的 `locale`／`messages`。
- 缺 key 時回傳 key 路徑並 `console.error` MISSING_MESSAGE（與真實預設一致）。
- 替身沒有 `permanentRedirect`（`i18n/navigation.ts` 於 verify 第 1 輪 S2 補匯出，替身未同步）：目前無人使用，存取時 vitest 會丟出明確的缺匯出錯誤；第一個使用者出現時比照 `redirect` 轉接 `next/navigation` 的 `permanentRedirect`。

### C 組實作紀錄（4.2～4.5，leader 整理）

- **`i18n/routing.ts` 追加 `localeCookie: false`**：next-intl middleware 預設在 `/` 寫入 `NEXT_LOCALE` cookie，違反 `i18n`「語系路由 SHALL NOT 寫入任何 cookie」；由 E2E「語系路由不寫入 cookie」守住。（S0 未觀察到 `Set-Cookie`，推測與當時的請求路徑有關，以本次實測為準。）
- **「英文版頁面帶 noindex…」RED 時誤綠**：Next 對 404 回應自動加 `noindex`，`main` 的 `/en*` 為 404 因而通過；test 內英文迴圈補 `expect(response.status()).toBe(200)` 後為真紅（補強斷言，不是放寬）。
- **「頁面 HTML 不含其他路由的翻譯文案」的 `notFound` 部分與實況矛盾（spec 內部矛盾，leader 依 runbook 教訓 5 同步 delta）**：`[locale]/layout.tsx` 的 not-found boundary 被 Next 預先渲染並內嵌於每頁 RSC payload，`/` 與 `/en` 的 HTML 必然含 404 文案（`main` 的 root `not-found.tsx` 下同樣如此）。delta spec 與 test-plan 改為只檢查 `health` namespace 的值；此檢查仍能抓到「provider 序列化全部 messages」的退化。
- **`/_not-found`**：build 路由表以 `ƒ /_not-found` 列出 global-not-found。
- **`setRequestLocale` 的 mutation（拿掉 `quiz/page.tsx` 的呼叫）build 後仍為 ●**：C 組 Stage 2 再拿掉 `tour/page.tsx` 與 `[locale]/layout.tsx` 的呼叫，build 仍全為 ●。依 next-intl 4.16.3 `RequestLocale.js`，`getRequestLocale()` 先讀 React `cache`，靜態產出時 layout 與 page 共用同一份 cache，任一處有呼叫即遮蔽另一處的缺漏；因此 C4 守不住單檔漏寫（先前「L2 起 C4 才守得住」的推論不成立），改以 Stage 2 逐檔比對防護。
- **既有 E2E 新紅**：`tests/e2e/specs/site-not-found.spec.ts`「404 頁點擊回首頁後導回首頁」在 chromium dev 下穩定失敗（網址變 `/`、`/?_rsc=` 回 200，但畫面停在 404 內容）——從 global-not-found 的文件樹 soft navigation 到 `[locale]` 樹沒有換掉畫面。處置見後續紀錄。

### 404 頁 soft navigation 迴歸（C 組升級 opus 處理，78e4bdb）

- **根因**（Next 16.2.9，非 dev 限定）：global-not-found 文件 hydrate 後，router state 根節點帶 `IsRootLayout` 提示；點連結且目標頁在請求當下渲染（`next dev` 的所有頁、正式環境的 ƒ 頁如 `/scoreboard`、`/health`）時，`segment-cache/navigation.js` 的 `convertServerPatchToFullTreeImpl` 把舊 404 樹根節點的提示抄進新樹，`ppr-navigations.js` 的 `updateCacheNodeOnNavigation` 因而略過 `isNavigatingToNewRootLayout`，改做 soft navigation 並重用不渲染子路由的 404 根節點——網址變了、畫面停在 404。`build+start` 下導向已預先抓取的 ● 頁正常，導向 ƒ 頁同樣失敗。
- **修法**：新增 client 元件 `components/layout/ReloadOnPathnameChange.tsx`（只掛在 `app/global-not-found.tsx`），以 `@/i18n/navigation` 的 `usePathname` 記住初始路徑，一改變即 `window.location.reload()`。涵蓋 404 文件內所有 soft navigation 來源（兩個導回按鈕、navbar、`router.push`），不改 `not-found.tsx` 的 `Button asChild`＋`Link` 結構。代價：只在 404 頁多一次 RSC 請求。
- **測試**：`components/layout/ReloadOnPathnameChange.test.tsx` 4 條。RED 與 GREEN 合在同一個 `fix:` commit（升級派工時 leader 只要求一個 fix commit），紅燈（模組不存在）由 Implementer 實跑觀察，**無法以 `git show <RED>^` 機械複驗**，誠實記錄於此。
- **對 C3 的影響**：前端檔數／測試數的預期由「基線＋12／＋32」改為「基線＋13／＋36」。
- 既有 E2E `site-not-found.spec.ts` 兩條在 chromium 恢復綠；`build+start` 下 4.4 curl 關卡與 4.5 路由表皆未退化。

### 404 頁 soft navigation 偶發 Slot 錯誤（D 組 Stage 2 觀察，未決）

- 現象：`next dev` 下開 `/` 後以 `router.push("/nope")` soft navigation 到 404，1/3 次頁面變成「This page couldn't load」，pageerror 為 `Slot failed to slot onto its children`（`components/ui/button.tsx` 的 Radix Slot，堆疊指向 `app/[locale]/not-found.tsx`）；把 `not-found.tsx` 暫改回 `next/link` 時 1 次未重現；直接開 `/nope`、`/en/nope` 無錯誤。
- 推測：next-intl 4.16.3 server 端 `Link` 內部 `use(getLocale())` 可能 suspend，RSC 序列化時 `Button asChild` 拿到尚未 resolve 的子節點。`HeroTourCta` 同寫法，但首頁為靜態產出，未重現。
- 處置：不在 L1 spec 範圍、只在 dev 證實且偶發；E 組翻譯 `not-found.tsx` 時留意，§8.6 preview 實測 soft navigation 到 404 後由 coordinator 裁決是否另開 change（可行修法：404 的按鈕改為 client 小元件，以 client `Link` 取語系不會 suspend）。
- **結案（verify 第 1 輪，coordinator 裁定現在修；commit `091e6aa`、`a0e9d98`）**：
  - 根因：next-intl 4.16.3 react-server 版 `createNavigation` 以 async 的 `getServerLocale()`（`await getConfig()`）取語系，`shared/createSharedNavigationFns.js` 第 41–42 行對 Promise 呼叫 `use(...)`，因此 server component 內的 `Link` 會 suspend；被 `Button asChild`（Radix Slot）包住時，Slot 收到的 children 不保證是可直接合併的單一 element，soft navigation 到 404 時偶發失敗。client 版 `Link` 以 `useLocale()` 同步取語系，不會 suspend。（Radix Slot 1.2.5 本身有處理 lazy children，原始碼推論無法完整解釋失敗機制；修正有效的證據是下列實測。）
  - 修法：兩顆按鈕抽成 client 元件 `components/layout/NotFoundActions.tsx`（`Button asChild` 包 client `@/i18n/navigation` 的 `Link`，`href`／`transitionTypes`／`variant` 不變）；文字由 server 的 `not-found.tsx` 以 `t("backHome")`、`t("goMatchmaker")` 取得後用 props 傳入，`notFound` namespace 不進 client provider（`CLIENT_NAMESPACES.shell` 仍為空）。`not-found.tsx` 仍為 server component、仍匯出 `metadata`，翻譯檔與既有兩個 not-found 單元測試 0 變動。
  - 實測（`next dev` :3005，已清 `.next`；一次性 Playwright 腳本自 `/`、`/en` 以 `window.next.router.push` 交替到 `/nope`、`/en/nope`，收集 pageerror）：修正前 18 次中 **6 次** `Slot failed to slot onto its children`（h1 未渲染）；修正後 **40 次 0 次** Slot 錯誤（其中 1 次為 dev 的 global-not-found chunk 載入 `ERR_CONTENT_LENGTH_MISMATCH`，下一輪 20 次未重現，與 Slot 無關）。其餘 console 錯誤皆為後端未啟動的 503 與 404 頁本身的 404 回應。
  - 守門：拿掉 `NotFoundActions` 的 `"use client"` 時單元測試與 tsc 都抓不到（Stage 2 mutation），由此 E2E 守門——`tests/e2e/i18n/routing.spec.ts`「直接開啟或站內導覽進入 404 頁時正常渲染且不出現 Slot 錯誤」（verify 第 2 輪 S3 新增時名為「從站內 soft navigation 進入 404 頁…」，合併前 gate 失敗後改寫，見「合併前 gate 失敗處置」）。錯誤為機率性，該 test 每語系載入 404 文件四次（直接開啟三次＋站內導覽一次）。
  - **更正（合併前 gate）**：上面「soft navigation 到 404」與 D 組觀察的「直接開 `/nope`、`/en/nope` 無錯誤」都不成立。Next 16.2.9 對導向 global Not Found 的站內導覽一律整頁載入（`router-reducer/ppr-navigations.js` 第 109–119 行），soft navigation 進 404 不存在；Slot 錯誤發生在 404 文件載入後的 hydration，直接開啟同樣會出錯（修正前實測直接開啟 6/12、站內導覽 5/12）。根因（server 端 `Link` suspend 被 `Button asChild` 包住）與修法不變，修正後直接開啟 0/24、站內導覽 0/12。D 組與 W2 修正 leader 的 18 次樣本中，push 若真的生效也都是整頁載入。

### E 組實作紀錄（6.1～6.6）

- **允許清單與 design 初始清單的差異**：路徑、`removeIn` 與各項含漢字行數（逐項核對，共 25 項、122 個檔）與 design 初始清單完全一致，沒有新增、刪除或放寬。
- **`reason` 一律以英文書寫**：`i18n/` 本身在 `hardcodedHan` 掃描範圍內，`reason` 若寫中文會被當成寫死的漢字而使「都在允許清單內」失敗；因此允許清單檔內的字串值只用英文，說明性註解仍為中文（註解不列入掃描）。
- **`useTranslations` 在 server component 的取用**：`not-found.tsx` 為同步 server component，直接用 `useTranslations("notFound")`；單元測試由 `tests/setup.ts` 的全域替身提供，既有 `not-found.test.tsx` 零修改全綠。
- **404 Slot 偶發錯誤**：E 組只依 design 翻譯文案，未改 `Button asChild` 包 `Link` 的結構；本組驗收的 E2E 沒有「soft navigation 到 404」的情境，因此未實測該錯誤，仍待 §8.6 裁決。（更正：soft navigation 到 404 不存在，錯誤出在 404 文件載入後的 hydration，見「合併前 gate 失敗處置」F1。）

## Verify 處置紀錄

### 第 1 輪（0／2／6）

產品程式碼與測試的修正依 execution-plan 派工：Implementer（sonnet）→ Stage 1 Spec Reviewer（sonnet，APPROVED）→ Stage 2 Code-Quality（opus，第一次 CHANGES REQUESTED 兩項，修正後複審 APPROVED）。本輪實作期間不執行 E2E：E2E 項目只做 tsc＋`playwright test --list` 載入檢查，標「E2E 驗收（合併前 gate）」，**不宣稱看過紅燈**。

- **W1（warning）`i18n-leave.spec.ts` 的「不是 404」斷言在 404 翻成英文後失效**：原第 44 行只斷言「找不到這個頁面」為 0，英文 404 顯示「Page not found」時永遠成立。
  處置：修正。改為正面確認 `getByTestId("match-stage-region")`（`app/[locale]/matchmaker/page.tsx` 主內容區，不在 navbar）可見，並斷言「Page not found」「找不到這個頁面」皆為 0；test-plan 對應列同步。commit `c4f553f`。E2E 驗收（合併前 gate）。
  （註：`c4f553f` 因 leader 與 Implementer 同時在工作樹編輯，誤含 leader 的 S4 `environment.md` 與 S5 兩份 spec 文件改動；內容即下方 S4／S5 的處置，未另拆 commit。）
- **W2（warning）404 頁 soft navigation 約 1/3 出現 `Slot failed to slot onto its children`**：
  處置：修正（coordinator 裁定現在修）。404 兩顆按鈕抽成 client 元件 `components/layout/NotFoundActions.tsx`，文字由 server 端取翻譯後以 props 傳入、中文逐字不變。commit `091e6aa`（修正）、`a0e9d98`（Stage 2 必修：props 改 `interface`、註解措辭）。根因與 `next dev` 實測（修正前 6／18 次、修正後 0／40 次 Slot 錯誤）見 Open Questions「404 頁 soft navigation 偶發 Slot 錯誤」的結案紀錄。觸發路徑的更正（實為 404 文件載入後的 hydration，非 soft navigation）見「合併前 gate 失敗處置」。
- **S1（suggestion）帶副檔名的網址繞過中間件，`[locale]` 收到非法值時 SSR 退化**：
  實測（修正前）：`next build`＋`next start` 與 `next dev` 下 `/favicon.ico`、`/foo.txt` 皆 404 但 HTML 為 `<html id="__next_error__">`（無 lang／title／h1）；`/en/foo.html` 為完整 404 但 `lang="zh-Hant"`（中間件未執行，request config 退回預設語系）。退化成立。
  Context7（`/vercel/next.js` v16）：`dynamicParams = false` 時不在 `generateStaticParams` 內的動態 segment 回 404；`global-not-found` 處理「完全未匹配任何路由」的網址。文件未直接說明兩者互動，以實測為準。
  處置：修正。`app/[locale]/layout.tsx` 加 `export const dynamicParams = false`（`06fd522`）；delta spec `site-not-found` 補要求與 Scenario「不經語系路由的非法語系網址回應完整 404」（`34ac4ee`）；`tests/e2e/i18n/routing.spec.ts` 新增「不經語系路由的非法語系網址回 404，SSR HTML 為完整中文 404 頁」（`552d4df`，E2E 驗收（合併前 gate）；E2E 不用 `/favicon.ico`，因 `next dev` 對它回空 body 的 404）。
  實測（修正後，最終 build＋`next start`）：`/favicon.ico`、`/foo.txt` → 404、`lang="zh-Hant"`、`<title>找不到頁面 | 匹克球指南</title>`、h1「找不到這個頁面」、無 `__next_error__`；`/no-such-page`、`/en/no-such-page`、`/en/matchmaker/xyz` 不變；`/en/health`、`/scoreboard?match=m1` 仍 200。fresh `next dev` 的 `/foo.txt` 同樣為完整中文 404。build 路由表不變（除 `/_not-found`、`/[locale]/health`、`/[locale]/scoreboard`、`/api/[[...route]]` 外兩語系皆 ●）。
  殘留邊角（不在本輪修）：`/foo.txt/health`、`/foo.txt/scoreboard`（非法語系值＋ƒ 子路由）在 build＋start 下仍為 `__next_error__`，ƒ 子路由不受 layout 的 `dynamicParams` 約束；`/en/foo.html` 回中文 404。coordinator 裁定（verify 第 2 輪 W2）：列入整批後續候選，不在本 change 修（需刻意構造網址才會碰到）；delta spec `site-not-found` 已補範圍界線，把兩者列為已知例外。
- **S2（suggestion）`i18n/navigation.ts` 未匯出 `permanentRedirect`，與 ESLint 訊息不一致**：
  處置：修正。解構加入 `permanentRedirect`（`8a6c4ed`）。`tests/i18n-mock.ts` 替身未同步：目前無人使用，Stage 2 實測缺少時存取會丟出明確的 vitest 錯誤（非 undefined），待第一個使用者出現時比照 `redirect` 補上。
- **S3（suggestion）英文 404 SSR 測試未檢查導回連結前綴與主內容語言**：
  處置：修正。補「HTML 含 `href="/en/matchmaker"`」與「`main` 可見文字不含 `CJK_PATTERN`」（`1705101`）；Stage 2 指出 navbar 也有 `href="/en/matchmaker"`（位於 `<main>` 外），整份 HTML 比對守不住 404 頁本身的連結，改為先切出 `<main>` 再斷言 `href="/en/matchmaker"` 與 `href="/en"`（`17e3d15`）。test-plan 對應列同步。leader 以修正後 dev 存下的 `/en/no-such-page` SSR HTML 確認 main 片段兩個 href 皆存在。E2E 驗收（合併前 gate）。
  未採納的非必修：`</main>` 不存在時 `mainEnd` 為 -1 會使切片過寬，可補 `expect(mainEnd).toBeGreaterThan(mainStart)`；現行 HTML 必含 `</main>`，且 `mainStart` 已斷言，不改。
- **S4（suggestion，文件）原始三條 Open Questions 未標結論；environment.md:61 的 `/tmp/lock-fast.sh` 敘述過時**：
  處置：修正。三條各補結論與出處（`e7f0009`，第三條「非 root `not-found.tsx` 匯出 `metadata`」由 build 通過回答）；environment.md 改為「已存在（tasks 1.4 確認），無需重建」（併入 `c4f553f`，見 W1 註）。
- **S5（suggestion，文件）delta spec 引用的 `labels.ts` 路徑過時**：
  處置：修正。確認檔案位於 `packages/pickball-core/src/matchmaker/labels.ts`（`nextjs-pickball/lib/matchmaker/labels.ts` 不存在），`specs/player-stats/spec.md:88`、`specs/match-stage/spec.md:76` 改為新路徑（併入 `c4f553f`，見 W1 註）。主 spec 同樣的舊路徑於 archive 時由 delta 覆蓋。
- **S6（suggestion）`main` 多一個 change 分支沒有的 commit**：
  處置：不改。`main` 上的 `7cba2fd`（docs: runbook 改為 E2E 只在合併前跑一次）只改 `i18n-runbook-l1-l9.md`，本分支未動該檔，`git merge-tree --write-tree HEAD main` 確認合併無衝突。C9 的「分支改動範圍」檢查改以 `git diff main...HEAD`（三點，以分岐點為基準）執行，避免把 `main` 的 runbook 改動誤算進本 change。

收尾驗收（verify 第 1 輪修正後，HEAD 為本紀錄的 commit 之前的 `a0e9d98`）：雙鎖 `pnpm test` exit 0（前端 151 檔／1294、後端 28／238、核心 10／31，與 8.3 相同：本輪未新增單元測試）；雙鎖 lint 0 errors／3 warnings（同基線）；清 `.next` 後雙鎖 `pnpm build` exit 0、路由表同 8.4；tsc 三段 exit 0。

### 第 2 輪（0／2／4）

coordinator 裁定全部修正。W1、W2、S1、S2、S4 為文件，由 leader 直接修改；S3 為測試，依 execution-plan 派工：Implementer（sonnet）→ Stage 1 Spec Reviewer（sonnet，APPROVED）→ Stage 2 Code-Quality（opus，第一次 CHANGES REQUESTED 一項，修正後複審 APPROVED）。本輪沒有改產品程式碼；E2E 只做 tsc＋`playwright test --list` 載入檢查，標「E2E 驗收（合併前 gate）」，**不宣稱看過紅燈**。

- **W1（warning，文件）i18n E2E 條數過時**：第 1 輪 S1 新增 `/foo.txt` 一條後已為 16 條，test-plan C5、C6 與本檔「Playwright `i18n` project」仍寫 15。
  處置：修正。三處改為最終數字 **17**，並註明增加來源（第 1 輪 S1、第 2 輪 S3 各一條）；tasks 8.5 的歷史結果不改。commit `3a20054`。
- **W2（warning，文件）`site-not-found` 的 MUST 與第 1 輪 S1 的殘留邊角矛盾**：spec 要求 SSR 完整與 `/en/` 底下英文渲染，但 `/foo.txt/health`、`/foo.txt/scoreboard` 仍為錯誤外殼、`/en/foo.html` 回中文 404。
  處置：修正。delta spec 補範圍界線：MODIFIED「全站未匹配路由顯示中文 404 頁」新增「已知例外」段，列出非法語系值接 ƒ 子路由與 `/en/<帶副檔名路徑>` 兩類、註明列入整批後續候選；ADDED「英文語系的 404 頁」補一句指向該例外（第一次寫入時 Requirement 超過 500 字，`validate --strict` 警告，改為只留指標）。第 1 輪 S1 的殘留邊角紀錄改記 coordinator 裁定。`openspec validate --strict` 通過。commit `f5c9524`。
- **S1（suggestion，文件）proposal Impact 缺 `NotFoundActions.tsx`**：
  處置：修正。proposal「前端產品程式碼」新增項補 `nextjs-pickball/components/layout/NotFoundActions.tsx`（註明 verify 第 1 輪 W2 追加）。commit `21d43a0`。
- **S2（suggestion，文件）test-plan C9 仍用 `git diff main --stat`**：與第 1 輪 S6 的結論（以分岐點為基準）不一致。
  處置：修正。C9 範圍檢查改為 `git diff main...HEAD --stat`。commit `be86f5f`。
- **S3（suggestion，測試）soft navigation 進 404 的 Slot 錯誤沒有自動化守門**：拿掉 `NotFoundActions` 的 `"use client"` 時單元測試與 tsc 都抓不到。
  處置：修正。先讀 Next 16.2.9 原始碼確認 `window.next.router` 存在（`client/components/app-router-instance.js` 第 387–389 行掛上 `publicAppRouterInstance`，`push(href, options)` 在第 343 行；dev 與 production 皆有）。`tests/e2e/i18n/routing.spec.ts` 新增「從站內 soft navigation 進入 404 頁時正常渲染且不出現 Slot 錯誤」：收集 pageerror 與 console error，分別自 `/`、`/en` 等 router 掛上後以 `page.evaluate` 呼叫 `window.next.router.push("/nope")`／`("/en/nope")`，斷言 pathname、`main` 內 h1 可見、含 `Slot failed` 的訊息為 `[]`（commit `f2cd7f3`、`780caa2`）。delta spec 補條文與 Scenario「從站內 soft navigation 進入 404 頁」（`f5c9524`），test-plan 補對應列、本檔 Open Questions 的守門缺口改為「由此 E2E 守門」（`be86f5f`）。i18n project 由 16 條變 17 條。E2E 驗收（合併前 gate）；錯誤為機率性，單次執行不保證抓到退化（Stage 2 估計每次導覽約 1/3，兩次導覽約 56%）。
  Stage 2 必修（已修，`780caa2`）：`waitForFunction` 只證明 router 模組已求值，網址與 h1 斷言在整頁載入下同樣成立；Next 16.2.9 `router-reducer/ppr-navigations.js` 有「導向 global Not Found 應整頁導覽」的退回路徑，整頁載入不會觸發 Slot 錯誤，test 會在沒測到的情況下誤綠。改為 push 前在 `window` 寫入標記、h1 可見後讀回須仍為 `true`（整頁載入會換掉 `window`）；delta spec 同步補 THEN、test-plan 同步（`9297839`）。同 commit 處理兩項非必修：poll 失敗訊息帶上已收集的錯誤（router dispatch 尚未就緒的 E668 誤紅時可辨識）、更正註解因果。
  合併前 gate 須知：若「為 client 導覽」斷言轉紅，代表 Next 對該導覽退回整頁載入，是要帶回本檔的新事實，不是 test 寫錯，SHALL NOT 當雜訊或放寬斷言。（合併前 gate 實際結果：該 test 先因 push 早於 hydration commit 而失敗；查證後確認 Next 對該導覽一律整頁載入，新事實已帶回本檔，test 改寫為驗證真實的文件載入路徑，見「合併前 gate 失敗處置」。）
- **S4（suggestion，文件）永久規則與匯出清單未同步**：
  處置：修正。`nextjs-pickball/CLAUDE.md` 的 `[locale]/layout.tsx` 職責補 `dynamicParams = false` 與不可移除的理由；多語系段「導覽」補 `permanentRedirect`，並新增規則「server component 內不要用 `Button asChild` 包 `@/i18n/navigation` 的 `Link`，要抽成 client 元件（例：`NotFoundActions`）」；本檔目錄配置與 `specs/i18n/spec.md`「站內導覽保留目前語系」的 navigation 匯出清單補 `permanentRedirect`；「測試替身的已知落差」補替身缺 `permanentRedirect`；tasks 8.8 留給後續的暫時性說明改為指向該永久規則。commit `b12ebce`。

收尾驗收（verify 第 2 輪修正後）：tsc 三段 exit 0；`playwright test --list` 共 940 條，`[i18n]` 17 條皆來自 `tests/e2e/i18n/routing.spec.ts`，五個瀏覽器 project 各 173、user-data 49、recording 9；`openspec validate --strict` 通過。本輪沒有改產品程式碼，未重跑全套測試與 build。合併前全瀏覽器 gate（8.7）的 i18n project 預期 17 passed。

### 第 3 輪（0／0／3）

第 2 輪六項處置經 verify 核對皆已落實（S2 只落實一半，即本輪 S2）。本輪三條皆只改文件，由 coordinator 直接修正。

- **S1（suggestion，文件）routing 設定清單少了 `localeCookie: false`**：`specs/i18n/spec.md` 與本檔 D1 的 `defineRouting` 清單只列四項，實作另有 `localeCookie: false`，而它正是「不寫入 cookie」的必要條件。
  處置：修正。兩處補上 `localeCookie: false` 與理由（不設會寫入 `NEXT_LOCALE` cookie）。
- **S2（suggestion，文件）test-plan C9 後半段與 C7、C8 仍用兩點 diff**：
  處置：修正。C7、C8、C9 後半段一律改為 `git diff main...HEAD`，與第 1 輪 S6、第 2 輪 S2 以分岐點為基準的結論一致。
- **S3（suggestion，文件）execution-plan 與 overview 未跟上 apply／verify 期的追加**：
  處置：修正。execution-plan 的兩處 diff 改三點；Final checklist 改為「C1～C16、基線＋36／＋13（以 test-plan C3 為準）」；overview 外殼列補 `ReloadOnPathnameChange.tsx`（apply 期追加）、`NotFoundActions.tsx`（verify 第 1 輪 W2 追加）。

verify 第 3 輪後剩下的每一條都已在本處置紀錄內，依 runbook「verify 規則」2 提前收斂。其後合併前 gate 失敗（F1，見下）改寫了 delta spec 的 Scenario，依 coordinator 指示再跑第 4 輪（見「第 4 輪」）。

### 合併前 gate 失敗處置

- **F1 `tests/e2e/i18n/routing.spec.ts:181`「404 頁 › 從站內 soft navigation 進入 404 頁時正常渲染且不出現 Slot 錯誤」穩定失敗**（gate 與隔離重跑 3/3：`/` 導覽後網址仍為 `/`，console 有 `Can't perform a React state update on a component that hasn't mounted yet`）。
  - 根因（兩層）：
    ① test 時機：`window.next.router` 在 client 模組求值時就掛上（Next 16.2.9 `client/components/app-router-instance.js` 第 387–389 行），早於 hydration commit；原 test 只等 `router.push` 為函式就呼叫，此時 AppRouter 尚未 commit，`use-action-queue.js` 的 `dispatch` 已在 render 期指派、但 setState 打在尚未 mount 的元件上被 React 丟棄，導覽不發生。
    ② 前提錯誤：等到 commit 後再 push，導覽一律是**整頁載入**——`router-reducer/ppr-navigations.js` 第 109–119 行對 global Not Found 一律退回整頁導覽，soft navigation 進 404 不存在。依 verify 第 2 輪 S3 的須知，這是要帶回本檔的新事實。Slot 錯誤實際發生在 404 文件載入後的 hydration，直接開啟同樣會出錯；D 組觀察與 W2 結案紀錄中的「soft navigation」與「直接開啟無錯誤」皆不成立（已在 Open Questions「404 頁 soft navigation 偶發 Slot 錯誤」補更正）。
  - 證據（`next dev`，一次性 Playwright 腳本，雙鎖；腳本未入庫）：
    - 原 test 寫法（只等 router 存在）：6/6 次 push 被丟棄，網址不變、無 document request、每次都有上述 React 警告。
    - 等 `window.history.state.__NA === true`（AppRouter 的 `HistoryUpdater` 在 commit 時以 `useInsertionEffect` 寫入，`client/components/app-router.js` 第 39–58 行）後 push：導覽全數成功，但每次都發出 `/nope`／`/en/nope` 的 document request，push 前寫在 `window` 的標記消失（整頁載入）。
    - 暫時還原修正前的 `not-found.tsx`（`091e6aa^`，`Button asChild` 包 server `Link`）：直接開啟 12 次中 **6 次**、commit 後 push（整頁載入）12 次中 **5 次** pageerror `Slot failed to slot onto its children`，畫面為「This page couldn’t load」、`main` 無 h1。
    - 目前修正版：直接開啟 **0/24**、commit 後 push **0/12**。
  - 修法（只改 test 與文件，產品程式碼未動）：test 改名並改寫為「直接開啟或站內導覽進入 404 頁時正常渲染且不出現 Slot 錯誤」：每語系直接開啟 404 三次，再自 `/`、`/en` 等 `history.state.__NA` 後 `router.push` 一次，每次斷言 pathname 與 `main` 內 h1，最後斷言無 `Slot failed`；移除「為 client 導覽」標記斷言（前提已被證偽，不是放寬）。delta spec `site-not-found` 的條文與 Scenario 改為「直接開啟或站內導覽進入 404 頁」、test-plan 對應列同步（`501e681`）；test `5703864`。
  - 派工與審查：Implementer（sonnet）→ Stage 1（sonnet）第一次 CHANGES REQUESTED 一項（test-plan 引用本節時本節尚未寫入；`a0aee71` 補本節後複審 APPROVED）→ Stage 2（opus）第一次 CHANGES REQUESTED 一項（`components/layout/NotFoundActions.tsx` 第 9 行註解仍寫「soft navigation 到 404 時偶發」，`5631c1f` 改為「404 文件載入後的 hydration 會偶發」，純註解；複審 APPROVED）。Stage 2 讀原始碼確認 `__NA` 訊號可靠：SSR 無法預設 history.state、test 的每次 `goto(start)` 前一頁網址不同而新 entry state 為 null、沒用到 bfcache／reload，Next 改寫的 `pushState` 複製 `__NA` 的邏輯也是 commit 後才裝上。
  - mutation：Implementer 把 `not-found.tsx` 換回 `091e6aa^` 跑 1 次即轉紅（第 2 次直接開啟 `/nope` 時 `main` 無 h1）；Stage 2 獨立重做，換回 `091e6aa^` 為 `--repeat-each=5` 5/5 紅（WebServer log 有 `Uncaught Error: Slot failed to slot onto its children`），拿掉 `NotFoundActions` 的 `"use client"` 為已記錄的 4 次 4/4 紅（第 5 次輸出被截斷未記到；dev 與型別檢查都不報錯）。
  - Stage 2 觀察（non-blocking，未處理）：① 失敗訊息內的 errors 是建立斷言當下的快照，Slot 錯誤常晚於快照出現，紅燈訊息不一定看得到 Slot 字樣，需看 WebServer log 或截圖；② 每次 404 載入只等 SSR 的 h1 就往下，沒等該文件 hydration 完成，晚到的錯誤可能隨下一次 `goto` 消失（實測偵測力已足夠；若改等 `__NA`，出錯時會變成逾時紅燈）；③ 修正前版本在每個 test 的第 1 次直接開啟都沒出錯，八次載入約 1% 漏抓的估算偏樂觀，實測偵測力足夠。
  - 最終驗收（`5631c1f` 之上，雙鎖，load 2.49）：`playwright test --workers=1 --project=i18n tests/e2e/i18n/routing.spec.ts:181 --repeat-each=5` **5 passed**（每次 2.1～2.6 秒）。
  - 因 `5631c1f` 動到產品檔（純註解），另以雙鎖跑全套：`pnpm test` exit 0（前端 151 檔／1294、後端 28／238、核心 10／31，與 tasks 8.3 相同）、`pnpm lint` exit 0（0 errors、3 warnings）、清 `.next` 後 `pnpm build` exit 0（`ƒ /_not-found` 不變）；tsc 三段（`pnpm -r exec tsc --noEmit`、後端與核心套件的 `typecheck`）exit 0。產品行為未變，coordinator 須在最新 HEAD 重跑的 gate project 為 `i18n`（本條 test 改寫）；其餘 project 的 spec 未動。
- **F2 mobile-safari `tests/e2e/specs/tour.spec.ts:31`「首頁有 CTA 並能導向 /tour」在 gate 中失敗一次**（點 CTA 後網址仍為 `/`）。coordinator 隔離重跑 `--repeat-each=5` 5/5 通過（當時 load 約 9），判定為 webkit 偶發的 hydration 競態，未修改。

### 第 4 輪（0／0／3，最後一輪）

第 3 輪與 F1 的處置經 verify 核對皆已落實。本輪三條皆只改文件，由 coordinator 直接修正，不影響 gate 結果。

- **S1（suggestion，文件）**：本檔「Playwright `i18n` project」與 test-plan C5 的條數說明仍寫「soft navigation 進 404」。處置：修正，改為「404 Slot 錯誤守門（合併前 gate 後改寫為直接開啟或站內導覽）」。
- **S2（suggestion，文件）**：第 3 輪結語寫「不再跑第 4 輪」，tasks 8.9 缺第 3 輪、F1、第 4 輪紀錄。處置：修正，結語改為說明 F1 後再跑第 4 輪；tasks 8.9 補三行。
- **S3（suggestion，文件）**：test-plan「漏抓機率約 1%」寫成定論，與 Stage 2 觀察（偏樂觀）不一致。處置：修正，補註偏樂觀並改以 mutation 實測（5/5 紅）為偵測力依據。

verify 各輪：0／2／6 → 0／2／4 → 0／0／3 → 0／0／3（最後一輪的三條皆已修正）。
